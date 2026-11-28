"""OpenAI-compatible async LLM client and deterministic offline fake."""

from __future__ import annotations

import asyncio
import hashlib
import json
import time
from collections.abc import Iterable, Sequence
from dataclasses import asdict, dataclass
from typing import Any, Protocol

from agentcircuit.config import Settings


@dataclass(frozen=True, slots=True)
class ToolRequest:
    name: str
    arguments: dict[str, Any]
    call_id: str = ""


@dataclass(frozen=True, slots=True)
class LLMResult:
    content: str | None
    tool_calls: tuple[ToolRequest, ...] = ()
    input_tokens: int = 0
    output_tokens: int = 0
    latency_ms: float = 0.0
    model: str = "fake"


class LLM(Protocol):
    async def complete(
        self,
        messages: Sequence[dict[str, Any]],
        tools: Sequence[dict[str, Any]],
        *,
        model: str | None = None,
    ) -> LLMResult: ...


class FakeLLM:
    """Replay fixed turns for deterministic offline tests and demos."""

    def __init__(self, turns: Iterable[LLMResult]) -> None:
        self._turns = iter(turns)

    async def complete(
        self,
        messages: Sequence[dict[str, Any]],
        tools: Sequence[dict[str, Any]],
        *,
        model: str | None = None,
    ) -> LLMResult:
        del messages, tools, model
        try:
            return next(self._turns)
        except StopIteration as exc:
            raise RuntimeError("FakeLLM has no scripted turn remaining") from exc


class OpenAICompatibleLLM:
    """Async OpenAI client with bounded concurrency, retries, and optional cache."""

    def __init__(self, settings: Settings, *, use_cache: bool = True) -> None:
        from openai import AsyncOpenAI

        key, model = settings.require_llm()
        self._client = AsyncOpenAI(api_key=key, base_url=settings.llm_base_url)
        self._default_model = model
        self._semaphore = asyncio.Semaphore(settings.llm_max_concurrency)
        self._cache_dir = settings.cache_dir
        self._use_cache = use_cache

    @staticmethod
    def _cache_key(payload: dict[str, Any]) -> str:
        encoded = json.dumps(payload, sort_keys=True, separators=(",", ":"), default=str)
        return hashlib.sha256(encoded.encode()).hexdigest()

    async def complete(
        self,
        messages: Sequence[dict[str, Any]],
        tools: Sequence[dict[str, Any]],
        *,
        model: str | None = None,
    ) -> LLMResult:
        selected_model = model or self._default_model
        payload = {"model": selected_model, "messages": list(messages), "tools": list(tools)}
        cache_path = self._cache_dir / f"{self._cache_key(payload)}.json"
        if self._use_cache and cache_path.exists():
            raw = json.loads(cache_path.read_text(encoding="utf-8"))
            raw["tool_calls"] = tuple(ToolRequest(**item) for item in raw["tool_calls"])
            return LLMResult(**raw)

        started = time.perf_counter()
        last_error: Exception | None = None
        async with self._semaphore:
            for attempt in range(3):
                try:
                    response = await self._client.chat.completions.create(**payload)
                    break
                except Exception as exc:  # provider exceptions share retry semantics
                    last_error = exc
                    if attempt == 2:
                        raise
                    await asyncio.sleep(0.5 * (2**attempt))
            else:  # pragma: no cover - loop always returns or raises
                raise RuntimeError("LLM retry loop exhausted") from last_error

        message = response.choices[0].message
        tool_calls = tuple(
            ToolRequest(
                name=call.function.name,
                arguments=json.loads(call.function.arguments or "{}"),
                call_id=call.id,
            )
            for call in (message.tool_calls or [])
        )
        usage = response.usage
        result = LLMResult(
            content=message.content,
            tool_calls=tool_calls,
            input_tokens=getattr(usage, "prompt_tokens", 0) or 0,
            output_tokens=getattr(usage, "completion_tokens", 0) or 0,
            latency_ms=(time.perf_counter() - started) * 1000,
            model=selected_model,
        )
        if self._use_cache:
            self._cache_dir.mkdir(parents=True, exist_ok=True)
            cache_path.write_text(json.dumps(asdict(result), default=list), encoding="utf-8")
        return result

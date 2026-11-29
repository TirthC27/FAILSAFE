"""OpenAI-compatible async LLM client and deterministic offline fake."""

from __future__ import annotations

import asyncio
import hashlib
import json
import random
import time
from collections import deque
from collections.abc import Iterable, Sequence
from contextlib import nullcontext
from dataclasses import asdict, dataclass, field
from typing import Any, Protocol

from agentcircuit.config import ConfigurationError, Settings

GROQ_BASE_URL = "https://api.groq.com/openai/v1"
GROQ_MODEL = "openai/gpt-oss-20b"
GROQ_MAX_COMPLETION_TOKENS = 256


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
    response_headers: dict[str, str] = field(default_factory=dict)
    request_id: str | None = None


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


class LLMRequestBudgetExceeded(RuntimeError):
    """Raised before sending a request that would exceed the live safety budget."""


def inference_failure(exc: Exception) -> str:
    """Report recovery steps without including a provider payload or request data."""
    if isinstance(exc, LLMRequestBudgetExceeded):
        return "Groq allowance or another worker blocked this request. Check quota and resume."
    status = getattr(exc, "status_code", None)
    code = getattr(exc, "code", None)
    if status == 429:
        return "Groq rate limit reached. Wait for the quota window to recover, then resume."
    if status == 400 and code == "tool_use_failed":
        return "Groq rejected generated tool arguments. No rejected tool call was executed."
    if status == 400:
        return "Groq rejected the request. Check the model and tool contract before resuming."
    if status in {401, 403}:
        return "Groq credentials or model access were rejected. Check local settings, then resume."
    if type(status) is int and status >= 500:
        return "Groq service failed. Wait for recovery, then resume the saved run."
    return "Inference stopped. Check provider connectivity and the saved trace before resuming."


class OpenAICompatibleLLM:
    """Async OpenAI client. `safe_groq=True` enables a bounded, opt-in Groq mode."""

    def __init__(
        self,
        settings: Settings,
        *,
        use_cache: bool = True,
        safe_groq: bool = False,
        max_requests: int = 100,
        max_total_tokens: int = 20_000,
        sleep: Any = asyncio.sleep,
        clock: Any = time.monotonic,
        rng: Any = random.random,
        quota: Any | None = None,
    ) -> None:
        from openai import AsyncOpenAI

        if safe_groq:
            if not settings.llm_api_key:
                raise ConfigurationError("LLM_API_KEY is required for live Groq operations")
            key, configured_model = settings.llm_api_key, GROQ_MODEL
        else:
            key, configured_model = settings.require_llm()
        self._safe_groq = safe_groq
        self._default_model = GROQ_MODEL if safe_groq else configured_model
        self._base_url = GROQ_BASE_URL if safe_groq else settings.llm_base_url
        self._client = AsyncOpenAI(api_key=key, base_url=self._base_url, max_retries=0)
        self._semaphore = asyncio.Semaphore(1 if safe_groq else settings.llm_max_concurrency)
        self._cache_dir = settings.cache_dir
        self._use_cache = False if safe_groq else use_cache
        self._max_requests = max_requests
        self._max_total_tokens = max_total_tokens
        self._sleep, self._clock, self._rng = sleep, clock, rng
        self._history: deque[tuple[float, int]] = deque()
        self._request_count = self._token_count = 0
        self._requests_dispatched = 0
        self._input_tokens = self._output_tokens = self._successes = 0
        self._rate_limits = 0
        self._wait_seconds = 0.0
        self._rate_headers: dict[str, str] = {}
        self._budget_lock = asyncio.Lock()
        self._quota = quota

    @property
    def telemetry(self) -> dict[str, Any]:
        return {
            "model": self._default_model,
            "requests_attempted": self._request_count,
            "requests_dispatched": self._requests_dispatched,
            "successful_completions": self._successes,
            "input_tokens": self._input_tokens,
            "output_tokens": self._output_tokens,
            "http_429": self._rate_limits,
            "pacing_and_retry_seconds": round(self._wait_seconds, 2),
            "last_rate_headers": self._rate_headers,
        }

    async def aclose(self) -> None:
        await self._client.close()

    @staticmethod
    def _cache_key(payload: dict[str, Any]) -> str:
        encoded = json.dumps(payload, sort_keys=True, separators=(",", ":"), default=str)
        return hashlib.sha256(encoded.encode()).hexdigest()

    @staticmethod
    def _estimate_tokens(
        messages: Sequence[dict[str, Any]], tools: Sequence[dict[str, Any]]
    ) -> int:
        # Conservative low-cost estimate for admission control; actual usage is reconciled below.
        text = json.dumps([messages, tools], ensure_ascii=False, default=str)
        return max(1, (len(text) + 2) // 3)

    async def _reserve(self, estimate: int) -> None:
        if not self._safe_groq:
            return
        if estimate > 6_400:
            raise LLMRequestBudgetExceeded("single request exceeds the pacing window")
        while True:
            now = self._clock()
            async with self._budget_lock:
                while self._history and now - self._history[0][0] >= 86_400:
                    self._history.popleft()
                minute = [(stamp, tokens) for stamp, tokens in self._history if now - stamp < 60]
                day_requests = len(self._history)
                day_tokens = sum(tokens for _, tokens in self._history)
                if (
                    self._request_count >= self._max_requests
                    or self._token_count + estimate > self._max_total_tokens
                ):
                    raise LLMRequestBudgetExceeded("configured total Groq budget reached")
                if day_requests >= 800 or day_tokens + estimate > 160_000:
                    raise LLMRequestBudgetExceeded("conservative Groq daily budget reached")
                if len(minute) < 24 and sum(tokens for _, tokens in minute) + estimate <= 6_400:
                    self._request_count += 1
                    self._token_count += estimate
                    self._history.append((now, estimate))
                    return
                delay = max(0.01, 60 - (now - minute[0][0]) + 0.05)
            self._wait_seconds += delay
            await self._sleep(delay)

    async def complete(
        self,
        messages: Sequence[dict[str, Any]],
        tools: Sequence[dict[str, Any]],
        *,
        model: str | None = None,
    ) -> LLMResult:
        if self._safe_groq and model is not None and model != self._default_model:
            raise ValueError("Live acceptance requires the fixed Groq experiment model")
        selected_model = model or self._default_model
        payload: dict[str, Any] = {
            "model": selected_model,
            "messages": list(messages),
            "tools": list(tools),
        }
        if self._safe_groq:
            payload.update(
                max_completion_tokens=GROQ_MAX_COMPLETION_TOKENS,
                reasoning_effort="low",
                parallel_tool_calls=False,
            )
        cache_path = self._cache_dir / f"{self._cache_key(payload)}.json"
        if self._use_cache and cache_path.exists():
            raw = json.loads(cache_path.read_text(encoding="utf-8"))
            raw["tool_calls"] = tuple(ToolRequest(**item) for item in raw["tool_calls"])
            return LLMResult(**raw)

        estimate = self._estimate_tokens(messages, tools) + (
            GROQ_MAX_COMPLETION_TOKENS if self._safe_groq else 0
        )
        started = time.perf_counter()
        ticket = None
        async with self._semaphore:
            for attempt in range(3):
                try:
                    await self._reserve(estimate)
                    slot = getattr(self._quota, "execution_slot", nullcontext)
                    with slot():
                        if self._quota is not None:
                            ticket = self._quota.reserve(estimate)
                        self._requests_dispatched += 1
                        raw = await self._client.chat.completions.with_raw_response.create(
                            **payload
                        )
                    headers = {str(k).lower(): str(v) for k, v in raw.headers.items()}
                    observer = getattr(self._quota, "observe_headers", None)
                    if observer is not None and ticket is not None:
                        observer(ticket, headers)
                    response = raw.parse()
                    break
                except Exception as exc:
                    if getattr(exc, "status_code", None) == 429:
                        self._rate_limits += 1
                        response_headers = getattr(getattr(exc, "response", None), "headers", {})
                        observer = getattr(self._quota, "observe_headers", None)
                        if observer is not None and ticket is not None:
                            observer(ticket, response_headers)
                    if not self._safe_groq:
                        if attempt == 0:
                            # Preserve the legacy client's original three-attempt behavior.
                            await self._sleep(0.5 * (2**attempt))
                            continue
                        if attempt == 1:
                            await self._sleep(0.5 * (2**attempt))
                            continue
                        raise
                    if attempt == 2 or not self._retryable_429(exc):
                        raise
                    delay = self._retry_delay(exc, attempt)
                    self._wait_seconds += delay
                    await self._sleep(delay)
            else:  # pragma: no cover
                raise RuntimeError("LLM retry loop exhausted")

        message = response.choices[0].message
        usage = response.usage
        if self._quota is not None and ticket is not None and usage is not None:
            self._quota.record(ticket, usage.prompt_tokens + usage.completion_tokens)
        if self._safe_groq and usage is not None:
            self._input_tokens += usage.prompt_tokens
            self._output_tokens += usage.completion_tokens
        tool_calls = tuple(
            ToolRequest(
                name=call.function.name,
                arguments=json.loads(call.function.arguments or "{}"),
                call_id=call.id,
            )
            for call in (message.tool_calls or [])
        )
        result = LLMResult(
            content=message.content,
            tool_calls=tool_calls,
            input_tokens=getattr(usage, "prompt_tokens", 0) or 0,
            output_tokens=getattr(usage, "completion_tokens", 0) or 0,
            latency_ms=(time.perf_counter() - started) * 1000,
            model=selected_model,
            response_headers=headers,
            request_id=getattr(response, "_request_id", None) or headers.get("x-request-id"),
        )
        if self._safe_groq:
            self._successes += 1
            self._rate_headers = {
                key: value for key, value in headers.items() if key.startswith("x-ratelimit-")
            }
            # Replace the conservative reservation with measured usage for rolling limits.
            actual = result.input_tokens + GROQ_MAX_COMPLETION_TOKENS
            async with self._budget_lock:
                self._token_count += result.input_tokens + result.output_tokens - estimate
                if self._history:
                    stamp, _ = self._history[-1]
                    self._history[-1] = (stamp, actual)
        if self._use_cache:
            self._cache_dir.mkdir(parents=True, exist_ok=True)
            cache_path.write_text(json.dumps(asdict(result), default=list), encoding="utf-8")
        return result

    @staticmethod
    def _retryable_429(exc: Exception) -> bool:
        status = getattr(exc, "status_code", None) or getattr(
            getattr(exc, "response", None), "status_code", None
        )
        if status != 429:
            return False
        body = str(getattr(exc, "body", "") or exc).lower()
        return not any(
            word in body for word in ("daily", "per day", "requests per day", "tokens per day")
        )

    def _retry_delay(self, exc: Exception, attempt: int) -> float:
        headers = getattr(getattr(exc, "response", None), "headers", {}) or {}
        retry_after = headers.get("retry-after") or headers.get("Retry-After")
        if retry_after:
            try:
                return max(0.0, float(retry_after))
            except ValueError:
                pass
        reset = headers.get("x-ratelimit-reset-tokens")
        wait = 0.0
        if reset:
            try:
                # Groq reset values commonly use e.g. "1m2.3s"; parse bounded units.
                import re

                wait = sum(
                    float(n) * (60 if unit == "m" else 1)
                    for n, unit in re.findall(r"([\d.]+)([ms])", reset)
                )
            except ValueError:
                wait = 0.0
        return min(60.0, wait + (2**attempt) * self._rng())

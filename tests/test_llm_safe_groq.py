"""Offline-only checks for the bounded Groq acceptance mode."""

from __future__ import annotations

from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest

from agentcircuit.config import Settings
from agentcircuit.llm import (
    GROQ_BASE_URL,
    GROQ_MAX_COMPLETION_TOKENS,
    GROQ_MODEL,
    LLMRequestBudgetExceeded,
    OpenAICompatibleLLM,
)


def settings() -> Settings:
    return Settings(
        database_path=__import__("pathlib").Path(":memory:"),
        random_seed=0,
        flagsmith_environment_key=None,
        flagsmith_admin_token=None,
        flagsmith_api_url="",
        flagsmith_admin_api_url="",
        flagsmith_experiment_url=None,
        llm_base_url="https://example.invalid/v1",
        llm_api_key="offline-test-key",
        llm_model="user-selected-model",
        llm_max_concurrency=9,
        price_in_per_1k_inr=0,
        price_out_per_1k_inr=0,
        cache_dir=__import__("pathlib").Path("unused-cache"),
        supervisor_read_only=True,
        approval_actor_token=None,
    )


def fake_response(content: str = "ok") -> SimpleNamespace:
    return SimpleNamespace(
        choices=[SimpleNamespace(message=SimpleNamespace(content=content, tool_calls=None))],
        usage=SimpleNamespace(prompt_tokens=7, completion_tokens=2),
        _request_id="req-offline",
    )


class Raw:
    headers = {"x-ratelimit-remaining-requests": "23", "x-request-id": "req-offline"}

    def parse(self):
        return fake_response()


@pytest.mark.asyncio
async def test_safe_mode_pins_payload_disables_cache_and_captures_headers(monkeypatch):
    import openai

    create = AsyncMock(return_value=Raw())
    client = SimpleNamespace(
        chat=SimpleNamespace(
            completions=SimpleNamespace(with_raw_response=SimpleNamespace(create=create))
        )
    )
    init_kwargs = {}

    def init(**kwargs):
        init_kwargs.update(kwargs)
        return client

    monkeypatch.setattr(openai, "AsyncOpenAI", init)
    llm = OpenAICompatibleLLM(settings(), safe_groq=True, use_cache=True, sleep=AsyncMock())
    with pytest.raises(ValueError, match="fixed Groq"):
        await llm.complete([], [], model="ignored-model")
    result = await llm.complete([{"role": "user", "content": "hello"}], [], model=GROQ_MODEL)

    assert init_kwargs == {
        "api_key": "offline-test-key",
        "base_url": GROQ_BASE_URL,
        "max_retries": 0,
    }
    payload = create.await_args.kwargs
    assert payload["model"] == GROQ_MODEL
    assert payload["reasoning_effort"] == "low"
    assert payload["max_completion_tokens"] == GROQ_MAX_COMPLETION_TOKENS
    assert payload["parallel_tool_calls"] is False
    assert result.response_headers["x-ratelimit-remaining-requests"] == "23"
    assert result.request_id == "req-offline"
    assert result.input_tokens == 7 and result.output_tokens == 2
    assert llm._semaphore._value == 1
    assert llm._use_cache is False


@pytest.mark.asyncio
async def test_total_request_budget_blocks_before_provider_call(monkeypatch):
    import openai

    create = AsyncMock(return_value=Raw())
    client = SimpleNamespace(
        chat=SimpleNamespace(
            completions=SimpleNamespace(with_raw_response=SimpleNamespace(create=create))
        )
    )
    monkeypatch.setattr(openai, "AsyncOpenAI", lambda **kwargs: client)
    llm = OpenAICompatibleLLM(settings(), safe_groq=True, max_requests=1)
    await llm.complete([{"role": "user", "content": "x"}], [])
    with pytest.raises(LLMRequestBudgetExceeded, match="total Groq"):
        await llm.complete([{"role": "user", "content": "x"}], [])
    assert create.await_count == 1


@pytest.mark.asyncio
async def test_daily_429_is_not_retried(monkeypatch):
    import openai

    error = RuntimeError("daily requests per day quota exhausted")
    error.status_code = 429
    error.response = SimpleNamespace(status_code=429, headers={})
    create = AsyncMock(side_effect=error)
    client = SimpleNamespace(
        chat=SimpleNamespace(
            completions=SimpleNamespace(with_raw_response=SimpleNamespace(create=create))
        )
    )
    monkeypatch.setattr(openai, "AsyncOpenAI", lambda **kwargs: client)
    llm = OpenAICompatibleLLM(settings(), safe_groq=True, sleep=AsyncMock())
    with pytest.raises(RuntimeError, match="daily"):
        await llm.complete([{"role": "user", "content": "x"}], [])
    assert create.await_count == 1


@pytest.mark.asyncio
async def test_transient_429_honors_bounded_retry_after(monkeypatch):
    import openai

    error = RuntimeError("temporary rate limit")
    error.status_code = 429
    error.response = SimpleNamespace(status_code=429, headers={"retry-after": "1.25"})
    create = AsyncMock(side_effect=[error, Raw()])
    client = SimpleNamespace(
        chat=SimpleNamespace(
            completions=SimpleNamespace(with_raw_response=SimpleNamespace(create=create))
        )
    )
    monkeypatch.setattr(openai, "AsyncOpenAI", lambda **kwargs: client)
    sleeper = AsyncMock()
    llm = OpenAICompatibleLLM(settings(), safe_groq=True, sleep=sleeper)

    result = await llm.complete([{"role": "user", "content": "x"}], [])

    assert result.content == "ok"
    assert create.await_count == 2
    sleeper.assert_awaited_once_with(1.25)

"""Minimal Groq Sprint 0 compatibility probe. Uses three small completions."""

from __future__ import annotations

import argparse
import json
import sys
from time import perf_counter

import requests

from failsafe.config import Settings

BASE_URL = "https://api.groq.com/openai/v1"
MODEL = "openai/gpt-oss-20b"


class RateLimited(Exception):
    """A quota signal ends this smoke test without replaying the request."""


def check_rate_limit(response: requests.Response) -> None:
    if response.status_code == 429:
        retry_after = response.headers.get("Retry-After", "unspecified")
        raise RateLimited(f"HTTP 429; stopped; retry-after={retry_after}")


def check_429_offline() -> None:
    response = requests.Response()
    response.status_code = 429
    response.headers["Retry-After"] = "2"
    try:
        check_rate_limit(response)
    except RateLimited as exc:
        if str(exc) == "HTTP 429; stopped; retry-after=2":
            print("Synthetic HTTP 429: stopped and surfaced Retry-After")
            return
        raise
    raise AssertionError("HTTP 429 did not stop the probe")


def smoke() -> None:
    settings = Settings.from_env()
    key, model = settings.require_llm()
    if settings.llm_base_url.rstrip("/") != BASE_URL or model != MODEL:
        raise ValueError("Probe is restricted to the configured Groq model")

    with requests.Session() as session:
        session.headers["Authorization"] = f"Bearer {key}"

        def request(path, body=None):
            start = perf_counter()
            response = session.request(
                "POST" if body else "GET", BASE_URL + path, json=body,
                timeout=25, allow_redirects=False,
            )
            limits = {
                key: value for key, value in response.headers.items()
                if key.lower().startswith("x-ratelimit-")
            }
            print(f"{path}: HTTP {response.status_code}, {(perf_counter()-start)*1000:.0f} ms")
            if limits:
                print(limits)
            check_rate_limit(response)
            if response.status_code != 200:
                raise ValueError(f"Unexpected Groq status {response.status_code}")
            result = response.json()
            if body:
                print("Usage:", result["usage"])
            return result

        def chat(messages, effort, **options):
            body = dict(
                model=model, messages=messages, max_completion_tokens=256,
                temperature=0, reasoning_effort=effort, **options,
            )
            return request("/chat/completions", body)["choices"][0]["message"]

        assert request("/models/" + model)["id"] == model
        messages = [{
            "role": "user",
            "content": (
                "Use the lookup tool one at a time for alpha, then beta after receiving "
                "alpha result. After both results, give their sum."
            ),
        }]
        tools = [{
            "type": "function",
            "function": {
                "name": "lookup",
                "description": "Return a number for the given label",
                "parameters": {
                    "type": "object",
                    "properties": {"label": {"type": "string", "enum": ["alpha", "beta"]}},
                    "required": ["label"],
                    "additionalProperties": False,
                },
            },
        }]
        for effort, label, result in (("low", "alpha", 2), ("medium", "beta", 3)):
            answer = chat(
                messages, effort, tools=tools, parallel_tool_calls=False,
                tool_choice={"type": "function", "function": {"name": "lookup"}},
            )
            calls = answer["tool_calls"]
            assert len(calls) == 1
            assert json.loads(calls[0]["function"]["arguments"]) == {"label": label}
            messages.extend([
                {"role": "assistant", "content": answer.get("content"), "tool_calls": calls},
                {"role": "tool", "tool_call_id": calls[0]["id"], "content": str(result)},
            ])
        messages.append({
            "role": "user", "content": "Return the sum as a JSON object with a total integer.",
        })
        schema = {
            "type": "object", "properties": {"total": {"type": "integer"}},
            "required": ["total"], "additionalProperties": False,
        }
        final = chat(messages, "high", response_format={
            "type": "json_schema",
            "json_schema": {"name": "sum_result", "strict": True, "schema": schema},
        })
        assert json.loads(final["content"]) == {"total": 5}
        print("Tool turns and strict JSON: PASS")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--offline-429", action="store_true")
    args = parser.parse_args()
    try:
        if args.offline_429:
            check_429_offline()
        else:
            smoke()
    except RateLimited as exc:
        print(exc, file=sys.stderr)
        return 2
    except Exception as exc:
        print(f"Groq smoke failed ({type(exc).__name__})", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

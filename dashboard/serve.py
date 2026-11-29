"""Serve the Streamlit dashboard with an explicit browser connection base."""

from __future__ import annotations

import argparse
import asyncio
import sys
from pathlib import Path

import streamlit as st
import uvicorn
from starlette.datastructures import Headers
from starlette.middleware import Middleware
from starlette.requests import Request
from starlette.responses import RedirectResponse, Response
from streamlit import config

PAGES = {
    "approvals",
    "benchmark",
    "design_lab",
    "experiment",
    "flags",
    "impact",
    "ledger",
    "playground",
    "run_control",
    "runaway",
    "supervisor",
    "traces",
}


class DashboardDocument:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if (
            scope["type"] != "http"
            or scope["method"] != "GET"
            or "text/html" not in Headers(scope=scope).get("accept", "")
        ):
            await self.app(scope, receive, send)
            return
        request = Request(scope)
        slug = request.url.path.strip("/").lower()
        if slug in PAGES and request.url.path != f"/{slug}":
            target = f"/{slug}"
            if request.url.query:
                target = f"{target}?{request.url.query}"
            await RedirectResponse(target, status_code=308)(scope, receive, send)
            return
        headers = [
            (key, value)
            for key, value in scope["headers"]
            if key not in {b"accept-encoding", b"if-none-match", b"if-modified-since"}
        ]
        await self.app(
            {**scope, "headers": headers}, receive, self.document_sender(scope, receive, send)
        )

    @staticmethod
    def document_sender(scope, receive, send):
        bootstrap = (
            b"<script>window.__streamlit={...window.__streamlit,"
            b"BACKEND_BASE_URL:new URL('/',location.href).href};</script>"
        )
        output_headers = None
        body = bytearray()

        async def send_document(message):
            nonlocal output_headers
            if message["type"] == "http.response.start":
                raw = Headers(raw=message["headers"])
                if message["status"] == 200 and raw.get("content-type", "").startswith("text/html"):
                    output_headers = {
                        key: value
                        for key, value in raw.items()
                        if key not in {"content-length", "etag", "last-modified", "cache-control"}
                    }
                    return
            if output_headers is not None and message["type"] == "http.response.body":
                body.extend(message.get("body", b""))
                if not message.get("more_body", False):
                    response = Response(
                        bytes(body).replace(b"<head>", b"<head>" + bootstrap, 1),
                        headers={**output_headers, "cache-control": "no-cache"},
                    )
                    await response(scope, receive, send)
                return
            await send(message)

        return send_document


def create_app(script_path=None):
    path = script_path or Path(__file__).resolve().parents[1] / "streamlit_app.py"
    return st.App(path, middleware=[Middleware(DashboardDocument)])


def selector_event_loop():
    return asyncio.SelectorEventLoop()


def run_dashboard(port, script_path=None):
    for key, value in (
        ("server.port", port),
        ("server.address", "127.0.0.1"),
        ("server.headless", True),
        ("server.baseUrlPath", ""),
        ("browser.gatherUsageStats", False),
    ):
        config.set_option(key, value)
    loop = "dashboard.serve:selector_event_loop" if sys.platform == "win32" else "auto"
    uvicorn.run(create_app(script_path), host="127.0.0.1", port=port, loop=loop, access_log=False)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8501)
    args = parser.parse_args()
    run_dashboard(args.port)


if __name__ == "__main__":
    main()

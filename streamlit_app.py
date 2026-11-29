"""Multipage entry point kept outside Streamlit's legacy pages directory."""

from runpy import run_module

run_module("dashboard.app", run_name="__main__")

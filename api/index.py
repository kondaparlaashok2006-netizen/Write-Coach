"""Vercel serverless entry point for the WriteCoach API.

Vercel's Python runtime serves the Flask ``app`` below as a WSGI application.
The real routes live in ../server/app.py; this file only puts that folder on
sys.path and re-exports the app, so local use (python server/app.py) and the
deployed API share exactly the same code.
"""
import os
import sys

SERVER_DIR = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "server"))
if SERVER_DIR not in sys.path:
    sys.path.insert(0, SERVER_DIR)

from app import app  # noqa: E402,F401

__all__ = ["app"]

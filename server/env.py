"""Load server/.env into the environment (no extra package needed).

Reads KEY=VALUE lines, ignores # comments and strips optional quotes.
Variables already set in the environment win.
"""
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def load_env(path=None):
    path = path or os.path.join(BASE_DIR, ".env")
    try:
        with open(path, "r", encoding="utf-8") as fh:
            lines = fh.read().splitlines()
    except OSError:
        return
    for line in lines:
        s = line.strip()
        if not s or s.startswith("#") or "=" not in s:
            continue
        if s.startswith("export "):
            s = s[7:].lstrip()
        key, value = s.split("=", 1)
        key = key.strip()
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
            value = value[1:-1]
        if key and key not in os.environ:
            os.environ[key] = value

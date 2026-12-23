"""Calls Gemini or Groq from the server so the API key never reaches the browser.

Standard library only (urllib) for the HTTP calls; no provider SDK is needed here.
"""
import http.client
import json
import os
import re
import socket
import sys
import urllib.error
import urllib.parse
import urllib.request


def _env(name, default=""):
    return (os.environ.get(name) or default).strip()


def _pick_provider():
    explicit = _env("LLM_PROVIDER").lower()
    if os.environ.get("LLM_MOCK") in ("1", "true"):
        return "mock"
    if explicit in ("gemini", "groq"):
        return explicit
    if os.environ.get("GEMINI_API_KEY"):
        return "gemini"
    if os.environ.get("GROQ_API_KEY"):
        return "groq"
    return "none"


def _timeout_seconds():
    raw = _env("LLM_TIMEOUT_MS", "45000")
    try:
        ms = float(raw)
    except ValueError:
        ms = 45000.0
    if ms <= 0 or ms != ms:  # zero, negative or NaN
        ms = 45000.0
    return ms / 1000.0


CONFIG = {
    "provider": _pick_provider(),
    "gemini_key": _env("GEMINI_API_KEY"),
    "gemini_model": _env("GEMINI_MODEL", "gemini-3.5-flash-lite"),
    "groq_key": _env("GROQ_API_KEY"),
    "groq_model": _env("GROQ_MODEL", "openai/gpt-oss-120b"),
    "timeout_s": _timeout_seconds(),
}


class LLMError(Exception):
    """An error from (or on the way to) the AI provider, with an HTTP status and code."""

    def __init__(self, message, status=502, code="llm_error"):
        super().__init__(message)
        self.status = status
        self.code = code


def is_mock():
    return CONFIG["provider"] == "mock"


def llm_status():
    p = CONFIG["provider"]
    if p == "gemini":
        model = CONFIG["gemini_model"]
    elif p == "groq":
        model = CONFIG["groq_model"]
    elif p == "mock":
        model = "sample answers (no AI call)"
    else:
        model = None
    configured = (
        p == "mock"
        or (p == "gemini" and bool(CONFIG["gemini_key"]))
        or (p == "groq" and bool(CONFIG["groq_key"]))
    )
    return {"provider": p, "model": model, "configured": configured}


def _assert_configured():
    if llm_status()["configured"]:
        return
    raise LLMError(
        "The AI service is not configured yet. Add GEMINI_API_KEY or GROQ_API_KEY to server/.env and restart the server.",
        503,
        "not_configured",
    )


def _http_error(status):
    if status == 429:
        return LLMError(
            "The AI service is handling too many requests right now. Wait a few seconds and try again.",
            429,
            "rate_limited",
        )
    if status in (400, 401, 403):
        return LLMError(
            "The AI service rejected the request. Check that the API key and model name in server/.env are correct.",
            502,
            "upstream_auth",
        )
    if status == 404:
        return LLMError(
            "The AI model was not found. Check GEMINI_MODEL / GROQ_MODEL in server/.env.",
            502,
            "upstream_model",
        )
    return LLMError(
        f"The AI service had a temporary problem (HTTP {status}). Please try again.",
        502,
        "upstream_error",
    )


def _timeout_error():
    return LLMError("The AI service took too long to answer. Please try again.", 504, "timeout")


def _network_error():
    return LLMError("Could not reach the AI service. Check the internet connection and try again.", 503, "network")


def _post_json(url, headers, body, timeout):
    """POST a JSON body and return the decoded JSON reply (or None if it is not JSON)."""
    data = json.dumps(body).encode("utf-8")
    request_headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        # Some provider front-doors (Cloudflare) block the default Python client;
        # a named User-Agent keeps Groq reachable from urllib.
        "User-Agent": "WriteCoach/1.0",
        **headers,
    }
    req = urllib.request.Request(url, data=data, headers=request_headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read()
    except urllib.error.HTTPError as exc:
        raise _http_error(exc.code) from None
    except (TimeoutError, socket.timeout):
        raise _timeout_error() from None
    except urllib.error.URLError as exc:
        if isinstance(exc.reason, (TimeoutError, socket.timeout)):
            raise _timeout_error() from None
        raise _network_error() from None
    except (http.client.HTTPException, OSError):
        raise _network_error() from None
    try:
        return json.loads(raw.decode("utf-8", "replace"))
    except ValueError:
        return None


def _dig(v, *keys):
    cur = v
    for key in keys:
        if isinstance(cur, dict):
            cur = cur.get(key)
        elif isinstance(cur, list) and isinstance(key, int) and 0 <= key < len(cur):
            cur = cur[key]
        else:
            return None
    return cur


def _call_gemini(system, user, json_mode, temperature, max_tokens):
    model = urllib.parse.quote(CONFIG["gemini_model"], safe="")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    generation_config = {
        "temperature": temperature,
        # Leave headroom for models that spend tokens thinking before they answer.
        "maxOutputTokens": max(max_tokens, 8192),
    }
    if json_mode:
        generation_config["responseMimeType"] = "application/json"
    body = {
        "systemInstruction": {"parts": [{"text": system}]},
        "contents": [{"role": "user", "parts": [{"text": user}]}],
        "generationConfig": generation_config,
    }
    data = _post_json(url, {"x-goog-api-key": CONFIG["gemini_key"]}, body, CONFIG["timeout_s"])
    parts = _dig(data, "candidates", 0, "content", "parts")
    if not isinstance(parts, list):
        parts = []
    text = "".join((p.get("text") or "") if isinstance(p, dict) else "" for p in parts).strip()
    if not text:
        reason = _dig(data, "promptFeedback", "blockReason") or _dig(data, "candidates", 0, "finishReason") or "unknown reason"
        raise LLMError(f"The AI service returned an empty answer ({reason}). Try rephrasing the text.", 502, "empty_reply")
    return text


def _call_groq(system, user, json_mode, temperature, max_tokens):
    body = {
        "model": CONFIG["groq_model"],
        "temperature": temperature,
        "max_tokens": max_tokens,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
    }
    if json_mode:
        body["response_format"] = {"type": "json_object"}
    data = _post_json(
        "https://api.groq.com/openai/v1/chat/completions",
        {"Authorization": f"Bearer {CONFIG['groq_key']}"},
        body,
        CONFIG["timeout_s"],
    )
    text = _dig(data, "choices", 0, "message", "content")
    text = text.strip() if isinstance(text, str) else ""
    if not text:
        raise LLMError("The AI service returned an empty answer. Please try again.", 502, "empty_reply")
    return text


def complete(system, user, json_mode=False, temperature=0.2, max_tokens=4096):
    """Low-level call: returns the model's text."""
    _assert_configured()
    if CONFIG["provider"] == "gemini":
        return _call_gemini(system, user, json_mode, temperature, max_tokens)
    if CONFIG["provider"] == "groq":
        return _call_groq(system, user, json_mode, temperature, max_tokens)
    raise LLMError("No AI provider is configured.", 503, "not_configured")


def parse_json_loose(text):
    """Tolerant JSON parsing: strips code fences and finds the outermost object."""
    t = str(text or "").strip()
    t = re.sub(r"^```(?:json)?\s*", "", t, count=1, flags=re.I)
    t = re.sub(r"\s*```$", "", t, count=1, flags=re.I).strip()
    try:
        return json.loads(t)
    except ValueError:
        start = t.find("{")
        end = t.rfind("}")
        if start != -1 and end > start:
            try:
                return json.loads(t[start : end + 1])
            except ValueError:
                pass
        raise ValueError("The reply was not valid JSON.") from None


def generate_json(system, user, validate, mock=None, max_tokens=4096, temperature=0.2):
    """Ask the model for JSON, parse it, run the validator, and retry ONCE if needed.

    `mock` is only used when LLM_MOCK=1 (or LLM_PROVIDER=mock).
    """
    if is_mock():
        sample = mock() if callable(mock) else {}
        return {"data": validate(sample), "mock": True}
    _assert_configured()

    prompt = user
    last_problem = ""
    for attempt in (1, 2):
        raw = complete(system=system, user=prompt, json_mode=True, temperature=temperature, max_tokens=max_tokens)
        try:
            parsed = parse_json_loose(raw)
            if not isinstance(parsed, dict):
                raise ValueError("Expected a single JSON object.")
            return {"data": validate(parsed), "mock": False}
        except Exception as exc:  # bad JSON or failed validation
            last_problem = str(exc) or "Invalid response."
            if attempt == 1:
                prompt = (
                    f"{user}\n\n---\nYour previous reply could not be used ({last_problem}). "
                    "Reply again with ONLY one valid JSON object in exactly the shape requested. "
                    "No markdown, no code fences, no commentary."
                )
    print(f"[writecoach] AI reply failed validation twice: {last_problem}", file=sys.stderr)
    raise LLMError("The AI service returned an invalid response. Please try again.", 502, "invalid_response")

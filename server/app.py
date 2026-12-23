"""WriteCoach API server (Python + Flask).

Serves the JSON API, calls Gemini or Groq from the server (so the API key
never reaches the browser), and hosts the built React app from client/dist.

Run:  python app.py
"""
import json
import mimetypes
import os
import sys
import traceback

# Make sure the modules next to this file are importable no matter how Python
# was started (double-click, another working folder, "safe path" mode, ...).
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from env import load_env  # noqa: E402

load_env()  # read server/.env before llm.py reads the settings

from flask import Flask, Response, jsonify, request, send_from_directory  # noqa: E402
from werkzeug.exceptions import HTTPException  # noqa: E402

from analyze import LANGUAGES, MAX_TEXT_LENGTH, MODES, analyze_text  # noqa: E402
from chat import chat_reply  # noqa: E402
from llm import LLMError, llm_status  # noqa: E402
from normalize import ValidationError  # noqa: E402
from tools import TOOLS, run_tool  # noqa: E402

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DIST_DIR = os.path.abspath(os.path.join(BASE_DIR, "..", "client", "dist"))
HAS_DIST = os.path.isfile(os.path.join(DIST_DIR, "index.html"))

# Make sure common web files get the right Content-Type on every OS.
mimetypes.add_type("application/manifest+json", ".webmanifest")
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/javascript", ".mjs")
mimetypes.add_type("image/svg+xml", ".svg")

app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 256 * 1024  # 256 kB, same limit as before
app.json.sort_keys = False
app.json.ensure_ascii = False  # keep Telugu / Hindi / Tamil text readable in replies


class BadJsonError(Exception):
    """The request body looked like JSON but could not be parsed."""


def body_dict():
    """The parsed JSON body as a dict (empty dict when there is none)."""
    if not request.is_json:
        return {}
    raw = request.get_data()
    if not raw:
        return {}
    try:
        data = json.loads(raw.decode("utf-8"))
    except (ValueError, UnicodeDecodeError):
        raise BadJsonError() from None
    return data if isinstance(data, dict) else {}


def log_line(status, code, message):
    path = request.full_path.rstrip("?")
    print(f"[writecoach] {request.method} {path} -> {status} {code}: {message}", file=sys.stderr, flush=True)


@app.after_request
def add_cors_headers(response):
    # Open CORS policy: any page or the browser extension may call this local API.
    response.headers.setdefault("Access-Control-Allow-Origin", "*")
    if request.method == "OPTIONS":
        response.headers["Access-Control-Allow-Methods"] = "GET,HEAD,PUT,PATCH,POST,DELETE"
        requested = request.headers.get("Access-Control-Request-Headers")
        if requested:
            response.headers["Access-Control-Allow-Headers"] = requested
            response.headers.add("Vary", "Access-Control-Request-Headers")
    return response


@app.get("/api/health", strict_slashes=False)
def health():
    return jsonify({"ok": True, **llm_status()})


@app.post("/api/analyze", strict_slashes=False)
def analyze():
    body = body_dict()
    raw_text = body.get("text")
    text = raw_text.replace("\r\n", "\n") if isinstance(raw_text, str) else ""
    if not text.strip():
        raise ValidationError("Paste or type some text first.")
    if len(text) > MAX_TEXT_LENGTH:
        raise ValidationError(
            f"That text is {len(text)} characters. Please check it in parts of up to {MAX_TEXT_LENGTH} characters."
        )
    language = body.get("language")
    if language and (not isinstance(language, str) or language not in LANGUAGES):
        raise ValidationError("Unsupported explanation language.")
    mode = body.get("mode")
    if mode and (not isinstance(mode, str) or mode not in MODES):
        raise ValidationError("Unsupported mode.")
    result = analyze_text(
        text=text,
        language=language or "en",
        mode=mode or "formal",
        dictionary=body.get("dictionary"),
    )
    return jsonify(result)


@app.post("/api/tools/<tool>", strict_slashes=False)
def tools_endpoint(tool):
    if tool not in TOOLS:
        return jsonify({"error": "That tool does not exist.", "code": "not_found"}), 404
    return jsonify(run_tool(tool, body_dict()))


@app.post("/api/chat", strict_slashes=False)
def chat():
    body = body_dict()
    messages = body.get("messages")
    if not isinstance(messages, list):
        raise ValidationError("Messages are missing.")
    if len(messages) > 30:
        raise ValidationError("This chat is getting long. Clear it and start a new practice.")
    return jsonify(chat_reply(messages))


# Unknown API routes return JSON instead of the single-page app.
API_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"]


@app.route("/api", methods=API_METHODS, strict_slashes=False)
@app.route("/api/<path:sub>", methods=API_METHODS)
def api_not_found(sub=""):
    return jsonify({"error": "Not found.", "code": "not_found"}), 404


@app.get("/")
def serve_root():
    return serve_client("")


@app.get("/<path:filename>")
def serve_client(filename):
    if filename == "api" or filename.startswith("api/"):
        return jsonify({"error": "Not found.", "code": "not_found"}), 404
    return serve_client_file(filename)


def serve_client_file(filename):
    """Serve a file from client/dist, or index.html for app routes (SPA fallback)."""
    if not HAS_DIST:
        return Response(
            'WriteCoach API is running, but the client build was not found. '
            'Run "npm run build" in the client folder, then reload this page.',
            status=404,
            mimetype="text/plain",
        )
    if filename:
        candidate = os.path.abspath(os.path.join(DIST_DIR, filename))
        if candidate.startswith(DIST_DIR + os.sep) and os.path.isfile(candidate):
            return send_from_directory(DIST_DIR, filename)
    return send_from_directory(DIST_DIR, "index.html")


@app.errorhandler(ValidationError)
def handle_validation(exc):
    return jsonify({"error": str(exc), "code": "bad_request"}), 400


@app.errorhandler(BadJsonError)
def handle_bad_json(exc):
    return jsonify({"error": "The request body was not valid JSON.", "code": "bad_request"}), 400


@app.errorhandler(LLMError)
def handle_llm(exc):
    if exc.status >= 500:
        log_line(exc.status, exc.code, str(exc))
    return jsonify({"error": str(exc), "code": exc.code}), exc.status


@app.errorhandler(HTTPException)
def handle_http_exception(exc):
    status = exc.code or 500
    if request.path == "/api" or request.path.startswith("/api/"):
        if status == 413:
            return jsonify({"error": "The request is too large.", "code": "too_large"}), 413
        if status in (404, 405):
            return jsonify({"error": "Not found.", "code": "not_found"}), 404
    return exc.get_response()


@app.errorhandler(Exception)
def handle_unexpected(exc):
    traceback.print_exc()
    message = "Something went wrong on the server. Please try again."
    log_line(500, "server_error", f"{type(exc).__name__}: {exc}")
    return jsonify({"error": message, "code": "server_error"}), 500


def main():
    raw_port = os.environ.get("PORT") or "5000"
    try:
        port = int(raw_port)
    except ValueError:
        print(f"[writecoach] PORT must be a number, got {raw_port!r}", file=sys.stderr)
        sys.exit(1)

    s = llm_status()
    print(f"WriteCoach server running on http://localhost:{port}", flush=True)
    if s["configured"]:
        model = f" ({s['model']})" if s["model"] else ""
        print(f"AI provider: {s['provider']}{model}", flush=True)
    else:
        print("No AI key found. Copy server/.env.example to server/.env and add GEMINI_API_KEY or GROQ_API_KEY.", flush=True)

    import flask.cli

    flask.cli.show_server_banner = lambda *args, **kwargs: None
    host = os.environ.get("HOST") or "0.0.0.0"
    app.run(host=host, port=port, threaded=True, use_reloader=False, debug=False)


if __name__ == "__main__":
    main()

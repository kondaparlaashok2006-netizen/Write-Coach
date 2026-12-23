"""WriteCoach API server (Python + FastAPI).

Serves the JSON API (auth, grammar checks, translator, tools, history,
progress, classes and the real-data teacher dashboard), calls Gemini or Groq
from the server so the API key never reaches the browser, and hosts the built
React app from client/dist when it exists.

Run:  python app.py        (uvicorn on PORT, default 5000)
"""
import json
import mimetypes
import os
import sys
import traceback
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from typing import Any

# Make sure the modules next to this file are importable no matter how Python
# was started (double-click, another working folder, "safe path" mode, ...).
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from env import load_env  # noqa: E402

load_env()  # read server/.env before llm.py reads the settings

from fastapi import Body, Depends, FastAPI, File, Request, UploadFile  # noqa: E402
from fastapi.exceptions import RequestValidationError  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from fastapi.responses import FileResponse, JSONResponse, PlainTextResponse  # noqa: E402
from sqlalchemy import delete, func, select  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402
from starlette.exceptions import HTTPException as StarletteHTTPException  # noqa: E402

from analyze import LANGUAGES as EXPLAIN_LANGUAGES  # noqa: E402
from analyze import MAX_TEXT_LENGTH, MODES, analyze_text  # noqa: E402
from auth import (  # noqa: E402
    create_token,
    current_user_optional,
    get_db,
    require_student,
    require_teacher,
    require_user,
    user_out,
)
from chat import chat_reply  # noqa: E402
from db import (  # noqa: E402
    DEMO_ACCOUNTS,
    ClassRoom,
    HistoryEntry,
    Membership,
    Progress,
    User,
    check_password,
    hash_password,
    init_db,
    iso,
    new_class_code,
    record_to_dict,
    utcnow,
)
from errors import ApiError  # noqa: E402
from extract import MAX_UPLOAD_BYTES, extract_text  # noqa: E402
from llm import LLMError, llm_status  # noqa: E402
from normalize import ValidationError  # noqa: E402
from schemas import (  # noqa: E402
    AnalyzeIn,
    ChatIn,
    ClassCreateIn,
    ClassJoinIn,
    ClassOptInIn,
    HistoryRecordIn,
    LoginIn,
    ProgressIn,
    RegisterIn,
    TranslateIn,
)
from tools import TOOLS, run_tool  # noqa: E402
from translate import LANGUAGES as TRANSLATE_LANGUAGES  # noqa: E402
from translate import translate_text  # noqa: E402

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DIST_DIR = os.path.abspath(os.path.join(BASE_DIR, "..", "client", "dist"))
HAS_DIST = os.path.isfile(os.path.join(DIST_DIR, "index.html"))

# Make sure common web files get the right Content-Type on every OS.
mimetypes.add_type("application/manifest+json", ".webmanifest")
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/javascript", ".mjs")
mimetypes.add_type("image/svg+xml", ".svg")

API_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"]
MAX_JSON_BODY = 256 * 1024  # 256 kB for JSON requests; uploads get 6 MB


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="WriteCoach API",
    version="2.0.0",
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
    lifespan=lifespan,
)

# Auth is a bearer token (not a cookie), so an open origin list is safe and lets
# any local dev port or the browser extension call the API.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create tables and the demo accounts as soon as the module loads (serverless
# runtimes do not always run startup events).
try:
    init_db()
except Exception as exc:  # pragma: no cover - only hit when the DB file is not writable
    print(f"[writecoach] database init failed: {type(exc).__name__}: {exc}", file=sys.stderr)


def log_line(status, code, message, path=""):
    print(f"[writecoach] {path} -> {status} {code}: {message}", file=sys.stderr, flush=True)


# ---------------------------------------------------------------------------
# Error handling — every error is { "error": friendly message, "code": "..." }
# ---------------------------------------------------------------------------

@app.exception_handler(ApiError)
async def _api_error(_request: Request, exc: ApiError):
    return JSONResponse({"error": exc.message, "code": exc.code}, status_code=exc.status)


@app.exception_handler(ValidationError)
async def _validation_error(_request: Request, exc: ValidationError):
    return JSONResponse({"error": str(exc), "code": "bad_request"}, status_code=400)


@app.exception_handler(LLMError)
async def _llm_error(request: Request, exc: LLMError):
    if exc.status >= 500:
        log_line(exc.status, exc.code, str(exc), request.url.path)
    return JSONResponse({"error": str(exc), "code": exc.code}, status_code=exc.status)


def _request_error_message(exc: RequestValidationError) -> str:
    errors = exc.errors()
    if not errors:
        return "The request was not valid."
    first = errors[0]
    loc = [str(p) for p in first.get("loc", ()) if p not in ("body", "query", "path")]
    field = ".".join(loc)
    msg = str(first.get("msg", "Invalid value."))
    if msg.startswith("Value error, "):
        msg = msg[len("Value error, ") :]
    if field:
        return f"{field}: {msg}"
    return msg


@app.exception_handler(RequestValidationError)
async def _request_validation_error(_request: Request, exc: RequestValidationError):
    return JSONResponse({"error": _request_error_message(exc), "code": "bad_request"}, status_code=400)


@app.exception_handler(StarletteHTTPException)
async def _http_exception(request: Request, exc: StarletteHTTPException):
    status = exc.status_code or 500
    path = request.url.path
    if path == "/api" or path.startswith("/api/"):
        if status == 413:
            return JSONResponse({"error": "The request is too large.", "code": "too_large"}, status_code=413)
        if status in (404, 405):
            return JSONResponse({"error": "Not found.", "code": "not_found"}, status_code=404)
    return JSONResponse({"error": str(exc.detail or "Request failed."), "code": "http_error"}, status_code=status)


@app.exception_handler(Exception)
async def _unexpected(request: Request, exc: Exception):
    traceback.print_exc()
    log_line(500, "server_error", f"{type(exc).__name__}: {exc}", request.url.path)
    return JSONResponse(
        {"error": "Something went wrong on the server. Please try again.", "code": "server_error"},
        status_code=500,
    )


@app.middleware("http")
async def _limit_body(request: Request, call_next):
    raw_len = request.headers.get("content-length")
    path = request.url.path
    if raw_len and raw_len.isdigit() and path.startswith("/api"):
        size = int(raw_len)
        is_upload = path.rstrip("/") == "/api/extract"
        limit = MAX_UPLOAD_BYTES + 1024 * 1024 if is_upload else MAX_JSON_BODY
        if size > limit:
            if is_upload:
                body = {"error": "That file is larger than 5 MB. Try a smaller file or paste the text instead.", "code": "too_large"}
            else:
                body = {"error": "The request is too large.", "code": "too_large"}
            response = JSONResponse(body, status_code=413)
            response.headers["Access-Control-Allow-Origin"] = "*"
            return response
    return await call_next(request)


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------

@app.get("/api/health")
def health():
    return {"ok": True, **llm_status(), "database": "sqlite", "auth": "jwt"}


# ---------------------------------------------------------------------------
# Auth: register, login, me, demo accounts
# ---------------------------------------------------------------------------

@app.post("/api/auth/register")
def register(body: RegisterIn, db: Session = Depends(get_db)):
    existing = db.scalar(select(User).where(User.email == body.email))
    if existing:
        raise ApiError(409, "An account with this email already exists. Try logging in instead.", "email_taken")
    user = User(name=body.name, email=body.email, password_hash=hash_password(body.password), role="student")
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"token": create_token(user), "user": user_out(user)}


@app.post("/api/auth/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email))
    if not user or not check_password(body.password, user.password_hash):
        raise ApiError(401, "Email or password is incorrect.", "invalid_credentials")
    return {"token": create_token(user), "user": user_out(user)}


@app.get("/api/auth/me")
def me(user: User = Depends(require_user)):
    return {"user": user_out(user)}


@app.get("/api/auth/demo")
def demo_accounts():
    return {"accounts": DEMO_ACCOUNTS}


# ---------------------------------------------------------------------------
# Writing: grammar check, tools, chat, translator, file extraction
# ---------------------------------------------------------------------------

@app.post("/api/analyze")
def analyze(body: AnalyzeIn, _user: User | None = Depends(current_user_optional)):
    text = body.text.replace("\r\n", "\n")
    if not text.strip():
        raise ValidationError("Paste or type some text first.")
    if len(text) > MAX_TEXT_LENGTH:
        raise ValidationError(
            f"That text is {len(text)} characters. Please check it in parts of up to {MAX_TEXT_LENGTH} characters."
        )
    language = body.language or "en"
    mode = body.mode or "formal"
    if language not in EXPLAIN_LANGUAGES:
        raise ValidationError("Unsupported explanation language.")
    if mode not in MODES:
        raise ValidationError("Unsupported mode.")
    return analyze_text(text=text, language=language, mode=mode, dictionary=body.dictionary)


@app.post("/api/tools/{tool}")
def tools_endpoint(tool: str, payload: dict[str, Any] = Body(default_factory=dict)):
    if tool not in TOOLS:
        raise ApiError(404, "That tool does not exist.", "not_found")
    return run_tool(tool, payload)


@app.post("/api/chat")
def chat(body: ChatIn):
    return chat_reply([m.model_dump() for m in body.messages])


@app.post("/api/translate")
def translate(body: TranslateIn, _user: User | None = Depends(current_user_optional)):
    return translate_text(body.text, body.source or "auto", body.target)


@app.get("/api/translate/languages")
def translate_languages():
    return {"languages": [{"code": code, "name": name} for code, name in TRANSLATE_LANGUAGES.items()]}


@app.post("/api/extract")
async def extract(file: UploadFile = File(...)):
    data = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise ValidationError("That file is larger than 5 MB. Try a smaller file or paste the text instead.")
    result = extract_text(file.filename or "", data)
    return {"filename": file.filename or "", "chars": len(result["text"]), **result}


# ---------------------------------------------------------------------------
# History (logged-in users)
# ---------------------------------------------------------------------------

def _parse_dt(value):
    if not value or not isinstance(value, str):
        return utcnow()
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed
    except ValueError:
        return utcnow()


def _clamp_score(value) -> int:
    try:
        n = float(value)
    except (TypeError, ValueError):
        n = 0.0
    if n != n:  # NaN
        n = 0.0
    return max(0, min(100, int(round(n))))


def _new_history_row(user_id: int, record: HistoryRecordIn) -> HistoryEntry:
    grammar = _clamp_score(record.scores.grammar)
    clarity = _clamp_score(record.scores.clarity)
    vocabulary = _clamp_score(record.scores.vocabulary)
    errors = [e.model_dump() for e in record.errors]
    data = {
        "corrected": record.corrected,
        "scores": {"grammar": grammar, "clarity": clarity, "vocabulary": vocabulary},
        "errors": errors,
        "readability": record.readability,
        "tone": record.tone,
        "vocabularySuggestions": record.vocabularySuggestions,
        "indianEnglish": record.indianEnglish,
    }
    return HistoryEntry(
        user_id=user_id,
        created_at=_parse_dt(record.createdAt),
        text=(record.text or "")[:6000],
        mode=(record.mode or "formal")[:20],
        language=(record.language or "en")[:10],
        mock=bool(record.mock),
        grammar=grammar,
        clarity=clarity,
        vocabulary=vocabulary,
        error_count=len(errors),
        data_json=json.dumps(data, ensure_ascii=False),
    )


@app.get("/api/history")
def list_history(user: User = Depends(require_user), db: Session = Depends(get_db)):
    rows = db.scalars(
        select(HistoryEntry)
        .where(HistoryEntry.user_id == user.id)
        .order_by(HistoryEntry.created_at.desc(), HistoryEntry.id.desc())
        .limit(60)
    ).all()
    return {"items": [record_to_dict(r) for r in rows]}


@app.post("/api/history", status_code=201)
def save_history(body: HistoryRecordIn, user: User = Depends(require_user), db: Session = Depends(get_db)):
    entry = _new_history_row(user.id, body)
    db.add(entry)
    db.commit()
    db.refresh(entry)
    # keep only the latest 60 checks per user
    keep_ids = db.scalars(
        select(HistoryEntry.id)
        .where(HistoryEntry.user_id == user.id)
        .order_by(HistoryEntry.created_at.desc(), HistoryEntry.id.desc())
        .limit(60)
    ).all()
    if keep_ids:
        db.execute(delete(HistoryEntry).where(HistoryEntry.user_id == user.id, HistoryEntry.id.not_in(keep_ids)))
        db.commit()
    return {"item": record_to_dict(entry)}


@app.delete("/api/me/data")
def delete_my_data(user: User = Depends(require_user), db: Session = Depends(get_db)):
    db.execute(delete(HistoryEntry).where(HistoryEntry.user_id == user.id))
    db.execute(delete(Membership).where(Membership.user_id == user.id))
    db.execute(delete(Progress).where(Progress.user_id == user.id))
    db.commit()
    return {"ok": True}


# ---------------------------------------------------------------------------
# Progress (points, streaks, daily challenge)
# ---------------------------------------------------------------------------

def _progress_dict(row: Progress | None) -> dict:
    if not row:
        return {"points": 0, "streak": 0, "lastDaily": None, "dailyDone": {}}
    try:
        daily = json.loads(row.daily_done_json or "{}")
    except ValueError:
        daily = {}
    return {
        "points": row.points,
        "streak": row.streak,
        "lastDaily": row.last_daily,
        "dailyDone": daily if isinstance(daily, dict) else {},
    }


@app.get("/api/progress")
def get_progress(user: User = Depends(require_user), db: Session = Depends(get_db)):
    return {"progress": _progress_dict(db.get(Progress, user.id))}


@app.put("/api/progress")
def put_progress(body: ProgressIn, user: User = Depends(require_user), db: Session = Depends(get_db)):
    row = db.get(Progress, user.id)
    if not row:
        row = Progress(user_id=user.id)
    row.points = body.points
    row.streak = body.streak
    row.last_daily = body.lastDaily
    row.daily_done_json = json.dumps(body.dailyDone, ensure_ascii=False)[:50000]
    db.add(row)
    for member in db.scalars(select(Membership).where(Membership.user_id == user.id)).all():
        member.points = body.points
        member.streak = body.streak
        member.last_daily = body.lastDaily
    db.commit()
    return {"progress": _progress_dict(row)}


# ---------------------------------------------------------------------------
# Classes (teacher creates with a code, students join and opt in to share)
# ---------------------------------------------------------------------------

def _class_out(room: ClassRoom, db: Session) -> dict:
    members = db.scalars(select(Membership).where(Membership.class_id == room.id)).all()
    return {
        "id": room.id,
        "name": room.name,
        "code": room.code,
        "students": len(members),
        "shared": len([m for m in members if m.opted_in]),
        "createdAt": iso(room.created_at),
    }


def _membership_out(member: Membership, room: ClassRoom, user: User) -> dict:
    return {
        "id": member.id,
        "classId": room.id,
        "className": room.name,
        "classCode": room.code,
        "optedIn": bool(member.opted_in),
        "nickname": member.nickname or user.name,
        "points": member.points,
        "streak": member.streak,
        "joinedAt": iso(member.joined_at),
    }


def _leaderboard(db: Session, class_id: int, user_id: int) -> list[dict]:
    rows = db.execute(
        select(Membership, User)
        .join(User, User.id == Membership.user_id)
        .where(Membership.class_id == class_id, Membership.opted_in.is_(True))
        .order_by(Membership.points.desc(), Membership.nickname.asc(), Membership.id.asc())
    ).all()
    return [
        {"rank": i + 1, "name": (m.nickname or u.name), "points": m.points, "you": u.id == user_id}
        for i, (m, u) in enumerate(rows)
    ]


def _my_latest_membership(db: Session, user_id: int):
    return db.execute(
        select(Membership, ClassRoom)
        .join(ClassRoom, ClassRoom.id == Membership.class_id)
        .where(Membership.user_id == user_id)
        .order_by(Membership.joined_at.desc(), Membership.id.desc())
    ).first()


@app.post("/api/classes", status_code=201)
def create_class(body: ClassCreateIn, user: User = Depends(require_teacher), db: Session = Depends(get_db)):
    room = ClassRoom(name=body.name, code=new_class_code(db), teacher_id=user.id)
    db.add(room)
    db.commit()
    db.refresh(room)
    return {"class": _class_out(room, db)}


@app.get("/api/classes")
def list_classes(user: User = Depends(require_teacher), db: Session = Depends(get_db)):
    rooms = db.scalars(
        select(ClassRoom).where(ClassRoom.teacher_id == user.id).order_by(ClassRoom.created_at.asc(), ClassRoom.id.asc())
    ).all()
    return {"classes": [_class_out(r, db) for r in rooms]}


@app.get("/api/class/me")
def my_class(user: User = Depends(require_user), db: Session = Depends(get_db)):
    row = _my_latest_membership(db, user.id)
    if not row:
        return {"membership": None, "leaderboard": []}
    member, room = row
    return {"membership": _membership_out(member, room, user), "leaderboard": _leaderboard(db, room.id, user.id)}


@app.post("/api/class/join")
def join_class(body: ClassJoinIn, user: User = Depends(require_student), db: Session = Depends(get_db)):
    room = db.scalar(select(ClassRoom).where(ClassRoom.code == body.code))
    if not room:
        raise ApiError(404, "No class was found with that code. Check the code with your teacher.", "class_not_found")
    existing = db.scalar(select(Membership).where(Membership.class_id == room.id, Membership.user_id == user.id))
    if existing:
        return {"membership": _membership_out(existing, room, user), "leaderboard": _leaderboard(db, room.id, user.id), "alreadyJoined": True}
    progress = db.get(Progress, user.id)
    member = Membership(
        class_id=room.id,
        user_id=user.id,
        nickname=user.name[:28],
        opted_in=False,
        points=progress.points if progress else 0,
        streak=progress.streak if progress else 0,
        last_daily=progress.last_daily if progress else None,
    )
    db.add(member)
    db.commit()
    db.refresh(member)
    return {"membership": _membership_out(member, room, user), "leaderboard": _leaderboard(db, room.id, user.id), "alreadyJoined": False}


@app.post("/api/class/opt-in")
def opt_in_class(body: ClassOptInIn, user: User = Depends(require_user), db: Session = Depends(get_db)):
    row = _my_latest_membership(db, user.id)
    if not row:
        raise ApiError(400, "Join a class with its code first.", "not_in_class")
    member, room = row
    member.opted_in = bool(body.share)
    if body.nickname is not None:
        nick = body.nickname.strip()[:28]
        member.nickname = nick or user.name[:28]
    progress = db.get(Progress, user.id)
    if progress:
        member.points = progress.points
        member.streak = progress.streak
        member.last_daily = progress.last_daily
    db.commit()
    return {"membership": _membership_out(member, room, user), "leaderboard": _leaderboard(db, room.id, user.id)}


@app.delete("/api/class/leave")
def leave_class(user: User = Depends(require_user), db: Session = Depends(get_db)):
    db.execute(delete(Membership).where(Membership.user_id == user.id))
    db.commit()
    return {"ok": True}


# ---------------------------------------------------------------------------
# Teacher dashboard — real data only, from students who joined and opted in
# ---------------------------------------------------------------------------

@app.get("/api/teacher/overview")
def teacher_overview(user: User = Depends(require_teacher), db: Session = Depends(get_db)):
    rooms = db.scalars(
        select(ClassRoom).where(ClassRoom.teacher_id == user.id).order_by(ClassRoom.created_at.asc(), ClassRoom.id.asc())
    ).all()
    class_list = [_class_out(r, db) for r in rooms]
    room_ids = [r.id for r in rooms]
    base = {
        "classes": class_list,
        "empty": True,
        "students": 0,
        "joined": 0,
        "shared": 0,
        "checks": 0,
        "avgScore": None,
        "topType": None,
        "types": [],
        "mistakes": [],
        "focus": [],
        "weeks": [],
        "recent": [],
    }
    if not room_ids:
        return base

    memberships = db.execute(
        select(Membership, User).join(User, User.id == Membership.user_id).where(Membership.class_id.in_(room_ids))
    ).all()
    joined = len({m.user_id for m, _ in memberships})
    shared = [(m, u) for m, u in memberships if m.opted_in]
    names = {}
    for m, u in shared:
        names[u.id] = (m.nickname or u.name or "Student").strip()[:40]
    base["joined"] = joined
    base["shared"] = len(names)

    user_ids = sorted(names)
    if not user_ids:
        return base
    entries = db.scalars(
        select(HistoryEntry)
        .where(HistoryEntry.user_id.in_(user_ids))
        .order_by(HistoryEntry.created_at.asc(), HistoryEntry.id.asc())
    ).all()
    base["students"] = len(user_ids)
    if not entries:
        return base

    def entry_score(entry: HistoryEntry) -> float:
        return (entry.grammar + entry.clarity + entry.vocabulary) / 3.0

    types: dict[str, int] = {}
    mistakes: dict[str, dict] = {}
    weeks: dict[Any, list[float]] = {}
    for entry in entries:
        try:
            data = json.loads(entry.data_json or "{}")
        except ValueError:
            data = {}
        for err in data.get("errors") or []:
            if not isinstance(err, dict):
                continue
            typ = str(err.get("type") or "Grammar")
            original = str(err.get("original") or "").strip()
            fix = str(err.get("fix") or "").strip()
            types[typ] = types.get(typ, 0) + 1
            if original:
                key = f"{typ}|{original.lower()}|{fix.lower()}"
                item = mistakes.setdefault(
                    key,
                    {"original": original, "fix": fix, "type": typ, "times": 0, "students": set()},
                )
                item["times"] += 1
                item["students"].add(entry.user_id)
        created = entry.created_at
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        monday = (created - timedelta(days=created.weekday())).date()
        weeks.setdefault(monday, []).append(entry_score(entry))

    checks = len(entries)
    avg = int(round(sum(entry_score(e) for e in entries) / checks))
    type_list = [{"type": t, "count": c} for t, c in sorted(types.items(), key=lambda kv: (-kv[1], kv[0]))]

    def mistake_row(item):
        return {
            "original": item["original"],
            "fix": item["fix"],
            "type": item["type"],
            "label": f'{item["original"]} → {item["fix"]}' if item["fix"] else item["original"],
            "students": len(item["students"]),
            "times": item["times"],
        }

    ordered = sorted(mistakes.values(), key=lambda m: (-len(m["students"]), -m["times"], m["original"].lower()))
    mistake_list = [mistake_row(m) for m in ordered]

    today = datetime.now(timezone.utc).date()
    start = today - timedelta(days=today.weekday()) - timedelta(weeks=5)
    week_list = []
    for i in range(6):
        wk_start = start + timedelta(weeks=i)
        vals = weeks.get(wk_start)
        if vals:
            week_list.append({"week": wk_start.strftime("%d %b"), "score": int(round(sum(vals) / len(vals))), "checks": len(vals)})

    recent = [
        {"name": names.get(e.user_id, "Student"), "at": iso(e.created_at), "score": int(round(entry_score(e)))}
        for e in reversed(entries[-12:])
    ]

    return {
        **base,
        "empty": False,
        "checks": checks,
        "avgScore": avg,
        "topType": type_list[0] if type_list else None,
        "types": type_list,
        "mistakes": mistake_list[:8],
        "focus": mistake_list[:3],
        "weeks": week_list,
        "recent": recent,
    }


# ---------------------------------------------------------------------------
# Unknown API routes return JSON instead of the single-page app
# ---------------------------------------------------------------------------

@app.api_route("/api", methods=API_METHODS, include_in_schema=False)
@app.api_route("/api/{rest:path}", methods=API_METHODS, include_in_schema=False)
def api_not_found(rest: str = ""):
    return JSONResponse({"error": "Not found.", "code": "not_found"}, status_code=404)


# ---------------------------------------------------------------------------
# Built React app (production build served from client/dist)
# ---------------------------------------------------------------------------

@app.api_route("/{full_path:path}", methods=["GET", "HEAD"], include_in_schema=False)
def serve_client(full_path: str):
    if not HAS_DIST:
        return PlainTextResponse(
            'WriteCoach API is running, but the client build was not found. '
            'Run "npm run build" in the client folder, then reload this page.',
            status_code=404,
        )
    if full_path:
        candidate = os.path.abspath(os.path.join(DIST_DIR, full_path))
        if candidate.startswith(DIST_DIR + os.sep) and os.path.isfile(candidate):
            return FileResponse(candidate)
    return FileResponse(os.path.join(DIST_DIR, "index.html"))


def main():
    raw_port = os.environ.get("PORT") or "5000"
    try:
        port = int(raw_port)
    except ValueError:
        print(f"[writecoach] PORT must be a number, got {raw_port!r}", file=sys.stderr)
        sys.exit(1)

    status = llm_status()
    print(f"WriteCoach server running on http://localhost:{port}", flush=True)
    if status["configured"]:
        model = f" ({status['model']})" if status["model"] else ""
        print(f"AI provider: {status['provider']}{model}", flush=True)
    else:
        print("No AI key found. Copy server/.env.example to server/.env and add GEMINI_API_KEY or GROQ_API_KEY.", flush=True)

    import uvicorn

    host = os.environ.get("HOST") or "0.0.0.0"
    uvicorn.run(app, host=host, port=port, log_level="warning", access_log=False)


if __name__ == "__main__":
    main()

"""SQLite database (SQLAlchemy): users, classes, class memberships, history, progress.

Local runs keep the file at server/writecoach.db (override with WRITECOACH_DB).
On Vercel the filesystem is read-only except /tmp, so the database lives at
/tmp/writecoach.db for that serverless instance (demo accounts are re-seeded on
first use).
"""
import json
import os
import secrets
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def db_path():
    env = (os.environ.get("WRITECOACH_DB") or "").strip()
    if env:
        return env
    if os.environ.get("VERCEL"):
        return "/tmp/writecoach.db"
    return os.path.join(BASE_DIR, "writecoach.db")


DATABASE_URL = "sqlite:///" + db_path().replace("\\", "/")
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False}, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def utcnow():
    return datetime.now(timezone.utc)


def iso(dt):
    if dt is None:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(80))
    email: Mapped[str] = mapped_column(String(200), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(200))
    role: Mapped[str] = mapped_column(String(20), default="student")  # "student" | "teacher"
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class ClassRoom(Base):
    __tablename__ = "classes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(80))
    code: Mapped[str] = mapped_column(String(12), unique=True, index=True)
    teacher_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Membership(Base):
    __tablename__ = "memberships"
    __table_args__ = (UniqueConstraint("class_id", "user_id", name="uq_member"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    class_id: Mapped[int] = mapped_column(ForeignKey("classes.id"), index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    nickname: Mapped[str] = mapped_column(String(60), default="")
    opted_in: Mapped[bool] = mapped_column(Boolean, default=False)
    points: Mapped[int] = mapped_column(Integer, default=0)
    streak: Mapped[int] = mapped_column(Integer, default=0)
    last_daily: Mapped[str | None] = mapped_column(String(12), nullable=True)
    joined_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class HistoryEntry(Base):
    __tablename__ = "history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)
    mode: Mapped[str] = mapped_column(String(20), default="formal")
    language: Mapped[str] = mapped_column(String(10), default="en")
    mock: Mapped[bool] = mapped_column(Boolean, default=False)
    text: Mapped[str] = mapped_column(Text, default="")
    grammar: Mapped[int] = mapped_column(Integer, default=0)
    clarity: Mapped[int] = mapped_column(Integer, default=0)
    vocabulary: Mapped[int] = mapped_column(Integer, default=0)
    error_count: Mapped[int] = mapped_column(Integer, default=0)
    data_json: Mapped[str] = mapped_column(Text, default="{}")


class Progress(Base):
    __tablename__ = "progress"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), primary_key=True)
    points: Mapped[int] = mapped_column(Integer, default=0)
    streak: Mapped[int] = mapped_column(Integer, default=0)
    last_daily: Mapped[str | None] = mapped_column(String(12), nullable=True)
    daily_done_json: Mapped[str] = mapped_column(Text, default="{}")


# ---------------------------------------------------------------------------
# Demo accounts (created on first run, also shown on the login page)
# ---------------------------------------------------------------------------

DEMO_ACCOUNTS = [
    {"role": "student", "label": "Student demo", "email": "student@writecoach.demo", "password": "Student@123"},
    {"role": "teacher", "label": "Teacher demo", "email": "teacher@writecoach.demo", "password": "Teacher@123"},
]

DEMO_CLASS_NAME = "II CSE — English Lab"
DEMO_CLASS_CODE = "DEMO24"
CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def new_class_code(db):
    for _ in range(50):
        code = "".join(secrets.choice(CODE_ALPHABET) for _ in range(6))
        if not db.scalar(select(ClassRoom).where(ClassRoom.code == code)):
            return code
    raise RuntimeError("Could not create a class code.")


def hash_password(password: str) -> str:
    import bcrypt

    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def check_password(password: str, password_hash: str) -> bool:
    import bcrypt

    try:
        return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
    except (ValueError, TypeError):
        return False


def seed_demo(db):
    """Create the two demo accounts (and a demo class) if they do not exist yet."""
    student = db.scalar(select(User).where(User.email == "student@writecoach.demo"))
    if not student:
        student = User(
            name="Demo Student",
            email="student@writecoach.demo",
            password_hash=hash_password("Student@123"),
            role="student",
        )
        db.add(student)

    teacher = db.scalar(select(User).where(User.email == "teacher@writecoach.demo"))
    if not teacher:
        teacher = User(
            name="Demo Teacher",
            email="teacher@writecoach.demo",
            password_hash=hash_password("Teacher@123"),
            role="teacher",
        )
        db.add(teacher)
        db.flush()

    has_class = db.scalar(select(ClassRoom).where(ClassRoom.teacher_id == teacher.id))
    if not has_class:
        taken = db.scalar(select(ClassRoom).where(ClassRoom.code == DEMO_CLASS_CODE))
        db.add(
            ClassRoom(
                name=DEMO_CLASS_NAME,
                code=DEMO_CLASS_CODE if not taken else new_class_code(db),
                teacher_id=teacher.id,
            )
        )
    db.commit()


def init_db():
    Base.metadata.create_all(engine)
    db = SessionLocal()
    try:
        seed_demo(db)
    finally:
        db.close()


def record_to_dict(entry: HistoryEntry) -> dict:
    """A history row in the shape the browser keeps in localStorage."""
    try:
        data = json.loads(entry.data_json or "{}")
    except ValueError:
        data = {}
    return {
        "id": entry.id,
        "serverId": entry.id,
        "createdAt": iso(entry.created_at),
        "text": entry.text,
        "mode": entry.mode,
        "language": entry.language,
        "mock": entry.mock,
        "corrected": data.get("corrected", ""),
        "scores": data.get("scores") or {"grammar": entry.grammar, "clarity": entry.clarity, "vocabulary": entry.vocabulary},
        "errors": data.get("errors") or [],
        "readability": data.get("readability") or {},
        "tone": data.get("tone") or {},
        "vocabularySuggestions": data.get("vocabularySuggestions") or [],
        "indianEnglish": data.get("indianEnglish") or [],
    }

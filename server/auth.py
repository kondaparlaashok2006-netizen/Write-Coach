"""JWT login tokens and FastAPI auth dependencies (bcrypt password hashes live in db.py)."""
import datetime as dt
import os

import jwt
from fastapi import Depends, Header
from sqlalchemy.orm import Session

from db import SessionLocal, User
from errors import ApiError

JWT_ALGORITHM = "HS256"
TOKEN_DAYS = 7
DEV_SECRET = "writecoach-local-dev-secret-change-me-in-env"


def jwt_secret():
    return (os.environ.get("JWT_SECRET") or "").strip() or DEV_SECRET


def create_token(user: User) -> str:
    now = dt.datetime.now(dt.timezone.utc)
    payload = {
        "sub": str(user.id),
        "role": user.role,
        "email": user.email,
        "iat": int(now.timestamp()),
        "exp": int((now + dt.timedelta(days=TOKEN_DAYS)).timestamp()),
    }
    return jwt.encode(payload, jwt_secret(), algorithm=JWT_ALGORITHM)


def decode_token(token: str):
    return jwt.decode(token, jwt_secret(), algorithms=[JWT_ALGORITHM])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _user_from_header(authorization, db):
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    token = authorization.split(" ", 1)[1].strip()
    if not token:
        return None
    try:
        payload = decode_token(token)
        user_id = int(payload.get("sub") or 0)
    except (jwt.PyJWTError, ValueError, TypeError):
        return None
    return db.get(User, user_id)


def current_user_optional(authorization: str | None = Header(default=None), db: Session = Depends(get_db)):
    return _user_from_header(authorization, db)


def require_user(user: User | None = Depends(current_user_optional)) -> User:
    if user is None:
        raise ApiError(401, "Please log in to continue.", "unauthorized")
    return user


def require_student(user: User = Depends(require_user)) -> User:
    if user.role != "student":
        raise ApiError(403, "Only student accounts can join a class.", "forbidden")
    return user


def require_teacher(user: User = Depends(require_user)) -> User:
    if user.role != "teacher":
        raise ApiError(403, "The teacher dashboard is only available to teacher accounts.", "forbidden")
    return user


def user_out(user: User) -> dict:
    return {"id": user.id, "name": user.name, "email": user.email, "role": user.role}

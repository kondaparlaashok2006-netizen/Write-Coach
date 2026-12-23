"""Pydantic models: request bodies, database-backed API shapes and AI reply checks.

Every AI reply is first validated with a Pydantic model (`validate_raw`) before
the existing normalisers refine it, so a reply with the wrong shape is retried
once instead of being half-accepted.
"""
import re
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, ValidationError as PydanticValidationError, field_validator

from normalize import ValidationError


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

class RawModel(BaseModel):
    """Loose base for AI replies: unknown keys are ignored, numbers become text."""

    model_config = ConfigDict(extra="ignore", coerce_numbers_to_str=True)


def validate_raw(model, raw):
    """Validate an AI reply dict with `model`; raises normalize.ValidationError."""
    if not isinstance(raw, dict):
        raise ValidationError("The reply was not a JSON object.")
    try:
        return model.model_validate(raw).model_dump()
    except PydanticValidationError as exc:
        err = exc.errors()[0]
        loc = ".".join(str(p) for p in err.get("loc", ())) or "reply"
        msg = err.get("msg", "invalid value")
        raise ValidationError(f'"{loc}" — {msg}') from None


def _strip(value):
    return value.strip() if isinstance(value, str) else value


# ---------------------------------------------------------------------------
# Auth requests / responses
# ---------------------------------------------------------------------------

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class RegisterIn(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    email: str = Field(min_length=3, max_length=200)
    password: str = Field(min_length=6, max_length=72)

    @field_validator("name")
    @classmethod
    def _name(cls, v):
        v = _strip(v) or ""
        if not v:
            raise ValueError("Please enter your name.")
        return v[:60]

    @field_validator("email")
    @classmethod
    def _email(cls, v):
        v = (_strip(v) or "").lower()
        if not EMAIL_RE.match(v):
            raise ValueError("Please enter a valid email address.")
        return v

    @field_validator("password")
    @classmethod
    def _password(cls, v):
        if len(v.encode("utf-8")) > 72:
            raise ValueError("Password is too long (max 72 bytes).")
        return v


class LoginIn(BaseModel):
    email: str = Field(min_length=3, max_length=200)
    password: str = Field(min_length=1, max_length=72)

    @field_validator("email")
    @classmethod
    def _email(cls, v):
        return (_strip(v) or "").lower()


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: str = "student"


# ---------------------------------------------------------------------------
# AI replies (raw shapes asked from the model)
# ---------------------------------------------------------------------------

class RawAnalyzeError(RawModel):
    original: str = ""
    fix: str = ""
    type: str = "Grammar"
    sentence: str = ""
    explanation: str = ""


class RawAnalyzeScores(RawModel):
    grammar: float | int | str = 0
    clarity: float | int | str = 0
    vocabulary: float | int | str | None = None
    vocab: float | int | str | None = None


class RawAnalyzeReply(RawModel):
    corrected: str = ""
    errors: list[RawAnalyzeError] = Field(default_factory=list)
    scores: RawAnalyzeScores
    readability: dict[str, Any] | None = None
    tone: dict[str, Any] | None = None
    vocabularySuggestions: list[Any] = Field(default_factory=list)
    indianEnglish: list[Any] = Field(default_factory=list)


class RawChatReply(RawModel):
    reply: str
    tip: str = ""


class RawEmailReply(RawModel):
    subject: str = ""
    body: str
    tips: list[str] = Field(default_factory=list)


class RawResumeItem(RawModel):
    text: str | None = None
    why: str | None = None
    reason: str | None = None


class RawResumeReply(RawModel):
    improved: list[RawResumeItem] = Field(min_length=1)
    note: str = ""


class RawInterviewReply(RawModel):
    polished: str | None = None
    answer: str | None = None
    tips: list[str] = Field(default_factory=list)


class RawTeluguReply(RawModel):
    english: str | None = None
    translation: str | None = None
    notes: list[str] = Field(default_factory=list)


class RawVocabWord(RawModel):
    word: str | None = None
    term: str | None = None
    meaning: str | None = None
    definition: str | None = None
    example: str | None = None
    exampleSentence: str | None = None
    tip: str | None = None
    why: str | None = None


class RawVocabReply(RawModel):
    words: list[RawVocabWord] = Field(min_length=1)
    note: str = ""


class RawExamEstimate(RawModel):
    band: str = ""
    note: str = ""


class RawExamReply(RawModel):
    feedback: str
    strengths: list[str] = Field(default_factory=list)
    improvements: list[str] = Field(default_factory=list)
    estimate: RawExamEstimate | None = None


class RawParaphraseReply(RawModel):
    paraphrased: str | None = None
    text: str | None = None
    reminders: list[str] = Field(default_factory=list)


class RawTranslateReply(RawModel):
    translation: str
    detected_source: str = ""
    note: str = ""


# ---------------------------------------------------------------------------
# Writing request bodies
# ---------------------------------------------------------------------------

class AnalyzeIn(BaseModel):
    text: str = Field(max_length=6000)
    mode: str = "formal"
    language: str = "en"
    dictionary: list[str] = Field(default_factory=list, max_length=80)


class ChatMessage(BaseModel):
    role: str = "user"
    content: str = Field(max_length=3000)


class ChatIn(BaseModel):
    messages: list[ChatMessage] = Field(default_factory=list, max_length=30)


class TranslateIn(BaseModel):
    text: str = Field(max_length=4000)
    source: str = "auto"
    target: str = "hi"


# ---------------------------------------------------------------------------
# History, progress, class
# ---------------------------------------------------------------------------

class ScoresIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    grammar: int | float = 0
    clarity: int | float = 0
    vocabulary: int | float = 0


class ErrorIn(BaseModel):
    model_config = ConfigDict(extra="allow")
    original: str = ""
    fix: str = ""
    type: str = "Grammar"
    sentence: str = ""
    explanation: str = ""
    index: int | None = None


class HistoryRecordIn(BaseModel):
    """A finished check, in the same shape the browser keeps in localStorage."""

    model_config = ConfigDict(extra="allow")
    id: str | None = None
    createdAt: str | None = None
    text: str = Field(default="", max_length=6000)
    mode: str = "formal"
    language: str = "en"
    mock: bool = False
    corrected: str = ""
    scores: ScoresIn = Field(default_factory=ScoresIn)
    errors: list[ErrorIn] = Field(default_factory=list, max_length=100)
    readability: dict[str, Any] = Field(default_factory=dict)
    tone: dict[str, Any] = Field(default_factory=dict)
    vocabularySuggestions: list[Any] = Field(default_factory=list)
    indianEnglish: list[Any] = Field(default_factory=list)


class ProgressIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    points: int = Field(default=0, ge=0, le=1_000_000)
    streak: int = Field(default=0, ge=0, le=10_000)
    lastDaily: str | None = None
    dailyDone: dict[str, Any] = Field(default_factory=dict)


class ClassCreateIn(BaseModel):
    name: str = Field(min_length=2, max_length=60)

    @field_validator("name")
    @classmethod
    def _name(cls, v):
        v = _strip(v) or ""
        if len(v) < 2:
            raise ValueError("Please give the class a name (at least 2 characters).")
        return v[:60]


class ClassJoinIn(BaseModel):
    code: str = Field(min_length=3, max_length=12)

    @field_validator("code")
    @classmethod
    def _code(cls, v):
        return (_strip(v) or "").upper()


class ClassOptInIn(BaseModel):
    share: bool = False
    nickname: str | None = Field(default=None, max_length=28)

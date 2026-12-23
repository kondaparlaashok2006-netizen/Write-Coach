"""Shared validation helpers: keep model output and tool input clean and predictable."""
import math


class ValidationError(Exception):
    """A problem with what the caller sent; the server answers 400 with this message."""


def is_obj(v):
    return isinstance(v, dict)


def coalesce(d, *keys):
    """Like JavaScript's `a ?? b`: the first key that exists and is not None."""
    for key in keys:
        if key in d and d[key] is not None:
            return d[key]
    return None


def to_str(v, *, max=4000, required=False, name="value"):
    """Trim, cap length and optionally require a non-empty string."""
    if not isinstance(v, str):
        if required:
            raise ValidationError(f'"{name}" is missing.')
        return ""
    out = v.strip()[:max]
    if required and not out:
        raise ValidationError(f'"{name}" is empty.')
    return out


def _number(v):
    if isinstance(v, bool):
        return 1.0 if v else 0.0
    if isinstance(v, (int, float)):
        return float(v)
    if v is None:
        return 0.0
    if isinstance(v, str):
        s = v.strip()
        if s == "":
            return 0.0
        try:
            return float(s)
        except ValueError:
            raise ValidationError("not a number") from None
    raise ValidationError("not a number")


def score(v, name="score"):
    try:
        n = _number(v)
    except ValidationError:
        raise ValidationError(f'"{name}" is not a number.') from None
    if not math.isfinite(n):
        raise ValidationError(f'"{name}" is not a number.')
    return max(0, min(100, math.floor(n + 0.5)))


def array(v, name="items"):
    if v is None:
        return []
    if not isinstance(v, list):
        raise ValidationError(f'"{name}" is not a list.')
    return v


def string_list(v, *, max=6, max_len=500):
    items = array(v, "list")
    out = []
    for item in items:
        text = item.strip()[:max_len] if isinstance(item, str) else ""
        if text:
            out.append(text)
        if len(out) >= max:
            break
    return out


TYPE_MAP = [
    ("indian", "Indian English"),
    ("spell", "Spelling"),
    ("punct", "Punctuation"),
    ("tone", "Tone"),
    ("clarity", "Clarity"),
    ("word", "Word choice"),
    ("vocab", "Word choice"),
    ("vocabulary", "Word choice"),
    ("grammar", "Grammar"),
]

TYPES = {"Grammar", "Spelling", "Punctuation", "Word choice", "Clarity", "Tone", "Indian English"}


def normalize_type(value):
    s = str(value or "").lower()
    if "indian" in s:
        return "Indian English"
    for needle, label in TYPE_MAP:
        if needle in s:
            return label
    return "Grammar"


def is_known_type(label):
    return label in TYPES

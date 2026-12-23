"""Demo mode — only used when LLM_MOCK=1 (or LLM_PROVIDER=mock).

Lets the whole UI run without an API key. Every response is clearly marked
as sample data in the interface, and nothing here pretends to be AI output.
"""
import math
import re

RULES = [
    (re.compile(r"\bI am agree\b", re.I), "I agree", "Grammar", '"Agree" is already a verb, so it does not take "am".'),
    (re.compile(r"\bmore better\b", re.I), "better", "Grammar", '"Better" is already the comparative, so "more" is not needed.'),
    (re.compile(r"\bHe go\b"), "He goes", "Grammar", 'With "he", add -s to the verb in the present simple.'),
    (re.compile(r"\bShe go\b"), "She goes", "Grammar", 'With "she", add -s to the verb in the present simple.'),
    (re.compile(r"\bthe information are\b", re.I), "the information is", "Grammar", '"Information" is uncountable, so it takes a singular verb.'),
    (re.compile(r"\bdiscuss about\b", re.I), "discuss", "Indian English", 'In standard English you "discuss something", without "about".'),
    (re.compile(r"\breturn back\b", re.I), "return", "Indian English", '"Return" already means "go back", so "back" is extra.'),
    (re.compile(r"\brevert back\b", re.I), "reply", "Indian English", '"Reply" is clearer and standard; "revert" means to go back to a previous state.'),
    (re.compile(r"\bprepone\b", re.I), "bring forward", "Indian English", '"Prepone" is Indian English; "bring forward" is the standard phrase.'),
    (re.compile(r"\bdo the needful\b", re.I), "take the necessary action", "Indian English", '"Do the needful" is dated Indian English; say what action you need.'),
]

VOCAB = [
    (re.compile(r"\bvery good\b", re.I), "excellent", '"Excellent" is stronger and more precise than "very good".'),
    (re.compile(r"\bvery bad\b", re.I), "poor", '"Poor" is more precise than "very bad".'),
    (re.compile(r"\bgood\b", re.I), "effective", '"Effective" says what is good about it.'),
    (re.compile(r"\bbig\b", re.I), "substantial", '"Substantial" is more precise in formal writing.'),
    (re.compile(r"\bmany things\b", re.I), "several factors", '"Factors" names what the things are.'),
]


def _sentence_around(text, index):
    before = text[:index]
    start = max(before.rfind("."), before.rfind("!"), before.rfind("?"), before.rfind("\n")) + 1
    rest = text[index:]
    m = re.search(r"[.!?\n]", rest)
    end = len(text) if m is None else index + m.end()
    return text[start:end].strip()


def mock_analyze(text, language="en", mode="formal"):
    found = []
    for pattern, fix, typ, why in RULES:
        for m in pattern.finditer(text):
            found.append({"index": m.start(), "original": m.group(0), "fix": fix, "type": typ, "why": why})
    found.sort(key=lambda f: f["index"])

    errors = []
    last_end = -1
    for f in found:
        if f["index"] < last_end:
            continue
        errors.append(
            {
                "original": f["original"],
                "fix": f["fix"],
                "type": f["type"],
                "sentence": _sentence_around(text, f["index"]),
                "explanation": f["why"],
            }
        )
        last_end = f["index"] + len(f["original"])

    corrected = text
    for e in reversed(errors):
        at = text.find(e["original"])
        if at == -1:
            continue
        corrected = corrected[:at] + e["fix"] + corrected[at + len(e["original"]) :]

    n = len(errors)
    words = len([w for w in re.split(r"\s+", text.strip()) if w]) or 1
    sentences = len([s for s in re.split(r"[.!?]+", text) if s.strip()]) or 1
    avg = words / sentences
    level = "Easy" if avg <= 14 else "Moderate" if avg <= 22 else "Difficult"
    tone_by_mode = {"formal": "Formal", "casual": "Casual", "academic": "Academic", "email": "Professional"}

    vocabulary_suggestions = []
    used_to = set()
    for pattern, to, why in VOCAB:
        m = pattern.search(text)
        if m and to not in used_to and len(vocabulary_suggestions) < 3:
            used_to.add(to)
            vocabulary_suggestions.append({"from": m.group(0), "to": to, "why": why})

    return {
        "corrected": corrected or text,
        "errors": errors,
        "scores": {
            "grammar": max(50, 94 - 9 * n),
            "clarity": max(55, 90 - 3 * n),
            "vocabulary": max(55, 84 - 2 * n),
        },
        "readability": {
            "level": level,
            "note": f"About {math.floor(avg + 0.5)} words per sentence — {level.lower()} to read.",
        },
        "tone": {
            "label": tone_by_mode.get(mode, "Neutral"),
            "note": "Sample tone reading (demo mode).",
        },
        "vocabularySuggestions": vocabulary_suggestions,
        "indianEnglish": [
            {"original": e["original"], "fix": e["fix"], "note": e["explanation"]}
            for e in errors
            if e["type"] == "Indian English"
        ][:5],
    }


def mock_chat(messages=None):
    messages = messages or []
    last = next((m for m in reversed(messages) if m.get("role") == "user"), None)
    raw = ((last.get("content") if last else "") or "").strip()
    raw = re.sub(r"[.!?]+$", "", raw)
    snippet = raw[:60] or "that"
    return {
        "reply": f'That\'s a good start — you mentioned "{snippet}". Can you tell me a little more about what happened next?',
        "tip": "Sample reply (demo mode) — connect your API key for real conversation practice.",
    }


def mock_tool(tool, input=None):
    input = input or {}
    if tool == "email":
        recipient = (input.get("recipient") or "Sir/Madam").strip()
        purpose = (input.get("purpose") or "share a short update").strip()
        points = (input.get("points") or "").strip()
        purpose_clean = re.sub(r"^to\s+", "", purpose, count=1, flags=re.I)
        body = (
            f"Dear {recipient},\n\n"
            f"I am writing to {purpose_clean}.\n\n"
            + (f"{points}\n\n" if points else "")
            + "Thank you for your time. I look forward to your reply.\n\n"
            + "Kind regards,\n[Your name]"
        )
        return {
            "subject": "" if input.get("kind") == "letter" else f"Regarding {purpose_clean[:60]}",
            "body": body,
            "tips": ['Sample output (demo mode). Replace "[Your name]" with your name before sending.'],
        }

    if tool == "resume":
        line = (input.get("line") or "Worked on a team project").strip()
        line = re.sub(r"^[-•*]\s*", "", line, count=1)
        words = line.split()
        verb = words[0].lower() if words else ""
        upgrades = {
            "worked": "Contributed to",
            "helped": "Supported",
            "did": "Completed",
            "was": "Served as",
            "were": "Served as",
            "responsible": "Managed",
        }
        if re.match(r"^responsible\s+(for\s+)?", line, re.I):
            text = re.sub(r"^responsible\s+(for\s+)?", "Managed ", line, count=1, flags=re.I)
        elif re.match(r"^worked\s+on\s+", line, re.I):
            text = re.sub(r"^worked\s+on\s+", "Contributed to ", line, count=1, flags=re.I)
        elif verb in upgrades:
            text = upgrades[verb] + line[len(words[0]) :]
        else:
            text = (line[:1].upper() + line[1:]) if line else line
        text = text.strip()
        if text and not re.search(r"[.!?]$", text):
            text += "."
        cleaner = (line[:1].upper() + line[1:]) + ("" if re.search(r"[.!?]$", line) else ".")
        return {
            "improved": [
                {"text": text, "why": "Keeps every fact you gave and puts the action first."},
                {"text": cleaner, "why": "A cleaner, shorter version of the same line."},
            ],
            "note": "Sample output (demo mode). No new achievements were added.",
        }

    if tool == "interview":
        return {
            "polished": (input.get("answer") or "").strip(),
            "tips": ["Sample output (demo mode) — add a concrete example so your answer is easy to remember."],
        }

    if tool == "telugu":
        return {
            "english": "Sample translation (demo mode): connect an API key to translate your Telugu text into natural English.",
            "notes": [
                "Demo mode returns a placeholder, not a real translation.",
                "With an API key, each note names the Telugu phrase, the English it became, and why.",
                "Word order, tense and politeness are the choices it explains most often.",
            ],
        }

    if tool == "exam":
        timed = (input.get("timeLimit") or 0) > 0 and (input.get("timeUsed") or 0) > 0
        feedback = "Sample feedback (demo mode): your answer addresses the question and is easy to follow. Add one specific example to make your point stronger."
        if timed:
            feedback = (
                "Sample feedback (demo mode): your answer addresses the question and is easy to follow. "
                f"You used about {input['timeUsed']} of {input['timeLimit']} minutes — a steady pace. "
                "Add one specific example to make your point stronger."
            )
        return {
            "feedback": feedback,
            "strengths": ["Clear opening line", "Stays on the topic"],
            "improvements": ["Support the main point with an example", "Vary sentence length"],
            "estimate": {"band": "Estimated: moderate", "note": "Demo mode sample — not an exam score."},
        }

    if tool == "vocab":
        return {
            "words": [
                {
                    "word": "meticulous",
                    "meaning": "very careful about small details",
                    "example": "She kept meticulous notes during the lab so she could revise later.",
                    "tip": 'Use it for careful, detailed work — stronger than "very careful".',
                },
                {
                    "word": "concise",
                    "meaning": "short and clear, with no extra words",
                    "example": "His answer was concise and covered every point in five lines.",
                    "tip": "A concise answer says a lot in few words; it does not mean a short, incomplete one.",
                },
                {
                    "word": "substantial",
                    "meaning": "large or important in amount or value",
                    "example": "The team made a substantial improvement to the app in one week.",
                    "tip": 'Use it instead of "big" when you mean important or a large amount.',
                },
                {
                    "word": "demonstrate",
                    "meaning": "to show clearly with an example or proof",
                    "example": "The report demonstrates how time management reduces exam stress.",
                    "tip": 'In exams, "demonstrate" sounds more formal than "show".',
                },
                {
                    "word": "considerable",
                    "meaning": "fairly large in size, amount or degree",
                    "example": "Regular practice made a considerable difference to her writing score.",
                    "tip": 'Use "considerable" before uncountable nouns like effort, progress or time.',
                },
            ],
            "note": "Sample words (demo mode) — connect an API key for words chosen for your topic.",
        }

    if tool == "paraphrase":
        return {
            "paraphrased": (input.get("text") or "").strip(),
            "reminders": [
                "Always cite the author and source when you use someone else's idea, data or exact words.",
                "Sample output (demo mode) — connect an API key for real paraphrasing.",
            ],
        }

    return {}


def mock_translate(text, source="auto", target="en"):
    """Demo-mode translation: clearly marked sample text, never presented as a real translation."""
    names = {
        "en": "English", "hi": "Hindi", "te": "Telugu", "ta": "Tamil", "kn": "Kannada", "ml": "Malayalam",
        "mr": "Marathi", "bn": "Bengali", "gu": "Gujarati", "pa": "Punjabi", "or": "Odia", "ur": "Urdu",
        "as": "Assamese", "fr": "French", "de": "German", "es": "Spanish", "ar": "Arabic", "zh": "Chinese",
        "ja": "Japanese",
    }
    name = names.get(target, target)
    detected = source if source != "auto" else ("en" if re.search(r"[A-Za-z]", text or "") else "hi")
    snippet = " ".join((text or "").split())[:400]
    return {
        "translation": f"[Demo translation into {name}] {snippet}",
        "detected_source": detected,
        "note": f"Demo mode (LLM_MOCK) — this is sample text, not a real {name} translation.",
    }

"""Prompts, input checks and reply normalisers for the seven writing tools."""
import math
import re

from llm import generate_json
from mock import mock_tool
from normalize import ValidationError, array, coalesce, is_obj, string_list, to_str

SYSTEM_PROMPT = (
    "You are WriteCoach, a careful writing coach for Indian college students preparing for exams, placements and everyday writing. "
    "You keep the student's meaning and facts, write in plain English, and never invent details. "
    "You always reply with exactly one valid JSON object and nothing else: no markdown, no code fences, no commentary."
)


def req(v, name, max=4000):
    return to_str(v, max=max, required=True, name=name)


def _opt_list(raw, key):
    """`raw[key] ?? []`"""
    value = raw.get(key)
    return [] if value is None else value


def normalize_email(raw):
    if not is_obj(raw):
        raise ValidationError("Reply is not an object.")
    body = req(raw.get("body"), "body", 4000)
    return {
        "subject": to_str(raw.get("subject"), max=200),
        "body": body,
        "tips": string_list(_opt_list(raw, "tips"), max=3, max_len=240),
    }


def normalize_resume(raw):
    if not is_obj(raw):
        raise ValidationError("Reply is not an object.")
    improved = []
    for item in array(raw.get("improved"), "improved"):
        if not is_obj(item):
            continue
        text = to_str(item.get("text"), max=240)
        why = to_str(coalesce(item, "why", "reason"), max=300)
        if text and len(improved) < 3:
            improved.append({"text": text, "why": why})
    if not improved:
        raise ValidationError('"improved" has no usable lines.')
    return {"improved": improved, "note": to_str(raw.get("note"), max=300)}


def normalize_interview(raw):
    if not is_obj(raw):
        raise ValidationError("Reply is not an object.")
    return {
        "polished": req(coalesce(raw, "polished", "answer"), "polished", 4000),
        "tips": string_list(_opt_list(raw, "tips"), max=4, max_len=240),
    }


def normalize_telugu(raw):
    if not is_obj(raw):
        raise ValidationError("Reply is not an object.")
    return {
        "english": req(coalesce(raw, "english", "translation"), "english", 4000),
        "notes": string_list(_opt_list(raw, "notes"), max=5, max_len=300),
    }


def normalize_vocab(raw):
    if not is_obj(raw):
        raise ValidationError("Reply is not an object.")
    seen = set()
    words = []
    for item in array(raw.get("words"), "words"):
        if not is_obj(item):
            continue
        word = to_str(coalesce(item, "word", "term"), max=60)
        meaning = to_str(coalesce(item, "meaning", "definition"), max=240)
        example = to_str(coalesce(item, "example", "exampleSentence"), max=320)
        tip = to_str(coalesce(item, "tip", "why"), max=240)
        key = word.lower()
        if word and meaning and key not in seen and len(words) < 6:
            seen.add(key)
            words.append({"word": word, "meaning": meaning, "example": example, "tip": tip})
    if len(words) < 3:
        raise ValidationError('"words" needs at least three usable word entries.')
    return {"words": words, "note": to_str(raw.get("note"), max=300)}


def normalize_exam(raw):
    if not is_obj(raw):
        raise ValidationError("Reply is not an object.")
    est = raw.get("estimate") if is_obj(raw.get("estimate")) else {}
    band = to_str(est.get("band"), max=60)
    if band and not re.match(r"^estimate", band, re.I):
        band = "Estimated: " + re.sub(r"^estimated:?\s*", "", band, count=1, flags=re.I)
    return {
        "feedback": req(raw.get("feedback"), "feedback", 2000),
        "strengths": string_list(_opt_list(raw, "strengths"), max=3, max_len=240),
        "improvements": string_list(_opt_list(raw, "improvements"), max=3, max_len=240),
        "estimate": {
            "band": band or "Estimated: see feedback",
            "note": to_str(est.get("note"), max=240)
            or "This is only an estimate for practice — it is not an actual exam score.",
        },
    }


def normalize_paraphrase(raw):
    if not is_obj(raw):
        raise ValidationError("Reply is not an object.")
    return {
        "paraphrased": req(coalesce(raw, "paraphrased", "text"), "paraphrased", 6000),
        "reminders": string_list(_opt_list(raw, "reminders"), max=3, max_len=260),
    }


def _minutes(v, cap):
    try:
        n = float(v) if not isinstance(v, bool) else (1.0 if v else 0.0)
    except (TypeError, ValueError):
        return 0
    if not math.isfinite(n) or n <= 0:
        return 0
    return min(int(math.floor(n + 0.5)), cap)


def _validate_email(input):
    kind = "letter" if input.get("kind") == "letter" else "email"
    purpose = req(input.get("purpose"), "purpose", 500)
    recipient = to_str(input.get("recipient"), max=120)
    points = to_str(input.get("points"), max=1500)
    tone = input.get("tone") if input.get("tone") in ("formal", "neutral", "warm") else "formal"
    return {"kind": kind, "purpose": purpose, "recipient": recipient, "points": points, "tone": tone}


def _prompt_email(i):
    what = "short formal letter" if i["kind"] == "letter" else "short, clear email"
    recipient = i["recipient"] or 'not given — use a neutral greeting such as "Dear Sir/Madam"'
    points = i["points"] or "not given — keep to the purpose only"
    return f"""TASK: Write a {what} for a college student.
DETAILS
- Recipient: {recipient}
- Purpose: {i['purpose']}
- Key points to include: {points}
- Tone: {i['tone']}
RULES
- Use ONLY the details given. Do NOT invent names, dates, numbers, designations, promises or attachments.
- Email: short subject line, greeting, short paragraphs, sign-off with the placeholder [Your name]. 100-160 words. Put the subject in "subject".
- Letter: no subject line (return "subject": ""), formal letter layout with greeting and sign-off with [Your name]. 120-180 words.
- Plain, correct English that a student can actually send. Do not use fake reference numbers.
- "tips": up to 3 short sending tips (max 20 words each).
Return ONLY JSON: {{"subject": "", "body": "", "tips": [""]}}"""


def _validate_resume(input):
    return {"line": req(input.get("line"), "line", 600), "role": to_str(input.get("role"), max=120)}


def _prompt_resume(i):
    role = i["role"] or "an internship or first job"
    return f"""TASK: Improve this resume line for a student applying for: {role}.
RESUME LINE:
\"\"\"{i['line']}\"\"\"
RULES
- Return 1 to 3 improved versions. Each is ONE resume line of at most 28 words starting with a strong action verb (past or present tense). No first-person pronouns ("I", "my").
- Use ONLY facts in the line. NEVER invent achievements, numbers, metrics, tools, employers, dates or results. If the line has no numbers, do not add any.
- If the line is already strong, keep it close and polish the wording.
- "why" explains the change in one short sentence. "note" is an optional short remark about what the student could add themselves (for example a real number or result), or "".
Return ONLY JSON: {{"improved": [{{"text": "", "why": ""}}], "note": ""}}"""


def _validate_interview(input):
    return {
        "question": req(input.get("question"), "question", 500),
        "answer": req(input.get("answer"), "answer", 4000),
    }


def _prompt_interview(i):
    return f"""TASK: Polish a student's spoken interview answer so it is clear, confident and brief.
INTERVIEW QUESTION: {i['question']}
STUDENT'S ANSWER (rough draft):
\"\"\"{i['answer']}\"\"\"
RULES
- Keep the student's real experience, opinions and examples. NEVER invent facts, employers, results or numbers.
- Fix grammar, tighten rambling and give it a clear shape (point first, then one example if the draft has one). At most 150 words.
- Natural first-person spoken English, as the student would say it.
- "tips": 2 to 3 short, specific delivery tips (max 20 words each).
Return ONLY JSON: {{"polished": "", "tips": [""]}}"""


def _validate_telugu(input):
    return {"text": req(input.get("text"), "text", 4000)}


def _prompt_telugu(i):
    return f"""TASK: Translate the Telugu text below into natural, correct English that keeps the writer's meaning and tone. Then explain how the key parts were translated.
TELUGU TEXT:
\"\"\"{i['text']}\"\"\"
RULES
- Translate every idea and do not add explanations or new content. Keep names, numbers and places as they are.
- Use everyday English a student would write — natural, not word-for-word.
- "notes": 3 to 5 short notes that explain the translation choices, so the student learns from every change. Each note names the Telugu word or phrase, shows the English it became, and says why. Example: "చాలా బాగుంది → 'excellent' — Telugu often uses one strong word where English would say 'very good'." Cover the choices that a word-for-word translation would get wrong (word order, tense, politeness, idioms, missing articles). Skip choices that are plain one-to-one words. Use [] only when the text is a single short sentence with nothing to explain.
Return ONLY JSON: {{"english": "", "notes": [""]}}"""


def _validate_exam(input):
    return {
        "examType": to_str(input.get("examType"), max=120),
        "question": req(input.get("question"), "question", 1500),
        "answer": req(input.get("answer"), "answer", 6000),
        "timeLimit": _minutes(input.get("timeLimit"), 180),
        "timeUsed": _minutes(input.get("timeUsed"), 7200),
    }


def _prompt_exam(i):
    timing = ""
    if i["timeLimit"] > 0 and i["timeUsed"] > 0:
        timing = (
            f"- Timed practice: the student wrote this in about {i['timeUsed']} of {i['timeLimit']} minutes. "
            "Use that only as context for one pacing remark if it matters; do not invent a score or a speed grade."
        )
    timing_block = f"{timing}\n" if timing else ""
    exam_type = i["examType"] or "a general academic exam"
    return f"""TASK: Give practice feedback on a student's exam-style answer. This is practice feedback, NOT an official score.
EXAM OR TASK (optional): {exam_type}
QUESTION: {i['question']}
STUDENT'S ANSWER:
\"\"\"{i['answer']}\"\"\"
RULES
- Judge the answer against what this kind of exam usually expects: answering the question, structure, clarity, grammar and use of examples or reasons.
- "feedback": 3 to 5 plain, encouraging sentences on what works and what to fix next.
- "strengths": 2 to 3 specific points. "improvements": 2 to 3 specific, actionable points.
- "estimate": {{"band": "Estimated: weak | moderate | good | strong", "note": "one sentence saying this is only a practice estimate and not an actual exam score"}}.
- Never claim to know an official marking scheme or guarantee a score.
{timing_block}Return ONLY JSON: {{"feedback": "", "strengths": [""], "improvements": [""], "estimate": {{"band": "Estimated: moderate", "note": ""}}}}"""


def _validate_vocab(input):
    level = input.get("level") if input.get("level") in ("simple", "college", "advanced") else "college"
    return {
        "topic": req(input.get("topic"), "topic", 200),
        "context": to_str(input.get("context"), max=200),
        "level": level,
    }


def _prompt_vocab(i):
    level_hint = {
        "simple": "simple, everyday words a school student can use",
        "college": "college-level words useful in exams, emails and assignments",
        "advanced": "advanced, precise words for competitive exams, interviews and academic writing",
    }[i["level"]]
    context = i["context"] or "general college writing"
    return f"""TASK: Help a student learn new English words related to what they typed.
STUDENT'S INPUT: "{i['topic']}"
WHERE THEY WILL USE IT: {context}
LEVEL: {level_hint}
RULES
- Return exactly 5 useful words or short phrases (one to three words each) that are worth learning for this input.
- If the input is a common or overused word (for example "good" or "very bad"), give stronger or more precise alternatives. If it is a topic (for example "environment" or "interview"), give words commonly used to discuss it. Never return the input itself.
- Only real, standard English words. No made-up words, no obscure jargon, no duplicates.
- "meaning": a plain-English definition a student understands at once (max 18 words), not a dictionary copy.
- "example": one natural sentence that uses the word, in a student's world (campus, exams, work, daily life).
- "tip": one short memory hook, collocation or warning about how to use it (max 18 words).
- "note": one short encouraging sentence about how to practise these words, or "".
Return ONLY JSON: {{"words": [{{"word": "", "meaning": "", "example": "", "tip": ""}}], "note": ""}}"""


def _validate_paraphrase(input):
    return {"text": req(input.get("text"), "text", 4000)}


def _prompt_paraphrase(i):
    return f"""TASK: Rewrite the passage below in the student's own words so it reads as original writing. This is a learning aid — never help hide sources or avoid citation.
PASSAGE:
\"\"\"{i['text']}\"\"\"
RULES
- Keep the same meaning, facts, names and numbers; change the wording and sentence structure clearly.
- Keep the student's level of English; do not add new ideas.
- Do not invent sources or references.
- "reminders": 1 to 3 short citation reminders that fit this passage (for example: cite the idea, give the source, use quotation marks for exact words, add the link or page number).
- If the passage reads like a quotation or someone else's idea, say so in the reminders.
Return ONLY JSON: {{"paraphrased": "", "reminders": [""]}}"""


TOOLS = {
    "email": {"validate_input": _validate_email, "prompt": _prompt_email, "validate": normalize_email},
    "resume": {"validate_input": _validate_resume, "prompt": _prompt_resume, "validate": normalize_resume},
    "interview": {"validate_input": _validate_interview, "prompt": _prompt_interview, "validate": normalize_interview},
    "telugu": {"validate_input": _validate_telugu, "prompt": _prompt_telugu, "validate": normalize_telugu},
    "exam": {"validate_input": _validate_exam, "prompt": _prompt_exam, "validate": normalize_exam},
    "vocab": {"validate_input": _validate_vocab, "prompt": _prompt_vocab, "validate": normalize_vocab},
    "paraphrase": {"validate_input": _validate_paraphrase, "prompt": _prompt_paraphrase, "validate": normalize_paraphrase},
}


def run_tool(tool, raw_input):
    spec = TOOLS.get(tool)
    if not spec:
        raise ValidationError("Unknown tool.")
    input = spec["validate_input"](raw_input if is_obj(raw_input) else {})
    result = generate_json(
        system=SYSTEM_PROMPT,
        user=spec["prompt"](input),
        validate=spec["validate"],
        mock=lambda: mock_tool(tool, input),
        max_tokens=2048,
        temperature=0.4,
    )
    return {**result["data"], "mock": result["mock"]}

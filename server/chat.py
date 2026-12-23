"""Conversation practice: the student chats with a warm English coach."""
from llm import generate_json
from mock import mock_chat
from normalize import ValidationError, is_obj, to_str
from schemas import RawChatReply, validate_raw

SYSTEM_PROMPT = (
    "You are WriteCoach, a warm English conversation practice partner for Indian college students. "
    "You chat about everyday topics, campus life, interviews and email etiquette, and you give one gentle language tip when it helps. "
    "You always reply with one valid JSON object and nothing else."
)


def normalize(raw):
    raw = validate_raw(RawChatReply, raw)
    return {
        "reply": to_str(raw.get("reply"), max=1200, required=True, name="reply"),
        "tip": to_str(raw.get("tip"), max=240),
    }


def chat_reply(messages):
    items = []
    for m in messages:
        if not is_obj(m):
            continue
        content = to_str(m.get("content"), max=1500)
        if content:
            role = "assistant" if m.get("role") == "assistant" else "user"
            items.append({"role": role, "content": content})
    items = items[-12:]

    if not items or items[-1]["role"] != "user":
        raise ValidationError("Write a message first.")

    transcript = "\n".join(f"{'Student' if m['role'] == 'user' else 'Coach'}: {m['content']}" for m in items)

    user = f"""Conversation so far:
{transcript}

Write the Coach's next turn. Reply in 1-3 natural English sentences, and end with a short follow-up question when it fits. "tip" is one gentle, specific language tip about the student's latest message (max 20 words), or "" when there is nothing useful to say.

Return ONLY JSON: {{"reply": "", "tip": ""}}"""

    result = generate_json(
        system=SYSTEM_PROMPT,
        user=user,
        validate=normalize,
        mock=lambda: mock_chat(items),
        max_tokens=700,
        temperature=0.7,
    )
    return {**result["data"], "mock": result["mock"]}

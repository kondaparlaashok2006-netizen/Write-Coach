"""Read text from uploaded PDF and Word files with pypdf and python-docx."""
from io import BytesIO

from normalize import ValidationError

MAX_UPLOAD_BYTES = 5 * 1024 * 1024
MAX_PDF_PAGES = 20
MAX_EXTRACT_CHARS = 60000


def _clean(text):
    lines = [line.rstrip() for line in (text or "").replace("\r\n", "\n").replace("\r", "\n").split("\n")]
    out = []
    blank = 0
    for line in lines:
        if line.strip():
            blank = 0
            out.append(line)
        else:
            blank += 1
            if blank <= 1:
                out.append("")
    return "\n".join(out).strip()[:MAX_EXTRACT_CHARS]


def extract_pdf(data):
    from pypdf import PdfReader

    try:
        reader = PdfReader(BytesIO(data))
    except Exception:
        raise ValidationError("That PDF could not be opened. It may be damaged.") from None
    if getattr(reader, "is_encrypted", False):
        try:
            if reader.decrypt("") == 0:
                raise ValidationError("That PDF is password-protected. Remove the password or paste the text instead.")
        except ValidationError:
            raise
        except Exception:
            raise ValidationError("That PDF is password-protected. Remove the password or paste the text instead.") from None
    try:
        total = len(reader.pages)
    except Exception:
        total = 0
    if total == 0:
        raise ValidationError("That PDF has no pages.")
    pages = min(total, MAX_PDF_PAGES)
    chunks = []
    for i in range(pages):
        try:
            text = reader.pages[i].extract_text() or ""
        except Exception:
            text = ""
        text = text.strip()
        if text:
            chunks.append(text)
    out = _clean("\n\n".join(chunks))
    if not out:
        raise ValidationError("No selectable text was found in that PDF — it may be a scanned image. Copy the text and paste it instead.")
    return {"text": out, "pages": pages, "truncated": total > pages}


def extract_docx(data):
    from docx import Document

    try:
        document = Document(BytesIO(data))
    except Exception:
        raise ValidationError("That Word file could not be opened. It may be damaged or not a .docx file.") from None
    parts = []
    for para in document.paragraphs:
        text = (para.text or "").strip()
        if text:
            parts.append(text)
    for table in document.tables:
        for row in table.rows:
            cells = [(cell.text or "").strip() for cell in row.cells]
            cells = [c for c in cells if c]
            if cells:
                parts.append(" | ".join(cells))
    out = _clean("\n".join(parts))
    if not out:
        raise ValidationError("No text was found in that Word file. Is it a scanned document?")
    return {"text": out}


def extract_text(filename, data):
    """Returns {text, pages?, truncated?} or raises ValidationError with a friendly message."""
    if not data:
        raise ValidationError("That file is empty.")
    if len(data) > MAX_UPLOAD_BYTES:
        raise ValidationError("That file is larger than 5 MB. Try a smaller file or paste the text instead.")
    name = (filename or "").lower()

    if name.endswith(".pdf"):
        return extract_pdf(data)
    if name.endswith(".docx"):
        return extract_docx(data)
    if name.endswith(".txt") or name.endswith(".md"):
        try:
            text = data.decode("utf-8-sig")
        except UnicodeDecodeError:
            text = data.decode("utf-8", "replace")
        out = _clean(text)
        if not out:
            raise ValidationError("That file is empty.")
        return {"text": out}
    if name.endswith(".doc"):
        raise ValidationError("Old .doc files are not supported. Save the file as .docx or PDF and try again.")
    raise ValidationError("Unsupported file type. Upload a PDF, Word (.docx) or .txt file.")

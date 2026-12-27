"""Accurate DOCX creation & extraction using python-docx."""

import io
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import Response

router = APIRouter(prefix="/api/docx", tags=["docx"])


@router.post("/from-text")
async def text_to_docx(
    text: str = Form(...),
    title: str = Form("document"),
):
    try:
        from docx import Document
    except ImportError as exc:
        raise HTTPException(503, "python-docx is not installed. Run: pip install python-docx") from exc

    doc = Document()
    for line in text.splitlines():
        stripped = line.strip()
        if stripped.startswith("### "):
            doc.add_heading(stripped[4:], level=3)
        elif stripped.startswith("## "):
            doc.add_heading(stripped[3:], level=2)
        elif stripped.startswith("# "):
            doc.add_heading(stripped[2:], level=1)
        elif stripped.startswith("- ") or stripped.startswith("* "):
            doc.add_paragraph(stripped[2:], style="List Bullet")
        else:
            doc.add_paragraph(line)

    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)
    safe_name = "".join(c if c.isalnum() or c in "-_" else "_" for c in title).strip("_") or "document"
    return Response(
        content=buf.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}.docx"'},
    )


@router.post("/to-text")
async def docx_to_text(file: UploadFile = File(...)):
    try:
        from docx import Document
    except ImportError as exc:
        raise HTTPException(503, "python-docx is not installed. Run: pip install python-docx") from exc

    raw = await file.read()
    try:
        doc = Document(io.BytesIO(raw))
        lines = [p.text for p in doc.paragraphs]
        for table in doc.tables:
            lines.append("")
            for row in table.rows:
                lines.append(" | ".join(cell.text.strip().replace("\n", " ") for cell in row.cells))
    except Exception as exc:
        raise HTTPException(400, f"Could not parse DOCX: {exc}") from exc

    return {"filename": file.filename, "text": "\n".join(lines)}

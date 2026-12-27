"""Native PDF operations using pikepdf & PyMuPDF (AES-256 open-password, text extraction, compression)."""

from pathlib import Path
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import Response
from services.temp_cleanup import temp_workspace

router = APIRouter(prefix="/api/pdf", tags=["pdf"])


@router.post("/encrypt")
async def encrypt_pdf(
    file: UploadFile = File(...),
    user_password: str = Form(...),
    owner_password: str = Form(""),
):
    try:
        import pikepdf
    except ImportError as exc:
        raise HTTPException(503, "pikepdf is not installed. Run: pip install pikepdf") from exc

    if not user_password:
        raise HTTPException(400, "Password is required.")

    raw = await file.read()
    with temp_workspace("ff_pdf_enc_") as tmp:
        src = tmp / "in.pdf"
        dst = tmp / "out.pdf"
        src.write_bytes(raw)
        try:
            with pikepdf.open(src) as pdf:
                enc = pikepdf.Encryption(
                    user=user_password,
                    owner=owner_password or user_password,
                    R=6,  # AES-256
                )
                pdf.save(dst, encryption=enc)
        except Exception as exc:
            raise HTTPException(400, f"Could not encrypt PDF: {exc}") from exc

        out_name = f"locked_{Path(file.filename or 'document.pdf').name}"
        return Response(
            content=dst.read_bytes(),
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{out_name}"'},
        )


@router.post("/decrypt")
async def decrypt_pdf(
    file: UploadFile = File(...),
    password: str = Form(...),
):
    try:
        import pikepdf
    except ImportError as exc:
        raise HTTPException(503, "pikepdf is not installed. Run: pip install pikepdf") from exc

    raw = await file.read()
    with temp_workspace("ff_pdf_dec_") as tmp:
        src = tmp / "in.pdf"
        dst = tmp / "out.pdf"
        src.write_bytes(raw)
        try:
            with pikepdf.open(src, password=password) as pdf:
                pdf.save(dst)
        except pikepdf.PasswordError as exc:
            raise HTTPException(401, "Incorrect PDF password.") from exc
        except Exception as exc:
            raise HTTPException(400, f"Could not decrypt PDF: {exc}") from exc

        out_name = f"unlocked_{Path(file.filename or 'document.pdf').name}"
        return Response(
            content=dst.read_bytes(),
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{out_name}"'},
        )


@router.post("/extract-text")
async def extract_pdf_text(file: UploadFile = File(...)):
    try:
        import fitz  # PyMuPDF
    except ImportError as exc:
        raise HTTPException(503, "PyMuPDF is not installed. Run: pip install pymupdf") from exc

    raw = await file.read()
    try:
        doc = fitz.open(stream=raw, filetype="pdf")
        pages = []
        for idx, page in enumerate(doc):
            pages.append(f"--- Page {idx + 1} ---\n{page.get_text('text')}")
        doc.close()
    except Exception as exc:
        raise HTTPException(400, f"Failed to read PDF: {exc}") from exc

    return {
        "filename": file.filename,
        "pageCount": len(pages),
        "text": "\n\n".join(pages),
    }


@router.post("/compress")
async def compress_pdf(file: UploadFile = File(...)):
    try:
        import pikepdf
    except ImportError as exc:
        raise HTTPException(503, "pikepdf is not installed. Run: pip install pikepdf") from exc

    raw = await file.read()
    with temp_workspace("ff_pdf_cmp_") as tmp:
        src = tmp / "in.pdf"
        dst = tmp / "out.pdf"
        src.write_bytes(raw)
        try:
            with pikepdf.open(src) as pdf:
                pdf.save(
                    dst,
                    compress_streams=True,
                    object_stream_mode=pikepdf.ObjectStreamMode.generate,
                    recompress_flate=True,
                )
        except Exception as exc:
            raise HTTPException(400, f"Compression failed: {exc}") from exc

        out_name = f"compressed_{Path(file.filename or 'document.pdf').name}"
        return Response(
            content=dst.read_bytes(),
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{out_name}"'},
        )

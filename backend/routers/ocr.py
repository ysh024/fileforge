"""OCR text extraction using Tesseract (supports English, Hindi, or English+Hindi)."""

import io
from fastapi import APIRouter, File, Form, HTTPException, UploadFile

router = APIRouter(prefix="/api/ocr", tags=["ocr"])


@router.post("/extract")
async def ocr_extract(
    file: UploadFile = File(...),
    lang: str = Form("eng"),  # eng | hin | eng+hin
):
    try:
        import pytesseract
        from PIL import Image
    except ImportError as exc:
        raise HTTPException(
            503,
            "pytesseract/Pillow not installed. Run: pip install pytesseract pillow (and install Tesseract binary).",
        ) from exc

    raw = await file.read()
    try:
        img = Image.open(io.BytesIO(raw))
        text = pytesseract.image_to_string(img, lang=lang)
    except Exception as exc:
        raise HTTPException(
            400,
            f"OCR failed (ensure Tesseract binary and '{lang}' language data are installed): {exc}",
        ) from exc

    return {
        "filename": file.filename,
        "lang": lang,
        "text": text.strip(),
    }

"""
FileForge — Local Python FastAPI Heavy Engine
Binds strictly to 127.0.0.1 with localhost-only CORS.
"""

from importlib.util import find_spec
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import pdf, docx_tools, scan, ocr

app = FastAPI(
    title="FileForge Python Engine",
    version="0.2.0",
    description="Local heavy processing engine for FileForge (PDF, DOCX, Scan, OCR).",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(pdf.router)
app.include_router(docx_tools.router)
app.include_router(scan.router)
app.include_router(ocr.router)


def _has(pkg: str) -> bool:
    return find_spec(pkg) is not None


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "engine": "fileforge-python",
        "version": "0.2.0",
        "capabilities": {
            "pymupdf": _has("fitz"),
            "pikepdf": _has("pikepdf"),
            "python_docx": _has("docx"),
            "opencv": _has("cv2"),
            "pillow": _has("PIL"),
            "cryptography": _has("cryptography"),
            "pytesseract": _has("pytesseract"),
        },
    }


@app.get("/")
def root():
    return {
        "name": "FileForge Python Engine",
        "docs": "/docs",
        "health": "/api/health",
    }

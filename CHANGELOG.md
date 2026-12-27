# Changelog

## [v1.0.0] — 2026-12-27
### Complete Hybrid File, Scan & Crypto Suite
- **Frontend (`frontend/`, Next.js 15 + TypeScript + Tailwind):**
  - Universal Dropzone & auto file detection (`/`)
  - Editor & Formatter (`/editor`) with live sanitized Markdown/HTML preview (`DOMPurify`), format/minify/validate (`JSON`, `XML`, `HTML`, `YAML`)
  - Format Converter (`/convert`) — instant `MD ↔ HTML ↔ TXT`, `JSON ↔ XML ↔ YAML ↔ CSV`, browser `DOCX → HTML/MD/TXT` (`mammoth`), and Python `MD/TXT → DOCX`
  - Encrypt / Decrypt (`/crypto`) — real `AES-256-GCM` `.ffenc` vault (`PBKDF2-SHA256`, 250k rounds), `SHA-256` checksum, and Python native PDF open-password lock/unlock (`pikepdf`)
  - PDF Toolkit (`/pdf`) — browser `pdf-lib` merge/extract/split-to-ZIP/rotate + Python `pikepdf` compress & `PyMuPDF` text extraction
  - Text & Data Merge / Split (`/merge-split`) — merge TXT/MD/CSV (deduped headers)/JSON or split large files by lines to ZIP
  - Document Scanner & OCR (`/scan`) — live Python capability monitor, OpenCV edge crop/perspective warp/B&W/Grayscale/Color enhancement, and Tesseract OCR (`eng`/`hin`/`eng+hin`)
- **Backend (`backend/`, Python FastAPI):**
  - Modular routers: `pdf.py`, `docx_tools.py`, `scan.py`, `ocr.py` + `temp_cleanup.py`
- **Docs & Launchers:** `start.bat`, `README.md`, `LICENSE` (MIT), `CHANGELOG.md`, `favicon.svg`, `manifest.json`, `robots.txt`, `sitemap.xml`.

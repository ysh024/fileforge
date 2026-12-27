# FileForge — Hybrid All-in-One File, Scan & Crypto Suite

Convert, edit, encrypt/decrypt, merge, split, and scan documents & code files **100% locally**.

- **`frontend/`** — Next.js 15 (App Router, TypeScript, Tailwind CSS) instant browser engine (**works offline & deploys to Vercel for `$0`**).
- **`backend/`** — Local Python FastAPI heavy engine (`OpenCV` document scan, `Tesseract` OCR, accurate PDF/DOCX, native PDF AES-256 open-password encryption).

**Repository:** https://github.com/ysh024/fileforge  
**License:** [MIT](LICENSE) · **Changelog:** [CHANGELOG.md](CHANGELOG.md)

---

## Features (v1.0.0)

| Route | Tool | Runs On |
|---|---|---|
| `/` | Universal Dropzone & auto file detection | Browser |
| `/editor` | Edit, prettify, minify, validate (`MD`, `JSON`, `XML`, `HTML`, `YAML`, `TXT`) + sanitized live preview | Browser |
| `/convert` | `MD ↔ HTML ↔ TXT`, `JSON ↔ XML ↔ YAML ↔ CSV`, **`DOCX → HTML/MD/TXT` (`mammoth`)**, **`MD/TXT → DOCX`** | Browser + Python |
| `/crypto` | **`AES-256-GCM` `.ffenc` vault** (any file), `SHA-256` checksum, **native PDF password lock/unlock (`pikepdf`)** | Browser + Python |
| `/pdf` | Merge, extract page ranges, split all pages → ZIP, rotate (`pdf-lib`), **compress & extract text** | Browser + Python |
| `/merge-split` | Merge `.txt`/`.md`/`.csv` (smart header dedupe)/`.json` or split large files by line count → ZIP | Browser |
| `/scan` | **OpenCV document scanner** (auto-crop, perspective warp, shadow removal, B&W/Gray/Color) + **Tesseract OCR** (`eng`/`hin`/`eng+hin`) | Python Engine |

---

## Quick Start

Double-click **`start.bat`** on Windows (starts both Next.js UI + Python FastAPI engine when `.venv` exists).

### Manual Start

**From the project root (Browser-Only Mode — works immediately):**
```bash
npm run dev
```
Open **http://localhost:3000** in your browser. *(No Python backend required for Editor, Converter, `.ffenc` Crypto, PDF Merge/Split/Rotate, and Text Merge/Split.)*

**Backend (optional — unlocks Scan, OCR, Native PDF Passwords, Compress, Extract Text, DOCX Export):**
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

---

## Deploy Frontend to Vercel
- Import repo into Vercel and set **Root Directory** to `frontend`.
- All Browser tools work immediately for `$0`.
- Optional: host `backend/` on a Docker/VPS host and set `NEXT_PUBLIC_PYTHON_ENGINE_URL` in Vercel.

---

## Security & Privacy
- Browser tools **never upload files** to any server.
- Python backend binds strictly to `127.0.0.1` with localhost-only CORS and cleans temp dirs immediately after each request.
- All Markdown/HTML previews are sanitized with `DOMPurify`.

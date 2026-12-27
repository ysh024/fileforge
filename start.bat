@echo off
title FileForge — Hybrid Studio
cd /d "%~dp0"

echo ======================================================
echo    FileForge — Hybrid File, Scan ^& Automation Suite
echo ======================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [!] Node.js is required for the frontend. Install LTS from https://nodejs.org
  pause
  exit /b 1
)

if not exist "frontend\node_modules" (
  echo [1/3] Installing frontend dependencies (first run only)...
  pushd frontend
  call npm install
  popd
)

where python >nul 2>nul
if not errorlevel 1 (
  if exist "backend\.venv\Scripts\python.exe" (
    echo [2/3] Starting Python FastAPI engine on http://127.0.0.1:8000 ...
    start "FileForge Python Engine" cmd /k "cd /d "%~dp0backend" && .venv\Scripts\uvicorn.exe main:app --host 127.0.0.1 --port 8000"
  ) else (
    echo [2/3] Python .venv not set up yet — running in Browser-Only Mode.
    echo       To enable Scan/OCR/Native PDF: run python -m venv backend\.venv and pip install -r backend\requirements.txt
  )
) else (
  echo [2/3] Python not found — running in Browser-Only Mode.
)

echo [3/3] Starting Next.js UI on http://localhost:3000 ...
start "" cmd /c "timeout /t 4 >nul & start http://localhost:3000"
pushd frontend
npm run dev
popd
pause

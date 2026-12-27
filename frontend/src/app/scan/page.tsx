"use client";

import React, { useEffect, useState } from "react";
import { ScanLine, Cpu, CheckCircle2, AlertCircle, Upload, Download, FileText, Copy, Check } from "lucide-react";
import { checkPythonEngine, engineApiUrl, EngineHealth, triggerDownload } from "@/lib/engine";

export default function ScanPage() {
  const [health, setHealth] = useState<EngineHealth>({ online: false });
  const [file, setFile] = useState<File | null>(null);
  const [origUrl, setOrigUrl] = useState<string>("");
  const [scanUrl, setScanUrl] = useState<string>("");
  const [mode, setMode] = useState<"bw" | "gray" | "color">("bw");
  const [autoCrop, setAutoCrop] = useState(true);
  const [lang, setLang] = useState<"eng" | "hin" | "eng+hin">("eng");
  const [ocrText, setOcrText] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    checkPythonEngine().then(setHealth);
  }, []);

  const caps = health.capabilities || {};

  const pickFile = (f: File | null) => {
    setFile(f);
    setScanUrl("");
    setOcrText("");
    setMsg(null);
    if (origUrl) URL.revokeObjectURL(origUrl);
    setOrigUrl(f ? URL.createObjectURL(f) : "");
  };

  const runScan = async (outputFormat: "png" | "pdf") => {
    if (!file) return setMsg({ kind: "err", text: "Choose an image photo first." });
    setBusy(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("mode", mode);
      fd.append("auto_crop", String(autoCrop));
      fd.append("output_format", outputFormat);
      const res = await fetch(engineApiUrl("/api/scan/enhance"), { method: "POST", body: fd });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || `Scan failed (HTTP ${res.status})`);
      }
      const blob = await res.blob();
      const stem = file.name.replace(/\.[^.]+$/, "");
      if (outputFormat === "pdf") {
        triggerDownload(blob, `scanned_${stem}.pdf`);
        setMsg({ kind: "ok", text: `Saved scanned PDF: scanned_${stem}.pdf` });
      } else {
        if (scanUrl) URL.revokeObjectURL(scanUrl);
        const url = URL.createObjectURL(blob);
        setScanUrl(url);
        triggerDownload(blob, `scanned_${stem}.png`);
        setMsg({ kind: "ok", text: `Enhanced & downloaded scanned_${stem}.png` });
      }
    } catch (err) {
      setMsg({ kind: "err", text: err instanceof Error ? err.message : "Scan failed." });
    } finally {
      setBusy(false);
    }
  };

  const runOcr = async () => {
    if (!file) return setMsg({ kind: "err", text: "Choose a document image first." });
    setBusy(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("lang", lang);
      const res = await fetch(engineApiUrl("/api/ocr/extract"), { method: "POST", body: fd });
      const data = (await res.json()) as { text?: string; detail?: string };
      if (!res.ok) throw new Error(data.detail || `OCR failed (HTTP ${res.status})`);
      setOcrText(data.text || "");
      setMsg({ kind: "ok", text: `Extracted ${(data.text || "").length} characters via Tesseract (${lang}).` });
    } catch (err) {
      setMsg({ kind: "err", text: err instanceof Error ? err.message : "OCR failed." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
          <ScanLine className="w-6 h-6" style={{ color: "#818cf8" }} /> Document Scanner & OCR
        </h1>
        <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
          Python FastAPI engine ({health.baseUrl || "same-origin /api or local :8000"}) — OpenCV edge crop, perspective warp, shadow removal, B&W scan filter, and English/Hindi OCR.
        </p>
      </div>

      {/* Engine Status */}
      <div
        className="rounded-2xl border p-4 space-y-3"
        style={{ background: "var(--surface)", borderColor: "var(--border)" }}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Cpu className="w-4 h-4" /> Python Engine Status
          </div>
          <span
            className="text-xs font-semibold px-2.5 py-1 rounded-full border"
            style={{
              background: health.online ? "rgba(16,185,129,0.1)" : "rgba(245,158,11,0.1)",
              borderColor: health.online ? "rgba(16,185,129,0.35)" : "rgba(245,158,11,0.35)",
              color: health.online ? "#34d399" : "#fbbf24",
            }}
          >
            {health.online ? `Connected (v${health.version})` : "Offline — Browser-Only Mode"}
          </span>
        </div>

        {!health.online ? (
          <pre
            className="p-3 rounded-xl font-mono text-[11px] overflow-x-auto"
            style={{ background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)" }}
          >{`cd d:\\code\\projects\\fileforge\\backend
python -m venv .venv
.venv\\Scripts\\activate
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000 --reload`}</pre>
        ) : (
          <div className="grid sm:grid-cols-3 gap-2 text-xs">
            {[
              ["opencv", "OpenCV Scanner"],
              ["pillow", "Pillow Imaging"],
              ["pytesseract", "Tesseract OCR"],
              ["pymupdf", "PyMuPDF"],
              ["pikepdf", "pikepdf Passwords"],
              ["python_docx", "python-docx"],
            ].map(([key, label]) => {
              const ok = Boolean(caps[key]);
              return (
                <div
                  key={key}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg border"
                  style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                >
                  {ok ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> : <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                  <span style={{ color: ok ? "var(--text)" : "var(--muted)" }}>{label}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Scanner Controls */}
      <div className="rounded-2xl border p-5 space-y-4" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        <label
          className="flex flex-col items-center justify-center p-7 rounded-xl border-2 border-dashed cursor-pointer text-center"
          style={{ borderColor: "var(--border)", background: "var(--bg)" }}
        >
          <Upload className="w-7 h-7 mb-2" style={{ color: "var(--accent)" }} />
          <span className="text-sm font-semibold">{file ? file.name : "Upload a document photo (JPG / PNG / WEBP)"}</span>
          <span className="text-xs mt-1" style={{ color: "var(--muted)" }}>Auto-cropped and enhanced locally via Python OpenCV</span>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => pickFile(e.target.files?.[0] || null)} />
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as "bw" | "gray" | "color")}
            className="px-3 py-2 rounded-xl border text-xs font-semibold outline-none"
            style={{ background: "var(--bg)", borderColor: "var(--border)", color: "var(--text)" }}
          >
            <option value="bw">Magic B&amp;W Scan (Crisp Text)</option>
            <option value="gray">Clean Grayscale (Shadow Removal)</option>
            <option value="color">Enhanced Color</option>
          </select>

          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input type="checkbox" checked={autoCrop} onChange={(e) => setAutoCrop(e.target.checked)} />
            Auto-crop document edges
          </label>

          <div className="flex gap-2 ml-auto flex-wrap">
            <button
              type="button"
              disabled={busy || !health.online || !file}
              onClick={() => runScan("png")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer disabled:opacity-40"
              style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
            >
              <Download className="w-3.5 h-3.5" /> Scan → PNG
            </button>
            <button
              type="button"
              disabled={busy || !health.online || !file}
              onClick={() => runScan("pdf")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white cursor-pointer disabled:opacity-40"
              style={{ background: "linear-gradient(135deg, #6366f1, #06b6d4)" }}
            >
              <Download className="w-3.5 h-3.5" /> Scan → PDF
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t" style={{ borderColor: "var(--border)" }}>
          <FileText className="w-4 h-4" style={{ color: "var(--muted)" }} />
          <span className="text-xs font-semibold">OCR Language:</span>
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as "eng" | "hin" | "eng+hin")}
            className="px-2.5 py-1.5 rounded-lg border text-xs outline-none"
            style={{ background: "var(--bg)", borderColor: "var(--border)", color: "var(--text)" }}
          >
            <option value="eng">English (eng)</option>
            <option value="hin">Hindi (hin)</option>
            <option value="eng+hin">English + Hindi</option>
          </select>
          <button
            type="button"
            disabled={busy || !health.online || !file}
            onClick={runOcr}
            className="px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer disabled:opacity-40"
            style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
          >
            Extract Text (OCR)
          </button>
        </div>

        {msg && (
          <div
            className="px-3.5 py-2.5 rounded-xl text-xs font-medium border"
            style={{
              background: msg.kind === "ok" ? "rgba(16,185,129,0.08)" : "rgba(239,68,68,0.08)",
              borderColor: msg.kind === "ok" ? "rgba(16,185,129,0.35)" : "rgba(239,68,68,0.35)",
              color: msg.kind === "ok" ? "#34d399" : "#f87171",
            }}
          >
            {msg.text}
          </div>
        )}

        {(origUrl || scanUrl) && (
          <div className="grid sm:grid-cols-2 gap-3 pt-2">
            {origUrl && (
              <div>
                <div className="text-[11px] font-semibold mb-1" style={{ color: "var(--muted)" }}>Original</div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={origUrl} alt="Original" className="w-full max-h-72 object-contain rounded-xl border bg-black" style={{ borderColor: "var(--border)" }} />
              </div>
            )}
            {scanUrl && (
              <div>
                <div className="text-[11px] font-semibold mb-1" style={{ color: "#34d399" }}>Scanned Result</div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={scanUrl} alt="Scanned" className="w-full max-h-72 object-contain rounded-xl border bg-white" style={{ borderColor: "var(--border)" }} />
              </div>
            )}
          </div>
        )}

        {ocrText && (
          <div className="space-y-1.5 pt-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold" style={{ color: "var(--muted)" }}>Extracted OCR Text</span>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(ocrText);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg border cursor-pointer"
                style={{ borderColor: "var(--border)" }}
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <textarea
              value={ocrText}
              readOnly
              className="w-full min-h-[180px] p-3 rounded-xl border font-mono text-xs outline-none"
              style={{ background: "var(--bg)", borderColor: "var(--border)", color: "var(--text)" }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

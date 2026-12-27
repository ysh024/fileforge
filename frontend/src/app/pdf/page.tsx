"use client";

import React, { useState } from "react";
import { FileText, Upload, Merge, Scissors, RotateCw, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { getPdfInfo, mergePdfs, extractPdfPages, splitPdfToZip, rotatePdf, PdfMetaInfo } from "@/lib/pdfBrowser";
import { checkPythonEngine, EngineHealth, PYTHON_ENGINE_URL, triggerDownload } from "@/lib/engine";
import { formatBytes } from "@/lib/detectFile";

export default function PdfPage() {
  const [files, setFiles] = useState<{ file: File; info: PdfMetaInfo }[]>([]);
  const [range, setRange] = useState("1-2");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [extractedText, setExtractedText] = useState("");
  const [engine, setEngine] = useState<EngineHealth>({ online: false });

  React.useEffect(() => {
    checkPythonEngine().then(setEngine);
  }, []);

  const addFiles = async (list: FileList | null) => {
    if (!list) return;
    setMsg(null);
    const added: { file: File; info: PdfMetaInfo }[] = [];
    for (const f of Array.from(list)) {
      if (!f.name.toLowerCase().endsWith(".pdf")) continue;
      try {
        const info = await getPdfInfo(f);
        added.push({ file: f, info });
      } catch {
        setMsg({ kind: "err", text: `Could not read ${f.name}.` });
      }
    }
    setFiles((prev) => [...prev, ...added]);
  };

  const move = (idx: number, dir: -1 | 1) => {
    const next = [...files];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setFiles(next);
  };

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
    } catch (err) {
      setMsg({ kind: "err", text: err instanceof Error ? err.message : "PDF operation failed." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">PDF Toolkit</h1>
        <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
          Merge, extract page ranges, split all pages to ZIP, or rotate PDFs — 100% in your browser via pdf-lib.
        </p>
      </div>

      <label
        className="flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-dashed cursor-pointer text-center"
        style={{ background: "var(--surface)", borderColor: "var(--border)" }}
      >
        <Upload className="w-8 h-8 mb-2" style={{ color: "var(--accent)" }} />
        <span className="font-semibold text-sm">Click to add one or more PDF files</span>
        <span className="text-xs mt-1" style={{ color: "var(--muted)" }}>Never uploaded to any server</span>
        <input type="file" accept=".pdf" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} />
      </label>

      {files.length > 0 && (
        <div className="rounded-2xl border p-4 space-y-2" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <div className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: "var(--muted)" }}>
            Loaded PDFs ({files.length})
          </div>
          {files.map(({ info }, i) => (
            <div
              key={`${info.name}-${i}`}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border"
              style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="w-4 h-4 shrink-0" style={{ color: "#818cf8" }} />
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{info.name}</div>
                  <div className="text-[11px]" style={{ color: "var(--muted)" }}>
                    {info.pageCount} page(s) • {formatBytes(info.size)}
                  </div>
                </div>
              </div>
              <div className="flex gap-1">
                <button type="button" onClick={() => move(i, -1)} className="p-1.5 rounded-lg border cursor-pointer" style={{ borderColor: "var(--border)" }}><ArrowUp className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => move(i, 1)} className="p-1.5 rounded-lg border cursor-pointer" style={{ borderColor: "var(--border)" }}><ArrowDown className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => setFiles(files.filter((_, idx) => idx !== i))} className="p-1.5 rounded-lg border cursor-pointer text-red-400" style={{ borderColor: "var(--border)" }}><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border p-5 space-y-3" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <h2 className="font-bold text-sm flex items-center gap-2"><Merge className="w-4 h-4" /> Merge All Loaded PDFs</h2>
          <p className="text-xs" style={{ color: "var(--muted)" }}>Combines loaded PDFs in the exact order shown above.</p>
          <button
            type="button"
            disabled={busy || files.length < 2}
            onClick={() => runAction(async () => {
              const blob = await mergePdfs(files.map((f) => f.file));
              triggerDownload(blob, "merged.pdf");
              setMsg({ kind: "ok", text: `Merged ${files.length} PDFs → merged.pdf.` });
            })}
            className="w-full py-2 rounded-xl text-xs font-bold text-white cursor-pointer disabled:opacity-40"
            style={{ background: "linear-gradient(135deg, #6366f1, #06b6d4)" }}
          >
            Merge & Download PDF
          </button>
        </div>

        <div className="rounded-2xl border p-5 space-y-3" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <h2 className="font-bold text-sm flex items-center gap-2"><RotateCw className="w-4 h-4" /> Rotate First PDF</h2>
          <div className="flex gap-2">
            {([90, 180, 270] as const).map((deg) => (
              <button
                key={deg}
                type="button"
                disabled={busy || files.length === 0}
                onClick={() => runAction(async () => {
                  const blob = await rotatePdf(files[0].file, deg);
                  triggerDownload(blob, `rotated_${deg}_${files[0].file.name}`);
                  setMsg({ kind: "ok", text: `Rotated ${files[0].file.name} by ${deg}°.` });
                })}
                className="flex-1 py-2 rounded-xl text-xs font-bold border cursor-pointer disabled:opacity-40"
                style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
              >
                {deg}°
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border p-5 space-y-3 sm:col-span-2" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <h2 className="font-bold text-sm flex items-center gap-2"><Scissors className="w-4 h-4" /> Split / Extract Pages (First PDF)</h2>
          <div className="flex flex-wrap gap-2">
            <input
              value={range}
              onChange={(e) => setRange(e.target.value)}
              placeholder="e.g. 1-3, 5"
              className="flex-1 min-w-[160px] px-3 py-2 rounded-xl border text-xs outline-none"
              style={{ background: "var(--bg)", borderColor: "var(--border)", color: "var(--text)" }}
            />
            <button
              type="button"
              disabled={busy || files.length === 0}
              onClick={() => runAction(async () => {
                const blob = await extractPdfPages(files[0].file, range);
                triggerDownload(blob, `extracted_${files[0].file.name}`);
                setMsg({ kind: "ok", text: `Extracted pages (${range}) from ${files[0].file.name}.` });
              })}
              className="px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer disabled:opacity-40"
              style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
            >
              Extract Range
            </button>
            <button
              type="button"
              disabled={busy || files.length === 0}
              onClick={() => runAction(async () => {
                const blob = await splitPdfToZip(files[0].file);
                triggerDownload(blob, `${files[0].file.name.replace(/\.pdf$/i, "")}_pages.zip`);
                setMsg({ kind: "ok", text: `Split all ${files[0].info.pageCount} pages into ZIP.` });
              })}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer disabled:opacity-40"
              style={{ background: "linear-gradient(135deg, #6366f1, #06b6d4)" }}
            >
              Split All Pages → ZIP
            </button>
          </div>
        </div>
        <div className="rounded-2xl border p-5 space-y-3 sm:col-span-2" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <h2 className="font-bold text-sm">Python Heavy Tools (First PDF) — {engine.online ? "Connected" : "Requires Local Python Engine"}</h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy || files.length === 0 || !engine.online}
              onClick={() => runAction(async () => {
                const fd = new FormData();
                fd.append("file", files[0].file);
                const res = await fetch(`${PYTHON_ENGINE_URL}/api/pdf/compress`, { method: "POST", body: fd });
                if (!res.ok) throw new Error(await res.text());
                const blob = await res.blob();
                triggerDownload(blob, `compressed_${files[0].file.name}`);
                setMsg({ kind: "ok", text: `Compressed ${files[0].file.name}: ${formatBytes(files[0].info.size)} → ${formatBytes(blob.size)}.` });
              })}
              className="px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer disabled:opacity-40"
              style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
            >
              Compress PDF (pikepdf)
            </button>
            <button
              type="button"
              disabled={busy || files.length === 0 || !engine.online}
              onClick={() => runAction(async () => {
                const fd = new FormData();
                fd.append("file", files[0].file);
                const res = await fetch(`${PYTHON_ENGINE_URL}/api/pdf/extract-text`, { method: "POST", body: fd });
                const data = (await res.json()) as { text?: string; pageCount?: number; detail?: string };
                if (!res.ok) throw new Error(data.detail || "Extraction failed");
                setExtractedText(data.text || "");
                setMsg({ kind: "ok", text: `Extracted text from ${data.pageCount} page(s) via PyMuPDF.` });
              })}
              className="px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer disabled:opacity-40"
              style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
            >
              Extract Text (PyMuPDF)
            </button>
          </div>
          {extractedText && (
            <textarea
              value={extractedText}
              readOnly
              className="w-full min-h-[180px] p-3 rounded-xl border font-mono text-xs outline-none"
              style={{ background: "var(--bg)", borderColor: "var(--border)", color: "var(--text)" }}
            />
          )}
        </div>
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
    </div>
  );
}

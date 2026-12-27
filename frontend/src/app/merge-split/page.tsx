"use client";

import React, { useState } from "react";
import JSZip from "jszip";
import { Combine, Scissors, Upload, Trash2, Download } from "lucide-react";
import { triggerDownload } from "@/lib/engine";
import { formatBytes } from "@/lib/detectFile";

export default function MergeSplitPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [separator, setSeparator] = useState("\\n\\n---\\n\\n");
  const [linesPerChunk, setLinesPerChunk] = useState(500);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    setFiles((prev) => [...prev, ...Array.from(list)]);
    setMsg(null);
  };

  const handleMerge = async () => {
    if (files.length < 2) return setMsg({ kind: "err", text: "Add at least 2 text/code/CSV/JSON files to merge." });
    setBusy(true);
    setMsg(null);
    try {
      const ext = files[0].name.split(".").pop()?.toLowerCase() || "txt";
      if (ext === "json") {
        const parsed = await Promise.all(files.map(async (f) => JSON.parse(await f.text()) as unknown));
        const combined = parsed.every((p) => Array.isArray(p))
          ? parsed.flat()
          : Object.fromEntries(files.map((f, i) => [f.name, parsed[i]]));
        triggerDownload(new Blob([JSON.stringify(combined, null, 2)], { type: "application/json" }), "merged.json");
        setMsg({ kind: "ok", text: `Merged ${files.length} JSON files → merged.json.` });
      } else if (ext === "csv") {
        const texts = await Promise.all(files.map((f) => f.text()));
        const outLines: string[] = [];
        texts.forEach((t, idx) => {
          const lines = t.split(/\r?\n/).filter((l) => l.length > 0);
          if (idx === 0) outLines.push(...lines);
          else outLines.push(...lines.slice(1)); // skip duplicate CSV header
        });
        triggerDownload(new Blob([outLines.join("\n")], { type: "text/csv;charset=utf-8" }), "merged.csv");
        setMsg({ kind: "ok", text: `Merged ${files.length} CSV files (headers deduplicated) → merged.csv.` });
      } else {
        const sep = separator.replace(/\\n/g, "\n").replace(/\\t/g, "\t");
        const contents = await Promise.all(files.map((f) => f.text()));
        triggerDownload(new Blob([contents.join(sep)], { type: "text/plain;charset=utf-8" }), `merged.${ext}`);
        setMsg({ kind: "ok", text: `Merged ${files.length} files → merged.${ext}.` });
      }
    } catch (err) {
      setMsg({ kind: "err", text: err instanceof Error ? err.message : "Merge failed." });
    } finally {
      setBusy(false);
    }
  };

  const handleSplit = async () => {
    if (files.length === 0) return setMsg({ kind: "err", text: "Add a file to split first." });
    setBusy(true);
    setMsg(null);
    try {
      const target = files[0];
      const text = await target.text();
      const lines = text.split(/\r?\n/);
      const chunkSize = Math.max(1, Number(linesPerChunk) || 500);
      const isCsv = target.name.toLowerCase().endsWith(".csv");
      const header = isCsv && lines.length > 0 ? lines[0] : null;
      const bodyLines = isCsv ? lines.slice(1) : lines;

      const dotIdx = target.name.lastIndexOf(".");
      const stem = dotIdx > 0 ? target.name.slice(0, dotIdx) : target.name;
      const ext = dotIdx > 0 ? target.name.slice(dotIdx) : ".txt";

      const zip = new JSZip();
      let parts = 0;
      for (let i = 0; i < bodyLines.length; i += chunkSize) {
        parts++;
        const slice = bodyLines.slice(i, i + chunkSize);
        const content = header ? [header, ...slice].join("\n") : slice.join("\n");
        zip.file(`${stem}_part_${parts}${ext}`, content);
      }
      const blob = await zip.generateAsync({ type: "blob" });
      triggerDownload(blob, `${stem}_split_${parts}_parts.zip`);
      setMsg({ kind: "ok", text: `Split ${target.name} (${lines.length} lines) into ${parts} files → ZIP.` });
    } catch (err) {
      setMsg({ kind: "err", text: err instanceof Error ? err.message : "Split failed." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Text & Data Merge / Split</h1>
        <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
          Merge multiple .txt, .md, .csv (smart header dedupe), .json, or code files — or split large files by line count into a ZIP. 100% in browser.
        </p>
      </div>

      <label
        className="flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-dashed cursor-pointer text-center"
        style={{ background: "var(--surface)", borderColor: "var(--border)" }}
      >
        <Upload className="w-8 h-8 mb-2" style={{ color: "var(--accent)" }} />
        <span className="font-semibold text-sm">Click to add text, Markdown, CSV, JSON, XML, or code files</span>
        <span className="text-xs mt-1" style={{ color: "var(--muted)" }}>Never leaves your browser</span>
        <input type="file" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} />
      </label>

      {files.length > 0 && (
        <div className="rounded-2xl border p-4 space-y-2" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <div className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: "var(--muted)" }}>
            Loaded Files ({files.length})
          </div>
          {files.map((f, i) => (
            <div
              key={`${f.name}-${i}`}
              className="flex items-center justify-between px-3 py-2 rounded-xl border text-xs"
              style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
            >
              <span className="font-semibold truncate">{f.name} <span className="font-normal" style={{ color: "var(--muted)" }}>({formatBytes(f.size)})</span></span>
              <button
                type="button"
                onClick={() => setFiles(files.filter((_, idx) => idx !== i))}
                className="p-1 text-red-400 cursor-pointer"
                aria-label="Remove file"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border p-5 space-y-3" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <h2 className="font-bold text-sm flex items-center gap-2"><Combine className="w-4 h-4" /> Merge All Files</h2>
          <label className="block text-[11px] font-semibold" style={{ color: "var(--muted)" }}>
            Separator for TXT/MD/Code (use \n for newline)
          </label>
          <input
            value={separator}
            onChange={(e) => setSeparator(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border text-xs font-mono outline-none"
            style={{ background: "var(--bg)", borderColor: "var(--border)", color: "var(--text)" }}
          />
          <button
            type="button"
            disabled={busy || files.length < 2}
            onClick={handleMerge}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold text-white cursor-pointer disabled:opacity-40"
            style={{ background: "linear-gradient(135deg, #6366f1, #06b6d4)" }}
          >
            <Download className="w-3.5 h-3.5" /> Merge & Download
          </button>
        </div>

        <div className="rounded-2xl border p-5 space-y-3" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <h2 className="font-bold text-sm flex items-center gap-2"><Scissors className="w-4 h-4" /> Split First File → ZIP</h2>
          <label className="block text-[11px] font-semibold" style={{ color: "var(--muted)" }}>
            Lines per chunk (keeps CSV header in each part)
          </label>
          <input
            type="number"
            min={1}
            value={linesPerChunk}
            onChange={(e) => setLinesPerChunk(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-xl border text-xs outline-none"
            style={{ background: "var(--bg)", borderColor: "var(--border)", color: "var(--text)" }}
          />
          <button
            type="button"
            disabled={busy || files.length === 0}
            onClick={handleSplit}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold border cursor-pointer disabled:opacity-40"
            style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
          >
            <Download className="w-3.5 h-3.5" /> Split to ZIP
          </button>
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

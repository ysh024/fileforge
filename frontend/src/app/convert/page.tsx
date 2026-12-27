"use client";

import React, { useEffect, useState } from "react";
import mammoth from "mammoth";
import { ArrowLeftRight, Download, Upload, Copy, Check, FileText } from "lucide-react";
import { convertContent, ConvertFormat } from "@/lib/converters";
import { checkPythonEngine, EngineHealth, PYTHON_ENGINE_URL, triggerDownload } from "@/lib/engine";

const FORMATS: ConvertFormat[] = ["json", "xml", "yaml", "csv", "md", "html", "txt"];

export default function ConvertPage() {
  const [fromFmt, setFromFmt] = useState<ConvertFormat>("json");
  const [toFmt, setToFmt] = useState<ConvertFormat>("yaml");
  const [input, setInput] = useState('[\n  { "name": "Alice", "role": "Engineer" },\n  { "name": "Bob", "role": "Designer" }\n]');
  const [output, setOutput] = useState("");
  const [baseName, setBaseName] = useState("converted");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [copied, setCopied] = useState(false);
  const [engine, setEngine] = useState<EngineHealth>({ online: false });

  useEffect(() => {
    checkPythonEngine().then(setEngine);
  }, []);

  const handleUpload = async (file: File) => {
    setError("");
    setInfo("");
    const parts = file.name.split(".");
    const ext = parts.length > 1 ? parts.pop()!.toLowerCase() : "";
    setBaseName(parts.join(".") || "converted");

    // Client-side DOCX -> HTML / MD / TXT via mammoth!
    if (ext === "docx") {
      try {
        const buf = await file.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer: buf });
        setInput(result.value);
        setFromFmt("html");
        setToFmt("md");
        setOutput(convertContent(result.value, "html", "md"));
        setInfo(`Extracted ${file.name} in browser via mammoth → converted to Markdown.`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to parse DOCX file.");
      }
      return;
    }

    const text = await file.text();
    setInput(text);
    if (ext === "markdown") setFromFmt("md");
    else if (ext === "htm") setFromFmt("html");
    else if (ext === "yml") setFromFmt("yaml");
    else if ((FORMATS as string[]).includes(ext)) setFromFmt(ext as ConvertFormat);
  };

  const runConvert = () => {
    setError("");
    setInfo("");
    try {
      setOutput(convertContent(input, fromFmt, toFmt));
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Conversion failed.");
    }
  };

  const exportToDocx = async () => {
    setError("");
    setInfo("");
    if (!engine.online) {
      setError("Exporting to .docx requires the local Python engine (python-docx).");
      return;
    }
    try {
      const fd = new FormData();
      fd.append("text", output || input);
      fd.append("title", baseName);
      const res = await fetch(`${PYTHON_ENGINE_URL}/api/docx/from-text`, { method: "POST", body: fd });
      if (!res.ok) throw new Error(await res.text());
      const blob = await res.blob();
      triggerDownload(blob, `${baseName}.docx`);
      setInfo(`Exported ${baseName}.docx via Python python-docx.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "DOCX export failed.");
    }
  };

  const copyOutput = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Format Converter</h1>
          <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
            Browser-side DOCX → HTML/MD/TXT, MD ↔ HTML ↔ TXT, and JSON ↔ XML ↔ YAML ↔ CSV — plus Python-powered MD/TXT → DOCX.
          </p>
        </div>
        <label
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer"
          style={{ background: "var(--surface)", borderColor: "var(--border)" }}
        >
          <Upload className="w-3.5 h-3.5" /> Load File (incl. .docx)
          <input
            type="file"
            className="hidden"
            accept=".docx,.md,.markdown,.html,.htm,.json,.xml,.yaml,.yml,.csv,.txt"
            onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
          />
        </label>
      </div>

      <div
        className="flex flex-wrap items-end gap-3 p-4 rounded-2xl border"
        style={{ background: "var(--surface)", borderColor: "var(--border)" }}
      >
        <div>
          <label className="block text-[11px] font-semibold mb-1" style={{ color: "var(--muted)" }}>From</label>
          <select
            value={fromFmt}
            onChange={(e) => setFromFmt(e.target.value as ConvertFormat)}
            className="px-3 py-2 rounded-xl border text-xs font-bold uppercase outline-none"
            style={{ background: "var(--bg)", borderColor: "var(--border)", color: "var(--text)" }}
          >
            {FORMATS.map((f) => <option key={f} value={f}>{f.toUpperCase()}</option>)}
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setFromFmt(toFmt);
            setToFmt(fromFmt);
            if (output) setInput(output);
            setOutput("");
          }}
          className="p-2 rounded-xl border cursor-pointer"
          style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
          title="Swap formats"
        >
          <ArrowLeftRight className="w-4 h-4" />
        </button>

        <div>
          <label className="block text-[11px] font-semibold mb-1" style={{ color: "var(--muted)" }}>To</label>
          <select
            value={toFmt}
            onChange={(e) => setToFmt(e.target.value as ConvertFormat)}
            className="px-3 py-2 rounded-xl border text-xs font-bold uppercase outline-none"
            style={{ background: "var(--bg)", borderColor: "var(--border)", color: "var(--text)" }}
          >
            {FORMATS.map((f) => <option key={f} value={f}>{f.toUpperCase()}</option>)}
          </select>
        </div>

        <button
          type="button"
          onClick={runConvert}
          className="px-5 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
          style={{ background: "linear-gradient(135deg, #6366f1, #06b6d4)" }}
        >
          Convert Now
        </button>

        <button
          type="button"
          onClick={exportToDocx}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer"
          style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
          title={engine.online ? "Export using Python python-docx" : "Requires local Python engine"}
        >
          <FileText className="w-3.5 h-3.5" /> Export .DOCX
        </button>

        {output && (
          <div className="flex gap-2 ml-auto">
            <button
              type="button"
              onClick={copyOutput}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer"
              style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
            <button
              type="button"
              onClick={() => triggerDownload(new Blob([output], { type: "text/plain;charset=utf-8" }), `${baseName}.${toFmt}`)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer"
              style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
            >
              <Download className="w-3.5 h-3.5" /> Download .{toFmt}
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="px-3.5 py-2.5 rounded-xl text-xs border" style={{ background: "rgba(239,68,68,0.08)", borderColor: "rgba(239,68,68,0.35)", color: "#f87171" }}>
          {error}
        </div>
      )}
      {info && (
        <div className="px-3.5 py-2.5 rounded-xl text-xs border" style={{ background: "rgba(16,185,129,0.08)", borderColor: "rgba(16,185,129,0.35)", color: "#34d399" }}>
          {info}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-4">
        <div>
          <div className="text-xs font-semibold mb-1.5" style={{ color: "var(--muted)" }}>Input ({fromFmt.toUpperCase()})</div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            spellCheck={false}
            className="w-full min-h-[380px] p-4 rounded-2xl border font-mono text-xs outline-none resize-y"
            style={{ background: "var(--surface)", borderColor: "var(--border)", color: "var(--text)" }}
          />
        </div>
        <div>
          <div className="text-xs font-semibold mb-1.5" style={{ color: "var(--muted)" }}>Output ({toFmt.toUpperCase()})</div>
          <textarea
            value={output}
            readOnly
            spellCheck={false}
            placeholder="Converted output will appear here..."
            className="w-full min-h-[380px] p-4 rounded-2xl border font-mono text-xs outline-none resize-y"
            style={{ background: "var(--surface)", borderColor: "var(--border)", color: "var(--text)" }}
          />
        </div>
      </div>
    </div>
  );
}

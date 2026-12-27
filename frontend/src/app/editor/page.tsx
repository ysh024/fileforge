"use client";

import React, { useMemo, useState } from "react";
import { marked } from "marked";
import DOMPurify from "dompurify";
import { Download, Copy, Check, Wand2, Minimize2, Upload } from "lucide-react";
import { formatCode } from "@/lib/converters";
import { triggerDownload } from "@/lib/engine";

const SAMPLES: Record<string, string> = {
  md: "# Hello FileForge\n\nWrite **Markdown** here with live sanitized preview.\n\n- Works 100% offline\n- Export to `.md` or `.html`\n\n```js\nconsole.log('Zero uploads');\n```",
  json: '{\n  "name": "FileForge",\n  "offline": true,\n  "tools": ["editor", "convert", "crypto", "pdf", "scan"]\n}',
  xml: '<?xml version="1.0" encoding="UTF-8"?>\n<app><name>FileForge</name><mode>offline</mode></app>',
  html: '<div style="font-family:sans-serif;padding:16px">\n  <h2>Live HTML Preview</h2>\n  <p>Sanitized safely with DOMPurify.</p>\n</div>',
  yaml: "name: FileForge\noffline: true\ntools:\n  - editor\n  - convert\n  - crypto\n",
};

export default function EditorPage() {
  const [mode, setMode] = useState<"md" | "json" | "xml" | "html" | "yaml" | "txt">("md");
  const [fileName, setFileName] = useState("untitled.md");
  const [content, setContent] = useState(SAMPLES.md);
  const [status, setStatus] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const previewHtml = useMemo(() => {
    if (typeof window === "undefined") return "";
    if (mode === "md") {
      const raw = marked.parse(content, { async: false }) as string;
      return DOMPurify.sanitize(raw);
    }
    if (mode === "html") {
      return DOMPurify.sanitize(content);
    }
    return "";
  }, [content, mode]);

  const handleUpload = async (file: File) => {
    const text = await file.text();
    setContent(text);
    setFileName(file.name);
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (["md", "markdown"].includes(ext)) setMode("md");
    else if (ext === "json") setMode("json");
    else if (ext === "xml" || ext === "svg") setMode("xml");
    else if (ext === "html" || ext === "htm") setMode("html");
    else if (ext === "yaml" || ext === "yml") setMode("yaml");
    else setMode("txt");
    setStatus({ kind: "ok", text: `Loaded ${file.name} (${text.length} chars)` });
  };

  const handleFormat = (minify: boolean) => {
    if (mode === "md" || mode === "txt") {
      setStatus({ kind: "ok", text: "Prettify/minify applies to JSON, XML, HTML, and YAML." });
      return;
    }
    try {
      const out = formatCode(content, mode, minify);
      setContent(out);
      setStatus({ kind: "ok", text: `${minify ? "Minified" : "Formatted"} valid ${mode.toUpperCase()}.` });
    } catch (err) {
      setStatus({ kind: "err", text: err instanceof Error ? err.message : "Invalid syntax" });
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleDownload = () => {
    triggerDownload(new Blob([content], { type: "text/plain;charset=utf-8" }), fileName);
  };

  const hasPreview = mode === "md" || mode === "html";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Editor & Formatter</h1>
          <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
            Edit, validate, prettify, minify & live-preview documents and code offline.
          </p>
        </div>

        <label
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer"
          style={{ background: "var(--surface)", borderColor: "var(--border)" }}
        >
          <Upload className="w-3.5 h-3.5" /> Open File
          <input
            type="file"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
          />
        </label>
      </div>

      {/* Toolbar */}
      <div
        className="flex flex-wrap items-center gap-2 p-3 rounded-2xl border"
        style={{ background: "var(--surface)", borderColor: "var(--border)" }}
      >
        {(["md", "json", "xml", "html", "yaml", "txt"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              if (!fileName.includes(".")) setFileName(`untitled.${m}`);
              else setFileName(fileName.replace(/\.[^.]+$/, `.${m}`));
              if (content === "" && SAMPLES[m]) setContent(SAMPLES[m]);
              setStatus(null);
            }}
            className="px-2.5 py-1 rounded-lg text-xs font-bold uppercase cursor-pointer border"
            style={{
              background: mode === m ? "rgba(99, 102, 241, 0.2)" : "var(--surface-2)",
              color: mode === m ? "#818cf8" : "var(--muted)",
              borderColor: mode === m ? "var(--accent)" : "var(--border)",
            }}
          >
            {m}
          </button>
        ))}

        <input
          value={fileName}
          onChange={(e) => setFileName(e.target.value)}
          className="px-2.5 py-1 rounded-lg text-xs border outline-none ml-auto max-w-[180px]"
          style={{ background: "var(--bg)", borderColor: "var(--border)", color: "var(--text)" }}
          aria-label="Filename"
        />

        <button
          type="button"
          onClick={() => handleFormat(false)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer"
          style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
        >
          <Wand2 className="w-3.5 h-3.5" /> Format
        </button>
        <button
          type="button"
          onClick={() => handleFormat(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer"
          style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
        >
          <Minimize2 className="w-3.5 h-3.5" /> Minify
        </button>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer"
          style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold text-white cursor-pointer"
          style={{ background: "linear-gradient(135deg, #6366f1, #06b6d4)" }}
        >
          <Download className="w-3.5 h-3.5" /> Save
        </button>
      </div>

      {status && (
        <div
          className="px-3.5 py-2 rounded-xl text-xs font-medium border"
          style={{
            background: status.kind === "ok" ? "rgba(16, 185, 129, 0.08)" : "rgba(239, 68, 68, 0.08)",
            borderColor: status.kind === "ok" ? "rgba(16, 185, 129, 0.35)" : "rgba(239, 68, 68, 0.35)",
            color: status.kind === "ok" ? "#34d399" : "#f87171",
          }}
        >
          {status.text}
        </div>
      )}

      {/* Split Editor / Preview */}
      <div className={`grid gap-4 ${hasPreview ? "lg:grid-cols-2" : "grid-cols-1"}`}>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          spellCheck={false}
          className="w-full min-h-[460px] p-4 rounded-2xl border font-mono text-xs leading-relaxed outline-none resize-y"
          style={{
            background: "var(--surface)",
            borderColor: "var(--border)",
            color: "var(--text)",
          }}
        />
        {hasPreview && (
          <div
            className="md-preview min-h-[460px] p-5 rounded-2xl border overflow-auto"
            style={{ background: "var(--surface)", borderColor: "var(--border)" }}
            dangerouslySetInnerHTML={{ __html: previewHtml }}
          />
        )}
      </div>
    </div>
  );
}

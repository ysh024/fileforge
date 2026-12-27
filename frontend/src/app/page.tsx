"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import {
  UploadCloud,
  FileCode2,
  ArrowLeftRight,
  ShieldCheck,
  FileText,
  ScanLine,
  ArrowRight,
  Lock,
} from "lucide-react";
import { detectFile, DetectedFileInfo } from "@/lib/detectFile";

const TOOLS = [
  {
    href: "/editor",
    title: "Editor & Formatter",
    desc: "Edit, prettify, minify & live-preview Markdown, HTML, XML, JSON, YAML, CSV, and code.",
    icon: FileCode2,
    badge: "Browser • Instant",
  },
  {
    href: "/convert",
    title: "Format Converter",
    desc: "Convert bidirectionally between MD ↔ HTML ↔ TXT and JSON ↔ XML ↔ YAML ↔ CSV.",
    icon: ArrowLeftRight,
    badge: "Browser • Instant",
  },
  {
    href: "/crypto",
    title: "Encrypt & Decrypt",
    desc: "Lock any file with real AES-256-GCM (.ffenc vault) and verify SHA-256 checksums.",
    icon: ShieldCheck,
    badge: "Web Crypto API",
  },
  {
    href: "/pdf",
    title: "PDF Toolkit",
    desc: "Merge multiple PDFs, extract page ranges, split all pages to ZIP, or rotate pages.",
    icon: FileText,
    badge: "Browser • pdf-lib",
  },
  {
    href: "/scan",
    title: "Scan & OCR",
    desc: "Document edge crop, shadow removal, B&W scan filter, and English/Hindi OCR.",
    icon: ScanLine,
    badge: "Python Engine",
  },
];

export default function HomePage() {
  const [drag, setDrag] = useState(false);
  const [detected, setDetected] = useState<DetectedFileInfo | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    setDetected(detectFile(file));
  };

  return (
    <div className="space-y-8">
      <div>
        <div
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-3 border"
          style={{
            background: "rgba(99, 102, 241, 0.1)",
            borderColor: "rgba(99, 102, 241, 0.3)",
            color: "#818cf8",
          }}
        >
          <Lock className="w-3 h-3" /> 100% Local-First • Zero Cloud Uploads
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
          All-in-One File Workspace
        </h1>
        <p className="mt-2 text-sm md:text-base max-w-2xl" style={{ color: "var(--muted)" }}>
          Convert, edit, encrypt, decrypt, merge, split, and scan documents or code files right in your browser — with an optional local Python engine for heavy OCR and PDF/DOCX tasks.
        </p>
      </div>

      {/* Universal Dropzone */}
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
        }}
        className="rounded-2xl border-2 border-dashed p-10 text-center cursor-pointer transition-all"
        style={{
          background: drag ? "rgba(99, 102, 241, 0.08)" : "var(--surface)",
          borderColor: drag ? "var(--accent)" : "var(--border)",
        }}
      >
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.[0]) handleFile(e.target.files[0]);
          }}
        />
        <UploadCloud className="w-10 h-10 mx-auto mb-3" style={{ color: "var(--accent)" }} />
        <p className="font-semibold text-base">Drop any file to detect the best tool</p>
        <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
          Supports .md, .docx, .pdf, .xml, .json, .yaml, .csv, .html, code files, images, and .ffenc vaults
        </p>
      </div>

      {detected && (
        <div
          className="rounded-2xl border p-5 space-y-4"
          style={{ background: "var(--surface)", borderColor: "var(--border)" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-bold text-base">{detected.name}</p>
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                Type: <span className="uppercase font-semibold">{detected.category}</span> • Size: {detected.sizeLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDetected(null)}
              className="text-xs px-2.5 py-1 rounded-lg border cursor-pointer"
              style={{ borderColor: "var(--border)", color: "var(--muted)" }}
            >
              Clear
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {detected.recommendedRoutes.map((route) => (
              <Link
                key={route.href + route.label}
                href={route.href}
                className="flex items-center justify-between p-3.5 rounded-xl border transition-colors hover:border-indigo-500"
                style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
              >
                <div>
                  <div className="text-sm font-semibold">{route.label}</div>
                  <div className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
                    {route.reason}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 shrink-0" style={{ color: "var(--accent)" }} />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Tool Grid */}
      <div>
        <h2 className="text-sm font-bold uppercase tracking-wider mb-3" style={{ color: "var(--muted)" }}>
          Tools
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {TOOLS.map(({ href, title, desc, icon: Icon, badge }) => (
            <Link
              key={href}
              href={href}
              className="rounded-2xl border p-5 flex flex-col justify-between transition-all hover:border-indigo-500/70 hover:-translate-y-0.5"
              style={{ background: "var(--surface)", borderColor: "var(--border)" }}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ background: "rgba(99, 102, 241, 0.14)", color: "#818cf8" }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span
                    className="text-[11px] font-semibold px-2 py-0.5 rounded-full border"
                    style={{ borderColor: "var(--border)", color: "var(--muted)" }}
                  >
                    {badge}
                  </span>
                </div>
                <h3 className="font-bold text-base">{title}</h3>
                <p className="text-xs mt-1.5 leading-relaxed" style={{ color: "var(--muted)" }}>
                  {desc}
                </p>
              </div>
              <div className="mt-4 flex items-center gap-1 text-xs font-semibold" style={{ color: "#818cf8" }}>
                Open tool <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

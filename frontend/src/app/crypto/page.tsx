"use client";

import React, { useEffect, useState } from "react";
import { Lock, Unlock, ShieldCheck, Upload, Hash, Copy, Check, FileKey2 } from "lucide-react";
import { encryptFileToFFEnc, decryptFFEncFile, sha256File, passwordStrength } from "@/lib/crypto";
import { checkPythonEngine, EngineHealth, PYTHON_ENGINE_URL, triggerDownload } from "@/lib/engine";
import { formatBytes } from "@/lib/detectFile";

type CryptoTab = "encrypt" | "decrypt" | "pdf-lock" | "pdf-unlock" | "hash";

export default function CryptoPage() {
  const [tab, setTab] = useState<CryptoTab>("encrypt");
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [hash, setHash] = useState("");
  const [copied, setCopied] = useState(false);
  const [engine, setEngine] = useState<EngineHealth>({ online: false });

  useEffect(() => {
    checkPythonEngine().then(setEngine);
  }, []);

  const strength = passwordStrength(password);

  const handleAction = async () => {
    if (!file) return setMsg({ kind: "err", text: "Please select a file first." });
    setBusy(true);
    setMsg(null);
    try {
      if (tab === "encrypt") {
        const { blob, outputName } = await encryptFileToFFEnc(file, password);
        triggerDownload(blob, outputName);
        setMsg({ kind: "ok", text: `Encrypted ${file.name} → ${outputName} (AES-256-GCM).` });
      } else if (tab === "decrypt") {
        const { blob, outputName } = await decryptFFEncFile(file, password);
        triggerDownload(blob, outputName);
        setMsg({ kind: "ok", text: `Decrypted successfully → ${outputName}.` });
      } else if (tab === "pdf-lock" || tab === "pdf-unlock") {
        if (!password) throw new Error("Enter a PDF password.");
        const fd = new FormData();
        fd.append("file", file);
        fd.append(tab === "pdf-lock" ? "user_password" : "password", password);
        const endpoint = tab === "pdf-lock" ? "/api/pdf/encrypt" : "/api/pdf/decrypt";
        const res = await fetch(`${PYTHON_ENGINE_URL}${endpoint}`, { method: "POST", body: fd });
        if (!res.ok) {
          const t = await res.text();
          throw new Error(t || `PDF operation failed (HTTP ${res.status})`);
        }
        const blob = await res.blob();
        const outName = `${tab === "pdf-lock" ? "locked" : "unlocked"}_${file.name}`;
        triggerDownload(blob, outName);
        setMsg({ kind: "ok", text: `${tab === "pdf-lock" ? "Locked" : "Unlocked"} PDF → ${outName}.` });
      } else {
        const digest = await sha256File(file);
        setHash(digest);
        setMsg({ kind: "ok", text: `Computed SHA-256 checksum for ${file.name}.` });
      }
    } catch (err) {
      setMsg({ kind: "err", text: err instanceof Error ? err.message : "Operation failed." });
    } finally {
      setBusy(false);
    }
  };

  const isPdfTab = tab === "pdf-lock" || tab === "pdf-unlock";

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <div
          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold mb-2 border"
          style={{ background: "rgba(16,185,129,0.08)", borderColor: "rgba(16,185,129,0.35)", color: "#34d399" }}
        >
          <ShieldCheck className="w-3 h-3" /> AES-256-GCM (.ffenc) + Native PDF AES-256 (pikepdf)
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight">Encrypt, Decrypt & Hash</h1>
        <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
          Lock any file locally in a .ffenc vault, or set/remove real PDF open-passwords using the local Python engine.
        </p>
      </div>

      {/* Mode Switch */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "encrypt", label: "Encrypt File", icon: Lock },
          { id: "decrypt", label: "Decrypt .ffenc", icon: Unlock },
          { id: "pdf-lock", label: "PDF Password Lock", icon: FileKey2 },
          { id: "pdf-unlock", label: "PDF Unlock", icon: Unlock },
          { id: "hash", label: "SHA-256 Hash", icon: Hash },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTab(id as CryptoTab);
              setMsg(null);
              setHash("");
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer"
            style={{
              background: tab === id ? "rgba(99, 102, 241, 0.2)" : "var(--surface)",
              borderColor: tab === id ? "var(--accent)" : "var(--border)",
              color: tab === id ? "#818cf8" : "var(--muted)",
            }}
          >
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>

      {isPdfTab && !engine.online && (
        <div
          className="px-3.5 py-2.5 rounded-xl text-xs border"
          style={{ background: "rgba(245,158,11,0.08)", borderColor: "rgba(245,158,11,0.35)", color: "#fbbf24" }}
        >
          Native PDF password {tab === "pdf-lock" ? "locking" : "unlocking"} requires the local Python engine (<code>pikepdf</code>). You can still use <strong>Encrypt File (.ffenc)</strong> in Browser-Only Mode!
        </div>
      )}

      <div className="rounded-2xl border p-6 space-y-4" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        <label
          className="flex flex-col items-center justify-center p-8 rounded-xl border-2 border-dashed cursor-pointer text-center"
          style={{ borderColor: "var(--border)", background: "var(--bg)" }}
        >
          <Upload className="w-7 h-7 mb-2" style={{ color: "var(--accent)" }} />
          <span className="text-sm font-semibold">
            {file ? file.name : tab === "decrypt" ? "Choose a .ffenc encrypted file" : isPdfTab ? "Choose a .pdf file" : "Choose any file to lock or hash"}
          </span>
          <span className="text-xs mt-1" style={{ color: "var(--muted)" }}>
            {file ? formatBytes(file.size) : isPdfTab ? "Processed locally via Python pikepdf" : "Processed purely in browser memory"}
          </span>
          <input
            type="file"
            className="hidden"
            accept={tab === "decrypt" ? ".ffenc" : isPdfTab ? ".pdf" : undefined}
            onChange={(e) => {
              setFile(e.target.files?.[0] || null);
              setMsg(null);
              setHash("");
            }}
          />
        </label>

        {tab !== "hash" && (
          <div className="space-y-2">
            <label className="block text-xs font-semibold" style={{ color: "var(--muted)" }}>
              {tab === "encrypt" || tab === "pdf-lock" ? "Create Password (cannot be recovered!)" : "Enter Password"}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter strong password..."
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
              style={{ background: "var(--bg)", borderColor: "var(--border)", color: "var(--text)" }}
            />
            {(tab === "encrypt" || tab === "pdf-lock") && password && (
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: "var(--surface-2)" }}>
                  <div className="h-full transition-all" style={{ width: `${strength.score}%`, background: strength.color }} />
                </div>
                <div className="text-[11px] font-semibold" style={{ color: strength.color }}>
                  Strength: {strength.label}
                </div>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          disabled={busy || (isPdfTab && !engine.online)}
          onClick={handleAction}
          className="w-full py-2.5 rounded-xl text-sm font-bold text-white cursor-pointer disabled:opacity-40"
          style={{ background: "linear-gradient(135deg, #6366f1, #06b6d4)" }}
        >
          {busy
            ? "Processing..."
            : tab === "encrypt"
            ? "Encrypt & Download .ffenc"
            : tab === "decrypt"
            ? "Decrypt & Restore Original File"
            : tab === "pdf-lock"
            ? "Lock PDF with AES-256 Password"
            : tab === "pdf-unlock"
            ? "Unlock & Download PDF"
            : "Generate SHA-256 Checksum"}
        </button>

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

        {hash && (
          <div
            className="flex items-center gap-2 p-3 rounded-xl border font-mono text-[11px] break-all"
            style={{ background: "var(--bg)", borderColor: "var(--border)" }}
          >
            <span className="flex-1">{hash}</span>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(hash);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="p-1.5 rounded-lg border cursor-pointer shrink-0"
              style={{ borderColor: "var(--border)" }}
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

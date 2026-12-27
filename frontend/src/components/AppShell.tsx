"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  FileCode2,
  ArrowLeftRight,
  ShieldCheck,
  FileText,
  ScanLine,
  Combine,
  Sun,
  Moon,
  Menu,
  X,
  Cpu,
} from "lucide-react";
import { checkPythonEngine, EngineHealth } from "@/lib/engine";

const NAV_ITEMS = [
  { href: "/", label: "Workspace", icon: LayoutGrid },
  { href: "/editor", label: "Editor & Format", icon: FileCode2 },
  { href: "/convert", label: "Convert Files", icon: ArrowLeftRight },
  { href: "/crypto", label: "Encrypt / Decrypt", icon: ShieldCheck },
  { href: "/pdf", label: "PDF Toolkit", icon: FileText },
  { href: "/merge-split", label: "Merge & Split", icon: Combine },
  { href: "/scan", label: "Scan & OCR", icon: ScanLine },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [light, setLight] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [engine, setEngine] = useState<EngineHealth>({ online: false });

  useEffect(() => {
    const saved = localStorage.getItem("fileforge_theme");
    if (saved === "light") {
      setLight(true);
      document.documentElement.classList.add("light");
    }
    checkPythonEngine().then(setEngine);
    const id = setInterval(() => checkPythonEngine().then(setEngine), 15000);
    return () => clearInterval(id);
  }, []);

  const toggleTheme = () => {
    const next = !light;
    setLight(next);
    document.documentElement.classList.toggle("light", next);
    localStorage.setItem("fileforge_theme", next ? "light" : "dark");
  };

  return (
    <div className="min-h-screen flex" style={{ background: "var(--bg)", color: "var(--text)" }}>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-30 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-40 h-screen w-64 shrink-0 flex flex-col justify-between p-4 border-r transition-transform duration-200 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
        style={{ background: "var(--surface)", borderColor: "var(--border)" }}
      >
        <div>
          <div className="flex items-center justify-between mb-6 px-1">
            <Link href="/" className="flex items-center gap-2.5">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-white shadow-lg"
                style={{ background: "linear-gradient(135deg, #6366f1, #06b6d4)" }}
              >
                F
              </div>
              <div>
                <div className="font-bold text-base leading-tight tracking-tight">FileForge</div>
                <div className="text-[11px]" style={{ color: "var(--muted)" }}>
                  Hybrid Offline Suite
                </div>
              </div>
            </Link>
            <button
              className="md:hidden p-1.5 rounded-lg"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors"
                  style={{
                    background: active ? "rgba(99, 102, 241, 0.16)" : "transparent",
                    color: active ? "#818cf8" : "var(--muted)",
                    border: active ? "1px solid rgba(99, 102, 241, 0.35)" : "1px solid transparent",
                  }}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2.5 pt-4 border-t" style={{ borderColor: "var(--border)" }}>
          <div
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs border"
            style={{
              background: engine.online ? "rgba(16, 185, 129, 0.08)" : "rgba(99, 102, 241, 0.08)",
              borderColor: engine.online ? "rgba(16, 185, 129, 0.35)" : "rgba(99, 102, 241, 0.25)",
              color: engine.online ? "#34d399" : "var(--muted)",
            }}
          >
            <Cpu className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate font-medium">
              {engine.online ? "Python Engine: Connected" : "Browser-Only Mode"}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors"
            style={{
              background: "var(--surface-2)",
              borderColor: "var(--border)",
              color: "var(--text)",
            }}
          >
            {light ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            <span>{light ? "Dark Mode" : "Light Mode"}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header
          className="md:hidden sticky top-0 z-20 flex items-center justify-between px-4 py-3 border-b"
          style={{ background: "var(--surface)", borderColor: "var(--border)" }}
        >
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="p-1.5 rounded-lg border"
            style={{ borderColor: "var(--border)" }}
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-bold text-sm">FileForge</span>
          <span
            className="w-2.5 h-2.5 rounded-full"
            title={engine.online ? "Python Engine Connected" : "Browser-Only Mode"}
            style={{ background: engine.online ? "#10b981" : "#6366f1" }}
          />
        </header>

        <main className="flex-1 p-5 md:p-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}

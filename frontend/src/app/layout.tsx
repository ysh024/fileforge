import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "FileForge — Hybrid Offline File, Scan & Crypto Suite",
  description:
    "Convert, edit, encrypt/decrypt, merge, split, and scan documents & code files locally with zero cloud uploads.",
  manifest: "/manifest.json",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}

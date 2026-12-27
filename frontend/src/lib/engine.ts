export interface EngineHealth {
  online: boolean;
  version?: string;
  baseUrl?: string;
  capabilities?: Record<string, boolean>;
}

/**
 * Resolves the backend base URL:
 * - Server runtime (Vercel service binding): uses injected `process.env.BACKEND_URL`
 * - Explicit client override: uses `NEXT_PUBLIC_PYTHON_ENGINE_URL`
 * - Deployed / `vercel dev` browser runtime: "" (same-origin `/api/*` rewrite to `backend` service)
 */
const EXPLICIT_URL = (process.env.NEXT_PUBLIC_PYTHON_ENGINE_URL || "").replace(/\/$/, "");
const LOCAL_FALLBACK_URL = "http://127.0.0.1:8000";

let activeBaseUrl = EXPLICIT_URL;

export function getServerBackendUrl(): string {
  return (process.env.BACKEND_URL || EXPLICIT_URL || LOCAL_FALLBACK_URL).replace(/\/$/, "");
}

export function getActiveEngineBaseUrl(): string {
  if (typeof window === "undefined") return getServerBackendUrl();
  return activeBaseUrl;
}

export function engineApiUrl(apiPath: string): string {
  const normalized = apiPath.startsWith("/") ? apiPath : `/${apiPath}`;
  if (typeof window === "undefined") {
    return new URL(normalized.slice(1), `${getServerBackendUrl()}/`).toString();
  }
  return `${activeBaseUrl}${normalized}`;
}

export async function checkPythonEngine(): Promise<EngineHealth> {
  const candidates: string[] = [];
  if (EXPLICIT_URL) {
    candidates.push(EXPLICIT_URL);
  } else {
    // 1. Prefer same-origin `/api/health` (Vercel production, preview, and `vercel dev`)
    candidates.push("");
    // 2. Fallback to standalone local uvicorn when running `start.bat` or plain `npm run dev`
    if (
      typeof window !== "undefined" &&
      ["localhost", "127.0.0.1"].includes(window.location.hostname)
    ) {
      candidates.push(LOCAL_FALLBACK_URL);
    }
  }

  for (const base of candidates) {
    try {
      const res = await fetch(`${base}/api/health`, {
        signal: AbortSignal.timeout(1500),
        cache: "no-store",
      });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        engine?: string;
        version?: string;
        capabilities?: Record<string, boolean>;
      };
      if (data.engine === "fileforge-python" || data.capabilities) {
        activeBaseUrl = base;
        return {
          online: true,
          version: data.version,
          baseUrl: base || "(same-origin /api)",
          capabilities: data.capabilities,
        };
      }
    } catch {
      // Try next candidate
    }
  }

  return { online: false };
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

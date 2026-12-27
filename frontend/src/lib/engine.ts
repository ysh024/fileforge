export const PYTHON_ENGINE_URL =
  process.env.NEXT_PUBLIC_PYTHON_ENGINE_URL || "http://127.0.0.1:8000";

export interface EngineHealth {
  online: boolean;
  version?: string;
  capabilities?: Record<string, boolean>;
}

export async function checkPythonEngine(): Promise<EngineHealth> {
  try {
    const res = await fetch(`${PYTHON_ENGINE_URL}/api/health`, {
      signal: AbortSignal.timeout(1500),
      cache: "no-store",
    });
    if (!res.ok) return { online: false };
    const data = (await res.json()) as { version?: string; capabilities?: Record<string, boolean> };
    return {
      online: true,
      version: data.version,
      capabilities: data.capabilities,
    };
  } catch {
    return { online: false };
  }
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

export type FileCategory =
  | "markdown"
  | "html"
  | "xml"
  | "json"
  | "yaml"
  | "csv"
  | "pdf"
  | "docx"
  | "code"
  | "text"
  | "image"
  | "encrypted"
  | "binary";

export interface DetectedFileInfo {
  name: string;
  extension: string;
  size: number;
  sizeLabel: string;
  category: FileCategory;
  recommendedRoutes: { label: string; href: string; reason: string }[];
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const CODE_EXTS = new Set([
  "js", "jsx", "ts", "tsx", "mjs", "cjs", "py", "css", "scss", "sql",
  "sh", "bat", "ps1", "java", "c", "cpp", "h", "cs", "go", "rs", "php", "rb", "toml", "ini", "env",
]);

export function detectFile(file: { name: string; size: number; type?: string }): DetectedFileInfo {
  const parts = file.name.toLowerCase().split(".");
  const ext = parts.length > 1 ? parts[parts.length - 1] : "";

  let category: FileCategory = "binary";
  if (ext === "ffenc") category = "encrypted";
  else if (ext === "md" || ext === "markdown") category = "markdown";
  else if (ext === "html" || ext === "htm") category = "html";
  else if (ext === "xml" || ext === "svg") category = "xml";
  else if (ext === "json" || ext === "jsonl") category = "json";
  else if (ext === "yaml" || ext === "yml") category = "yaml";
  else if (ext === "csv" || ext === "tsv") category = "csv";
  else if (ext === "pdf") category = "pdf";
  else if (ext === "docx" || ext === "doc") category = "docx";
  else if (ext === "txt" || ext === "log") category = "text";
  else if (["png", "jpg", "jpeg", "webp", "bmp"].includes(ext)) category = "image";
  else if (CODE_EXTS.has(ext)) category = "code";

  const routes: { label: string; href: string; reason: string }[] = [];

  if (category === "encrypted") {
    routes.push({ label: "Decrypt File", href: "/crypto", reason: "Open .ffenc encrypted vault with password" });
  } else {
    if (["markdown", "html", "xml", "json", "yaml", "csv", "code", "text"].includes(category)) {
      routes.push({ label: "Edit & Format", href: "/editor", reason: "Edit, prettify, validate & live preview" });
    }
    if (["markdown", "html", "json", "xml", "yaml", "csv", "text"].includes(category)) {
      routes.push({ label: "Convert Format", href: "/convert", reason: "Convert between MD, HTML, JSON, XML, YAML, CSV" });
    }
    if (category === "pdf") {
      routes.push({ label: "PDF Toolkit", href: "/pdf", reason: "Merge, split, rotate, or extract pages" });
    }
    if (category === "image") {
      routes.push({ label: "Scan & Enhance", href: "/scan", reason: "Document crop, B&W filter & OCR (Python engine)" });
    }
    routes.push({ label: "Encrypt (AES-256)", href: "/crypto", reason: "Lock with AES-256-GCM password container" });
  }

  return {
    name: file.name,
    extension: ext || "file",
    size: file.size,
    sizeLabel: formatBytes(file.size),
    category,
    recommendedRoutes: routes,
  };
}

import { PDFDocument, degrees } from "pdf-lib";
import JSZip from "jszip";

export interface PdfMetaInfo {
  name: string;
  pageCount: number;
  size: number;
}

export async function getPdfInfo(file: File): Promise<PdfMetaInfo> {
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return { name: file.name, pageCount: doc.getPageCount(), size: file.size };
}

export async function mergePdfs(files: File[]): Promise<Blob> {
  const merged = await PDFDocument.create();
  for (const file of files) {
    const bytes = await file.arrayBuffer();
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const copied = await merged.copyPages(doc, doc.getPageIndices());
    for (const page of copied) {
      merged.addPage(page);
    }
  }
  const out = await merged.save();
  return new Blob([out as BlobPart], { type: "application/pdf" });
}

export function parsePageRanges(rangeStr: string, totalPages: number): number[] {
  const indices = new Set<number>();
  const parts = rangeStr.split(",").map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    if (part.includes("-")) {
      const [aStr, bStr] = part.split("-").map((s) => s.trim());
      const a = Math.max(1, parseInt(aStr, 10));
      const b = Math.min(totalPages, parseInt(bStr, 10));
      if (!Number.isNaN(a) && !Number.isNaN(b) && a <= b) {
        for (let i = a; i <= b; i++) indices.add(i - 1);
      }
    } else {
      const n = parseInt(part, 10);
      if (!Number.isNaN(n) && n >= 1 && n <= totalPages) indices.add(n - 1);
    }
  }
  return Array.from(indices).sort((a, b) => a - b);
}

export async function extractPdfPages(file: File, rangeStr: string): Promise<Blob> {
  const bytes = await file.arrayBuffer();
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const idxs = parsePageRanges(rangeStr, src.getPageCount());
  if (idxs.length === 0) throw new Error("No valid pages matched that range.");
  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, idxs);
  copied.forEach((p) => out.addPage(p));
  return new Blob([await out.save() as BlobPart], { type: "application/pdf" });
}

export async function splitPdfToZip(file: File): Promise<Blob> {
  const bytes = await file.arrayBuffer();
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const zip = new JSZip();
  const base = file.name.replace(/\.pdf$/i, "");
  for (let i = 0; i < src.getPageCount(); i++) {
    const single = await PDFDocument.create();
    const [copied] = await single.copyPages(src, [i]);
    single.addPage(copied);
    const saved = await single.save();
    zip.file(`${base}_page_${i + 1}.pdf`, saved);
  }
  return zip.generateAsync({ type: "blob" });
}

export async function rotatePdf(file: File, angle: 90 | 180 | 270): Promise<Blob> {
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  doc.getPages().forEach((page) => {
    const cur = page.getRotation().angle;
    page.setRotation(degrees((cur + angle) % 360));
  });
  return new Blob([await doc.save() as BlobPart], { type: "application/pdf" });
}

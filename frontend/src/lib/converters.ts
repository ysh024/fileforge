import { XMLParser, XMLBuilder } from "fast-xml-parser";
import yaml from "js-yaml";
import Papa from "papaparse";
import { marked } from "marked";
import TurndownService from "turndown";

export type ConvertFormat = "json" | "xml" | "yaml" | "csv" | "md" | "html" | "txt";

const xmlParser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
const xmlBuilder = new XMLBuilder({ ignoreAttributes: false, attributeNamePrefix: "@_", format: true });

export function convertContent(input: string, from: ConvertFormat, to: ConvertFormat): string {
  if (from === to) return input;

  // Markup family: md / html / txt
  if (["md", "html", "txt"].includes(from) && ["md", "html", "txt"].includes(to)) {
    if (from === "md" && to === "html") {
      return marked.parse(input, { async: false }) as string;
    }
    if (from === "html" && to === "md") {
      const td = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced" });
      return td.turndown(input);
    }
    if (to === "txt") {
      if (from === "html") {
        return input.replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      }
      return input.replace(/[#*_`>~]+/g, "").replace(/\[(.*?)\]\(.*?\)/g, "$1").trim();
    }
    if (from === "txt" && to === "md") return input;
    if (from === "txt" && to === "html") {
      const escaped = input.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      return `<pre>${escaped}</pre>`;
    }
  }

  // Data family: json / xml / yaml / csv
  let data: unknown;
  if (from === "json") {
    data = JSON.parse(input);
  } else if (from === "yaml") {
    data = yaml.load(input);
  } else if (from === "xml") {
    data = xmlParser.parse(input);
  } else if (from === "csv") {
    const parsed = Papa.parse(input.trim(), { header: true, skipEmptyLines: true });
    if (parsed.errors.length > 0) {
      throw new Error(parsed.errors[0].message);
    }
    data = parsed.data;
  } else {
    throw new Error(`Direct conversion from ${from.toUpperCase()} to ${to.toUpperCase()} is not supported yet.`);
  }

  if (to === "json") return JSON.stringify(data, null, 2);
  if (to === "yaml") return yaml.dump(data, { noRefs: true, indent: 2 });
  if (to === "xml") {
    const wrapped = Array.isArray(data) ? { root: { item: data } } : (typeof data === "object" && data !== null ? data : { root: data });
    return `<?xml version="1.0" encoding="UTF-8"?>\n${xmlBuilder.build(wrapped)}`;
  }
  if (to === "csv") {
    const rows = Array.isArray(data) ? data : [data];
    return Papa.unparse(rows as Record<string, unknown>[]);
  }
  if (to === "txt") return JSON.stringify(data, null, 2);
  if (to === "html") {
    const escaped = JSON.stringify(data, null, 2).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return `<pre>${escaped}</pre>`;
  }
  if (to === "md") {
    return "```json\n" + JSON.stringify(data, null, 2) + "\n```";
  }

  throw new Error(`Unsupported target format: ${to}`);
}

export function formatCode(input: string, format: "json" | "xml" | "html" | "yaml", minify = false): string {
  if (format === "json") {
    const parsed = JSON.parse(input);
    return minify ? JSON.stringify(parsed) : JSON.stringify(parsed, null, 2);
  }
  if (format === "yaml") {
    const parsed = yaml.load(input);
    return yaml.dump(parsed, { indent: 2, noRefs: true });
  }
  if (format === "xml" || format === "html") {
    if (minify) {
      return input.replace(/>\s+</g, "><").replace(/\s+/g, " ").trim();
    }
    const tokens = input.replace(/>\s+</g, "><").split(/(?=<)|(?<=>)/g).filter(Boolean);
    let indent = 0;
    const lines: string[] = [];
    for (const tok of tokens) {
      if (/^<\//.test(tok)) indent = Math.max(0, indent - 1);
      lines.push("  ".repeat(indent) + tok.trim());
      if (/^<[^/!?][^>]*[^/]>$/.test(tok) && !/^<(br|hr|img|input|meta|link)\b/i.test(tok)) {
        indent++;
      }
    }
    return lines.join("\n");
  }
  return input;
}

// Pure layout engine shared by the live preview and PDF export (units: mm).
export const A4 = { width: 210, height: 297 };
export const PT_TO_MM = 0.3528;

export type LineKind = "body" | "heading" | "blank";
export interface LaidLine {
  text: string;
  x: number; // mm from left page edge
  row: number; // row index on page
  kind: LineKind;
}
export interface LayoutOptions {
  fontSize: number; // pt
  lineSpacing: number; // multiplier
  margin: number; // mm (all sides)
}
export type Measure = (text: string, kind: LineKind) => number; // width in mm

export const HEADING_SCALE = 1.3;

export function rowHeight(o: LayoutOptions) {
  return o.fontSize * PT_TO_MM * o.lineSpacing;
}

export function rowsPerPage(o: LayoutOptions) {
  const usable = A4.height - o.margin * 2 - 8; // reserve space for page number
  return Math.max(1, Math.floor(usable / rowHeight(o)));
}

function wrap(text: string, maxW: number, kind: LineKind, measure: Measure): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let cur = "";
  for (const word of words) {
    const test = cur ? cur + " " + word : word;
    if (measure(test, kind) <= maxW) {
      cur = test;
      continue;
    }
    if (cur) out.push(cur);
    // break very long words by characters
    if (measure(word, kind) > maxW) {
      let chunk = "";
      for (const ch of word) {
        if (measure(chunk + ch, kind) > maxW && chunk) {
          out.push(chunk);
          chunk = ch;
        } else chunk += ch;
      }
      cur = chunk;
    } else cur = word;
  }
  if (cur) out.push(cur);
  return out.length ? out : [""];
}

export function layoutDocument(text: string, o: LayoutOptions, measure: Measure): LaidLine[][] {
  const maxW = A4.width - o.margin * 2;
  const flat: { text: string; x: number; kind: LineKind }[] = [];
  const src = text.replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n");

  for (const raw of src) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flat.push({ text: "", x: o.margin, kind: "blank" });
      continue;
    }
    const h = line.match(/^#{1,6}\s+(.*)$/);
    if (h) {
      for (const t of wrap(h[1], maxW, "heading", measure)) flat.push({ text: t, x: o.margin, kind: "heading" });
      continue;
    }
    const list = line.match(/^(\s*)([-*•]|\d+[.)])\s+(.*)$/);
    if (list) {
      const indent = 6 + Math.min(list[1].length, 8) * 1.5;
      const marker = /^\d/.test(list[2]) ? list[2] : "•";
      const markerW = measure(marker + " ", "body");
      const inner = wrap(list[3], maxW - indent - markerW, "body", measure);
      inner.forEach((t, i) =>
        flat.push(
          i === 0
            ? { text: marker + " " + t, x: o.margin + indent, kind: "body" }
            : { text: t, x: o.margin + indent + markerW, kind: "body" },
        ),
      );
      continue;
    }
    for (const t of wrap(line.trim(), maxW, "body", measure)) flat.push({ text: t, x: o.margin, kind: "body" });
  }

  // trim trailing blanks
  while (flat.length && flat[flat.length - 1].kind === "blank") flat.pop();

  const perPage = rowsPerPage(o);
  const pages: LaidLine[][] = [];
  let page: LaidLine[] = [];
  let row = 0;
  for (const l of flat) {
    if (row >= perPage) {
      pages.push(page);
      page = [];
      row = 0;
    }
    if (row === 0 && l.kind === "blank") continue; // no blank lines at page top
    page.push({ ...l, row });
    row++;
  }
  pages.push(page);
  return pages;
}

export function countStats(text: string) {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  return { words, chars: text.length };
}

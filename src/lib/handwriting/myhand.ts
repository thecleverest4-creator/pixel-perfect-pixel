// "My handwriting": a printable sample sheet, letter extraction from a photo of the
// filled-in sheet, and storage of the result in the browser (units: mm).
import { A4 } from "./layout";

const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = "0123456789";
const PUNCT = ".,;:!?'\"()-/&+=%@#";
/** 112 boxes: lowercase twice, everything else once, plus a third sample of the commonest letters. */
export const TEMPLATE_CHARS: string[] = [
  ...LOWER,
  ...LOWER,
  ...UPPER,
  ...DIGITS,
  ...PUNCT,
  ..."etaons",
];

export const SHEET = {
  markers: [
    { x: 15, y: 15 },
    { x: 195, y: 15 },
    { x: 195, y: 282 },
    { x: 15, y: 282 },
  ],
  markerSize: 8,
  gridX: 22,
  gridY: 40,
  gridW: 166,
  gridH: 230,
  cols: 8,
  rows: 14,
  baseline: 0.68, // fraction of cell height
  inset: 1.3, // mm trimmed off each cell edge (box border)
  label: { w: 4.2, h: 3.6 }, // top-left corner reserved for the printed letter label
};
const CELL_W = SHEET.gridW / SHEET.cols;
const CELL_H = SHEET.gridH / SHEET.rows;

export function cellRect(i: number) {
  const c = i % SHEET.cols;
  const r = Math.floor(i / SHEET.cols);
  return { x: SHEET.gridX + c * CELL_W, y: SHEET.gridY + r * CELL_H, w: CELL_W, h: CELL_H };
}

/** Download the printable A4 sample sheet. */
export async function downloadTemplate() {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  pdf.setFillColor(0, 0, 0);
  for (const p of SHEET.markers)
    pdf.rect(
      p.x - SHEET.markerSize / 2,
      p.y - SHEET.markerSize / 2,
      SHEET.markerSize,
      SHEET.markerSize,
      "F",
    );
  pdf.setTextColor(60, 60, 60);
  pdf.setFontSize(13);
  pdf.text("WriteStyle - handwriting sample sheet", A4.width / 2, 24, { align: "center" });
  pdf.setFontSize(8.5);
  pdf.text(
    "Write each letter once in its box with your usual pen, sitting on the grey line. Keep the four black squares visible in the photo.",
    A4.width / 2,
    31,
    { align: "center", maxWidth: 160 },
  );
  TEMPLATE_CHARS.forEach((ch, i) => {
    const r = cellRect(i);
    pdf.setDrawColor(205, 205, 205);
    pdf.setLineWidth(0.2);
    pdf.rect(r.x, r.y, r.w, r.h);
    pdf.setDrawColor(215, 215, 215);
    pdf.line(r.x + 2, r.y + r.h * SHEET.baseline, r.x + r.w - 2, r.y + r.h * SHEET.baseline);
    pdf.setTextColor(150, 150, 150);
    pdf.setFontSize(7);
    pdf.text(ch, r.x + 1.1, r.y + 2.9);
  });
  pdf.save("writestyle-handwriting-sheet.pdf");
}

// ---------- homography (sheet mm -> photo px) ----------
type Pt = { x: number; y: number };
function solve(A: number[][], b: number[]) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r]![i]!) > Math.abs(A[p]![i]!)) p = r;
    [A[i], A[p]] = [A[p]!, A[i]!];
    [b[i], b[p]] = [b[p]!, b[i]!];
    for (let r = i + 1; r < n; r++) {
      const f = A[r]![i]! / A[i]![i]!;
      for (let c = i; c < n; c++) A[r]![c]! -= f * A[i]![c]!;
      b[r]! -= f * b[i]!;
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i]!;
    for (let c = i + 1; c < n; c++) s -= A[i]![c]! * x[c]!;
    x[i] = s / A[i]![i]!;
  }
  return x;
}
export function homography(src: Pt[], dst: Pt[]) {
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i]!;
    const { x: u, y: v } = dst[i]!;
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  const h = solve(A, b);
  return (x: number, y: number): Pt => {
    const w = h[6]! * x + h[7]! * y + 1;
    return { x: (h[0]! * x + h[1]! * y + h[2]!) / w, y: (h[3]! * x + h[4]! * y + h[5]!) / w };
  };
}

// ---------- extraction ----------
export interface GlyphData {
  src: string; // PNG data URL, black ink on transparent
  w: number; // mm
  h: number; // mm
  top: number; // mm from baseline to glyph top (negative = above)
}
export interface HandData {
  version: 1;
  glyphs: Record<string, GlyphData[]>;
  xHeight: number; // mm
}

const RES = 10; // px per mm when sampling the photo

/**
 * Cut every letter out of a photo of the filled-in sheet.
 * `corners` are the centres of the four black squares in the photo (TL, TR, BR, BL), in image pixels.
 */
export function extractHand(img: HTMLImageElement, corners: Pt[]): HandData {
  // naturalWidth, not width: an <img> on the page reports its displayed size as width
  const nw = img.naturalWidth || img.width,
    nh = img.naturalHeight || img.height;
  const scale = Math.min(1, 2600 / Math.max(nw, nh));
  const iw = Math.round(nw * scale);
  const ih = Math.round(nh * scale);
  const c = document.createElement("canvas");
  c.width = iw;
  c.height = ih;
  const cx = c.getContext("2d", { willReadFrequently: true })!;
  cx.drawImage(img, 0, 0, iw, ih);
  const data = cx.getImageData(0, 0, iw, ih).data;
  const lum = new Float32Array(iw * ih);
  for (let i = 0; i < iw * ih; i++)
    lum[i] = 0.3 * data[i * 4]! + 0.59 * data[i * 4 + 1]! + 0.11 * data[i * 4 + 2]!;
  const sample = (x: number, y: number) => {
    const x0 = Math.floor(x),
      y0 = Math.floor(y);
    if (x0 < 0 || y0 < 0 || x0 >= iw - 1 || y0 >= ih - 1) return 255;
    const fx = x - x0,
      fy = y - y0,
      i = y0 * iw + x0;
    return (
      (lum[i]! * (1 - fx) + lum[i + 1]! * fx) * (1 - fy) +
      (lum[i + iw]! * (1 - fx) + lum[i + iw + 1]! * fx) * fy
    );
  };
  const H = homography(
    SHEET.markers,
    corners.map((p) => ({ x: p.x * scale, y: p.y * scale })),
  );

  const glyphs: Record<string, GlyphData[]> = {};
  TEMPLATE_CHARS.forEach((ch, idx) => {
    const r = cellRect(idx);
    const x0 = r.x + SHEET.inset,
      y0 = r.y + SHEET.inset;
    const w = Math.round((r.w - SHEET.inset * 2) * RES),
      h = Math.round((r.h - SHEET.inset * 2) * RES);
    const vals = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const p = H(x0 + x / RES, y0 + y / RES);
        vals[y * w + x] = sample(p.x, p.y);
      }
    const sorted = Float32Array.from(vals).sort();
    const bg = sorted[Math.floor(sorted.length * 0.85)]!;
    const alpha = new Float32Array(w * h);
    const lx = Math.round((SHEET.label.w - SHEET.inset) * RES),
      ly = Math.round((SHEET.label.h - SHEET.inset) * RES);
    let minX = w,
      minY = h,
      maxX = -1,
      maxY = -1,
      count = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (x < lx && y < ly) continue; // printed label
        const a = Math.min(1, Math.max(0, (bg - vals[y * w + x]! - 38) / 55));
        alpha[y * w + x] = a;
        if (a > 0.35) {
          count++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    if (count < 25) return; // empty box
    // Keep only real pen strokes: drop specks and anything that is just the printed
    // label in the top-left corner (it can slip in when the photo is slightly off).
    const seen = new Uint8Array(w * h);
    const keep = new Uint8Array(w * h);
    const zoneX = 6 * RES,
      zoneY = 5 * RES;
    minX = w;
    minY = h;
    maxX = -1;
    maxY = -1;
    count = 0;
    for (let start = 0; start < w * h; start++) {
      if (seen[start] || alpha[start]! <= 0.35) continue;
      const comp: number[] = [start];
      seen[start] = 1;
      let bx0 = w,
        by0 = h,
        bx1 = -1,
        by1 = -1;
      for (let k = 0; k < comp.length; k++) {
        const q = comp[k]!,
          x = q % w,
          y = (q - x) / w;
        if (x < bx0) bx0 = x;
        if (x > bx1) bx1 = x;
        if (y < by0) by0 = y;
        if (y > by1) by1 = y;
        for (const n of [q - 1, q + 1, q - w, q + w]) {
          if (n < 0 || n >= w * h || seen[n] || alpha[n]! <= 0.35) continue;
          if ((n === q - 1 && x === 0) || (n === q + 1 && x === w - 1)) continue;
          seen[n] = 1;
          comp.push(n);
        }
      }
      const isLabel = bx1 < zoneX && by1 < zoneY;
      const isEdge =
        (bx1 - bx0 > w * 0.8 && by1 - by0 < 4) || (by1 - by0 > h * 0.8 && bx1 - bx0 < 4); // box border
      if (comp.length < 8 || isLabel || isEdge) continue;
      for (const q of comp) keep[q] = 1;
      count += comp.length;
      if (bx0 < minX) minX = bx0;
      if (bx1 > maxX) maxX = bx1;
      if (by0 < minY) minY = by0;
      if (by1 > maxY) maxY = by1;
    }
    if (count < 25) return;
    // also keep the soft (anti-aliased) edge pixels next to kept strokes
    for (let q = 0; q < w * h; q++)
      if (!keep[q] && alpha[q]! > 0 && !(keep[q - 1] || keep[q + 1] || keep[q - w] || keep[q + w]))
        alpha[q] = 0;
    for (let q = 0; q < w * h; q++) if (alpha[q]! > 0.35 && !keep[q]) alpha[q] = 0;
    minX = Math.max(0, minX - 2);
    minY = Math.max(0, minY - 2);
    maxX = Math.min(w - 1, maxX + 2);
    maxY = Math.min(h - 1, maxY + 2);
    const gw = maxX - minX + 1,
      gh = maxY - minY + 1;
    const g = document.createElement("canvas");
    g.width = gw;
    g.height = gh;
    const gx = g.getContext("2d")!;
    const out = gx.createImageData(gw, gh);
    for (let y = 0; y < gh; y++)
      for (let x = 0; x < gw; x++)
        out.data[(y * gw + x) * 4 + 3] = Math.round(alpha[(y + minY) * w + x + minX]! * 255);
    gx.putImageData(out, 0, 0);
    (glyphs[ch] ??= []).push({
      src: g.toDataURL("image/png"),
      w: gw / RES,
      h: gh / RES,
      top: minY / RES + SHEET.inset - r.h * SHEET.baseline,
    });
  });

  const small = [..."acemnorsuvwxz"]
    .flatMap((ch) => glyphs[ch] ?? [])
    .map((g) => g.h)
    .sort((a, b) => a - b);
  const xHeight = small.length ? small[Math.floor(small.length / 2)]! : 4;
  return { version: 1, glyphs, xHeight };
}

export function glyphCount(h: HandData) {
  return Object.keys(h.glyphs).length;
}
export function missingChars(h: HandData) {
  return [...new Set(TEMPLATE_CHARS)].filter((ch) => !h.glyphs[ch]);
}

// ---------- storage ----------
const KEY = "writestyle.myhand.v1";
let cache: Promise<LoadedHand | null> | null = null;

export interface LoadedGlyph extends Omit<GlyphData, "src"> {
  img: HTMLCanvasElement;
}
export interface LoadedHand {
  glyphs: Record<string, LoadedGlyph[]>;
  xHeight: number;
}

export function saveHand(h: HandData) {
  localStorage.setItem(KEY, JSON.stringify(h)); // may throw if storage is full
  cache = null;
}
export function clearHand() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  cache = null;
}
export function hasHand() {
  try {
    return !!localStorage.getItem(KEY);
  } catch {
    return false;
  }
}
export function readHand(): HandData | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as HandData) : null;
  } catch {
    return null;
  }
}

function decode(src: string) {
  return new Promise<HTMLCanvasElement>((resolve, reject) => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement("canvas");
      c.width = im.width;
      c.height = im.height;
      c.getContext("2d")!.drawImage(im, 0, 0);
      resolve(c);
    };
    im.onerror = reject;
    im.src = src;
  });
}

/** The saved handwriting, decoded and ready to draw (cached). */
export function loadHand(): Promise<LoadedHand | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  cache ??= (async () => {
    const h = readHand();
    if (!h) return null;
    const glyphs: Record<string, LoadedGlyph[]> = {};
    for (const [ch, list] of Object.entries(h.glyphs))
      glyphs[ch] = await Promise.all(
        list.map(async ({ src, ...m }) => ({ ...m, img: await decode(src) })),
      );
    return { glyphs, xHeight: h.xHeight };
  })().catch(() => null);
  return cache;
}

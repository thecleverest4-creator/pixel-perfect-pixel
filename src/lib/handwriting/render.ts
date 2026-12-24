import { A4, HEADING_SCALE, PT_TO_MM, layoutDocument, rowHeight, type LaidLine, type LineKind } from "./layout";

export const FONTS = [
  { id: "caveat", family: "Caveat", label: "Caveat", sizeAdjust: 1.25 },
  { id: "kalam", family: "Kalam", label: "Kalam", sizeAdjust: 1 },
  { id: "indie", family: "Indie Flower", label: "Indie Flower", sizeAdjust: 1.05 },
  { id: "patrick", family: "Patrick Hand", label: "Patrick Hand", sizeAdjust: 1.1 },
  { id: "shadows", family: "Shadows Into Light", label: "Shadows Into Light", sizeAdjust: 1.1 },
] as const;
export type FontId = (typeof FONTS)[number]["id"];

export const INKS = [
  { id: "black", label: "Black", color: "#1b1b1f" },
  { id: "blue", label: "Blue", color: "#1f4fbf" },
  { id: "navy", label: "Dark blue", color: "#162a5c" },
] as const;
export type InkId = (typeof INKS)[number]["id"];

export type PaperId = "ruled" | "plain" | "grid";

export interface DocSettings {
  font: FontId;
  ink: InkId;
  paper: PaperId;
  fontSize: number;
  lineSpacing: number;
  margin: number;
}

export const DEFAULT_SETTINGS: DocSettings = {
  font: "caveat",
  ink: "blue",
  paper: "ruled",
  fontSize: 14,
  lineSpacing: 1.6,
  margin: 20,
};

export function fontOf(id: FontId) {
  return FONTS.find((f) => f.id === id) ?? FONTS[0];
}

export async function ensureFont(id: FontId) {
  const f = fontOf(id);
  try {
    await document.fonts.load(`32px "${f.family}"`);
    return document.fonts.check(`32px "${f.family}"`);
  } catch {
    return false;
  }
}

// Deterministic pseudo-random value in [0, 1) so the live preview and the PDF match.
function hash(a: number, b: number) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Slightly vary the ink lightness per line, as a real pen does.
function inkVariant(hex: string, r: number) {
  const n = parseInt(hex.slice(1), 16);
  const k = 0.94 + r * 0.12;
  const ch = (v: number) => Math.min(255, Math.round(v * k));
  return `rgb(${ch((n >> 16) & 255)}, ${ch((n >> 8) & 255)}, ${ch(n & 255)})`;
}

function fontPx(s: DocSettings, kind: LineKind, pxPerMm: number) {
  const f = fontOf(s.font);
  const mm = s.fontSize * PT_TO_MM * f.sizeAdjust * (kind === "heading" ? HEADING_SCALE : 1);
  return `${kind === "heading" ? 700 : 400} ${mm * pxPerMm}px "${f.family}", cursive`;
}

export function layoutWithCanvas(text: string, s: DocSettings) {
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d")!;
  const k = 10;
  return layoutDocument(text, s, (t, kind) => {
    ctx.font = fontPx(s, kind, k);
    return ctx.measureText(t).width / k;
  });
}

export function renderPage(
  canvas: HTMLCanvasElement,
  lines: LaidLine[],
  s: DocSettings,
  pageNo: number,
  total: number,
  pxPerMm: number,
) {
  canvas.width = Math.round(A4.width * pxPerMm);
  canvas.height = Math.round(A4.height * pxPerMm);
  const ctx = canvas.getContext("2d")!;
  const W = canvas.width, H = canvas.height, m = (v: number) => v * pxPerMm;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  const rh = rowHeight(s);

  if (s.paper === "ruled") {
    ctx.strokeStyle = "#a9c4e8";
    ctx.lineWidth = Math.max(1, m(0.2));
    for (let y = s.margin + rh; y < A4.height - s.margin - 4; y += rh) {
      ctx.beginPath();
      ctx.moveTo(0, m(y));
      ctx.lineTo(W, m(y));
      ctx.stroke();
    }
    ctx.strokeStyle = "#e7a0a0";
    ctx.beginPath();
    ctx.moveTo(m(s.margin - 4), 0);
    ctx.lineTo(m(s.margin - 4), H);
    ctx.stroke();
  } else if (s.paper === "grid") {
    ctx.strokeStyle = "#d3dff0";
    ctx.lineWidth = Math.max(1, m(0.15));
    for (let x = 0; x <= A4.width; x += 5) {
      ctx.beginPath(); ctx.moveTo(m(x), 0); ctx.lineTo(m(x), H); ctx.stroke();
    }
    for (let y = 0; y <= A4.height; y += 5) {
      ctx.beginPath(); ctx.moveTo(0, m(y)); ctx.lineTo(W, m(y)); ctx.stroke();
    }
  }

  const ink = INKS.find((i) => i.id === s.ink)?.color ?? "#000";
  ctx.textBaseline = "alphabetic";
  for (const l of lines) {
    if (l.kind === "blank") continue;
    ctx.font = fontPx(s, l.kind, pxPerMm);
    ctx.fillStyle = inkVariant(ink, hash(l.row, 7));
    // Natural hand: each line sits a little off the ruling and leans slightly.
    const baseline = s.margin + rh * (l.row + 1) - rh * 0.12 + (hash(l.row, 1) - 0.5) * rh * 0.12;
    const tilt = (hash(l.row, 2) - 0.5) * 0.012; // radians, about ±0.35°
    ctx.save();
    ctx.translate(m(l.x), m(baseline));
    ctx.rotate(tilt);
    // Words drift a little left/right and vary in spacing, like real handwriting.
    let x = 0;
    const words = l.text.split(/(\s+)/);
    words.forEach((part, wi) => {
      if (!part) return;
      if (/^\s+$/.test(part)) {
        x += (ctx.measureText(part).width / pxPerMm) * (0.9 + hash(l.row, 10 + wi) * 0.3);
        return;
      }
      const dx = (hash(l.row, 40 + wi) - 0.5) * 0.35; // mm
      const dy = (hash(l.row, 80 + wi) - 0.5) * 0.25; // mm
      ctx.fillText(part, m(x + dx), m(dy));
      x += ctx.measureText(part).width / pxPerMm;
    });
    ctx.restore();
  }

  ctx.fillStyle = "#8a93a6";
  ctx.font = `${m(3.2)}px "Manrope", sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText(`${pageNo} / ${total}`, W / 2, H - m(Math.max(6, s.margin / 2)));
  ctx.textAlign = "left";
}

export async function exportPdf(text: string, s: DocSettings, filename = "writestyle-document.pdf") {
  const fontOk = await ensureFont(s.font);
  const { jsPDF } = await import("jspdf");
  const pages = layoutWithCanvas(text, s);
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
  const canvas = document.createElement("canvas");
  pages.forEach((lines, i) => {
    if (i > 0) pdf.addPage("a4", "portrait");
    renderPage(canvas, lines, s, i + 1, pages.length, 10); // ~254 dpi
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, A4.width, A4.height);
  });
  pdf.save(filename);
  return { pages: pages.length, fontOk };
}

import {
  A4,
  HEADING_SCALE,
  PT_TO_MM,
  hash,
  layoutDocument,
  rowHeight,
  rowsPerPage,
  type LaidLine,
  type LineKind,
  type Word,
} from "./layout";
import { loadHand, type LoadedHand } from "./myhand";

export const FONTS = [
  { id: "caveat", family: "Caveat", label: "Caveat", sizeAdjust: 1.25 },
  { id: "kalam", family: "Kalam", label: "Kalam", sizeAdjust: 1 },
  { id: "indie", family: "Indie Flower", label: "Indie Flower", sizeAdjust: 1.05 },
  { id: "patrick", family: "Patrick Hand", label: "Patrick Hand", sizeAdjust: 1.1 },
  { id: "shadows", family: "Shadows Into Light", label: "Shadows Into Light", sizeAdjust: 1.1 },
] as const;
export type FontId = (typeof FONTS)[number]["id"];
/** A font, or "mine" for the student's own handwriting. */
export type HandId = FontId | "mine";

export const INKS = [
  { id: "black", label: "Black", color: "#1b1b1f" },
  { id: "blue", label: "Blue", color: "#1f4fbf" },
  { id: "navy", label: "Dark blue", color: "#162a5c" },
  { id: "red", label: "Red", color: "#b3261e" },
] as const;
export type InkId = (typeof INKS)[number]["id"];

/** weight: extra stroke in mm at 14pt; grain: how much ink is broken up; alpha: ink density. */
export const PENS = {
  ball: { label: "Ball pen", weight: 0, line: 0.28, grain: 0.22, alpha: 0.9 },
  gel: { label: "Gel pen", weight: 0.07, line: 0.34, grain: 0.04, alpha: 1 },
  fountain: { label: "Fountain pen", weight: 0.05, line: 0.32, grain: 0.08, alpha: 0.95 },
  pencil: { label: "Pencil", weight: 0, line: 0.3, grain: 0.55, alpha: 0.82 },
  marker: { label: "Marker", weight: 0.34, line: 0.9, grain: 0.06, alpha: 0.97 },
} as const;
export type PenId = keyof typeof PENS;
const PENCIL_GREY = "#4f5057";

export type PaperId = "ruled" | "plain" | "grid";
export type ToneId = "white" | "cream" | "old";
const TONES: Record<ToneId, string> = { white: "#fcfcfa", cream: "#f7f1df", old: "#eee0bd" };

export interface DocSettings {
  font: HandId;
  ink: InkId;
  headingInk: InkId;
  pen: PenId;
  headingPen: PenId;
  underlineHeadings: boolean;
  paper: PaperId;
  paperTone: ToneId;
  texture: boolean;
  fontSize: number;
  lineSpacing: number;
  margin: number;
  realism: number; // 0..1
  mistakes: number; // 0..1
  fatigue: number; // 0..1
  photoLook: boolean;
}

export const DEFAULT_SETTINGS: DocSettings = {
  font: "caveat",
  ink: "blue",
  headingInk: "blue",
  pen: "ball",
  headingPen: "ball",
  underlineHeadings: false,
  paper: "ruled",
  paperTone: "white",
  texture: true,
  fontSize: 14,
  lineSpacing: 1.6,
  margin: 20,
  realism: 0.6,
  mistakes: 0,
  fatigue: 0.3,
  photoLook: false,
};

export function fontOf(id: HandId) {
  return FONTS.find((f) => f.id === id) ?? FONTS[0];
}
const inkColor = (id: InkId) => INKS.find((i) => i.id === id)?.color ?? "#000";

export async function ensureFont(id: HandId) {
  if (typeof document === "undefined") return false;
  const f = fontOf(id);
  try {
    await document.fonts.load(`32px "${f.family}"`);
    await document.fonts.load(`700 32px "${f.family}"`);
    return document.fonts.check(`32px "${f.family}"`);
  } catch {
    return false;
  }
}

/** Fonts and (if chosen) the student's own handwriting, ready for drawing. */
export async function prepare(s: DocSettings) {
  const fontOk = await ensureFont(s.font);
  const hand = s.font === "mine" ? await loadHand() : null;
  return { fontOk, hand };
}

// ---------- hands: something that can measure and draw a word ----------
interface Hand {
  measure(text: string, size: number, bold: boolean): number; // mm
  /** Draws black ink at baseline (x, y) in mm. */
  draw(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    size: number,
    bold: boolean,
    m: number,
    seed: number,
    amp: number,
    weight: number,
  ): void;
}

let mctx: CanvasRenderingContext2D | null = null;
function measureCtx() {
  mctx ??= document.createElement("canvas").getContext("2d")!;
  return mctx;
}

function fontHand(family: string): Hand {
  const css = (bold: boolean, px: number) => `${bold ? 700 : 400} ${px}px "${family}", cursive`;
  return {
    measure(text, size, bold) {
      const c = measureCtx();
      c.font = css(bold, size * 10);
      return c.measureText(text).width / 10;
    },
    draw(ctx, text, x, y, size, bold, m, seed, amp, weight) {
      ctx.font = css(bold, size * m);
      ctx.lineJoin = "round";
      ctx.lineWidth = weight * m;
      const chars = Array.from(text);
      const base = ctx.globalAlpha;
      let pre = "";
      chars.forEach((ch, i) => {
        const px = ctx.measureText(pre).width;
        pre += ch;
        ctx.save();
        ctx.translate(x * m + px, (y + (hash(seed, i * 5 + 1) - 0.5) * 0.4 * amp) * m);
        ctx.rotate((hash(seed, i * 5 + 2) - 0.5) * 0.1 * amp);
        const sc = 1 + (hash(seed, i * 5 + 3) - 0.5) * 0.09 * amp;
        ctx.scale(sc, sc);
        ctx.globalAlpha = base * (0.8 + 0.2 * hash(seed, i * 5 + 4));
        ctx.fillText(ch, 0, 0);
        if (weight > 0) ctx.strokeText(ch, 0, 0);
        ctx.restore();
      });
    },
  };
}

function myHand(h: LoadedHand, fallback: Hand): Hand {
  const sc = (size: number) => (size * 0.42) / h.xHeight;
  const gap = (size: number) => size * 0.05;
  return {
    measure(text, size, bold) {
      let w = 0;
      for (const ch of text) {
        if (ch === " ") {
          w += size * 0.32;
          continue;
        }
        const g = h.glyphs[ch]?.[0];
        w += g ? g.w * sc(size) + gap(size) : fallback.measure(ch, size, bold);
      }
      return w;
    },
    draw(ctx, text, x, y, size, bold, m, seed, amp, weight) {
      const k = sc(size);
      const base = ctx.globalAlpha;
      const extra = weight + (bold ? 0.12 : 0);
      let cur = x;
      Array.from(text).forEach((ch, i) => {
        if (ch === " ") {
          cur += size * 0.32;
          return;
        }
        const list = h.glyphs[ch];
        if (!list?.length) {
          fallback.draw(ctx, ch, cur, y, size, bold, m, seed + i, amp, weight);
          cur += fallback.measure(ch, size, bold);
          return;
        }
        const g = list[Math.floor(hash(seed, i * 7 + 1) * list.length)]!;
        const s2 = k * (1 + (hash(seed, i * 7 + 3) - 0.5) * 0.08 * amp);
        ctx.save();
        ctx.translate(cur * m, (y + (hash(seed, i * 7 + 2) - 0.5) * 0.35 * amp) * m);
        ctx.rotate((hash(seed, i * 7 + 4) - 0.5) * 0.08 * amp);
        ctx.globalAlpha = base * (0.85 + 0.15 * hash(seed, i * 7 + 5));
        const dw = g.w * s2 * m,
          dh = g.h * s2 * m,
          dy = g.top * s2 * m;
        if (extra > 0) {
          const r = (extra * m) / 2;
          for (let a = 0; a < 8; a++)
            ctx.drawImage(g.img, Math.cos(a) * r, dy + Math.sin(a) * r, dw, dh);
        }
        ctx.drawImage(g.img, 0, dy, dw, dh);
        ctx.restore();
        cur += g.w * k + gap(size);
      });
    },
  };
}

function handFor(s: DocSettings, hand: LoadedHand | null): Hand {
  const fallback = fontHand(fontOf(s.font).family);
  return s.font === "mine" && hand ? myHand(hand, fallback) : fallback;
}

function sizeFor(s: DocSettings, kind: LineKind) {
  const adj = s.font === "mine" ? 1.15 : fontOf(s.font).sizeAdjust;
  return s.fontSize * PT_TO_MM * adj * (kind === "heading" ? HEADING_SCALE : 1);
}

export function layoutWithCanvas(text: string, s: DocSettings, hand: LoadedHand | null = null) {
  const H = handFor(s, hand);
  return layoutDocument(text, s, (t, kind) => H.measure(t, sizeFor(s, kind), kind === "heading"));
}

// ---------- textures ----------
const tiles = new Map<string, HTMLCanvasElement>();
function noiseTile(kind: "grey" | "alpha") {
  let t = tiles.get(kind);
  if (t) return t;
  t = document.createElement("canvas");
  t.width = t.height = 256;
  const c = t.getContext("2d")!;
  const img = c.createImageData(256, 256);
  for (let i = 0; i < 256 * 256; i++) {
    const r = hash(i, kind === "grey" ? 11 : 12);
    if (kind === "grey") {
      const v = 200 + r * 55;
      img.data[i * 4] = v;
      img.data[i * 4 + 1] = v;
      img.data[i * 4 + 2] = v - 4;
      img.data[i * 4 + 3] = 255;
    } else {
      img.data[i * 4 + 3] = r > 0.55 ? Math.round((r - 0.55) * 560) : 0;
    }
  }
  c.putImageData(img, 0, 0);
  tiles.set(kind, t);
  return t;
}

function drawPaper(ctx: CanvasRenderingContext2D, s: DocSettings, m: number, pageNo: number) {
  const W = ctx.canvas.width,
    H = ctx.canvas.height;
  ctx.fillStyle = TONES[s.paperTone];
  ctx.fillRect(0, 0, W, H);
  if (s.texture) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = s.paperTone === "old" ? 0.22 : 0.12;
    ctx.fillStyle = ctx.createPattern(noiseTile("grey"), "repeat")!;
    ctx.fillRect(0, 0, W, H);
    // faint paper fibres
    ctx.globalAlpha = 0.05;
    ctx.strokeStyle = "#7a6a50";
    ctx.lineWidth = Math.max(1, m * 0.08);
    for (let i = 0; i < 60; i++) {
      const x = hash(pageNo, i * 4) * W,
        y = hash(pageNo, i * 4 + 1) * H,
        l = m * (3 + hash(pageNo, i * 4 + 2) * 9);
      const a = hash(pageNo, i * 4 + 3) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + Math.cos(a) * l * 0.5 + m,
        y + Math.sin(a) * l * 0.5,
        x + Math.cos(a) * l,
        y + Math.sin(a) * l,
      );
      ctx.stroke();
    }
    ctx.restore();
  }
  if (s.paperTone === "old") {
    ctx.save();
    const g = ctx.createRadialGradient(
      W / 2,
      H / 2,
      Math.min(W, H) * 0.35,
      W / 2,
      H / 2,
      Math.max(W, H) * 0.75,
    );
    g.addColorStop(0, "rgba(120,90,40,0)");
    g.addColorStop(1, "rgba(120,90,40,0.28)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 3; i++) {
      const x = hash(pageNo, 300 + i) * W,
        y = hash(pageNo, 310 + i) * H,
        r = m * (12 + hash(pageNo, 320 + i) * 25);
      const st = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
      st.addColorStop(0, "rgba(140,100,40,0.07)");
      st.addColorStop(0.85, "rgba(140,100,40,0.04)");
      st.addColorStop(1, "rgba(140,100,40,0)");
      ctx.fillStyle = st;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  const rh = rowHeight(s);
  if (s.paper === "ruled") {
    ctx.strokeStyle = "#a9c4e8";
    ctx.lineWidth = Math.max(1, m * 0.2);
    for (let y = s.margin + rh; y < A4.height - s.margin - 4; y += rh) {
      ctx.beginPath();
      ctx.moveTo(0, y * m);
      ctx.lineTo(W, y * m);
      ctx.stroke();
    }
    ctx.strokeStyle = "#e7a0a0";
    ctx.beginPath();
    ctx.moveTo((s.margin - 4) * m, 0);
    ctx.lineTo((s.margin - 4) * m, H);
    ctx.stroke();
  } else if (s.paper === "grid") {
    ctx.strokeStyle = "#d3dff0";
    ctx.lineWidth = Math.max(1, m * 0.15);
    for (let x = 0; x <= A4.width; x += 5) {
      ctx.beginPath();
      ctx.moveTo(x * m, 0);
      ctx.lineTo(x * m, H);
      ctx.stroke();
    }
    for (let y = 0; y <= A4.height; y += 5) {
      ctx.beginPath();
      ctx.moveTo(0, y * m);
      ctx.lineTo(W, y * m);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---------- hand-drawn strokes ----------
function wobblyLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  m: number,
  seed: number,
  amp: number,
  width: number,
) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = -(y2 - y1) / len,
    ny = (x2 - x1) / len;
  const bend = (hash(seed, 1) - 0.5) * Math.min(1.2, len / 40) * (0.4 + amp);
  const j = (k: number) => (hash(seed, k) - 0.5) * 0.5 * (0.4 + amp);
  ctx.lineWidth = width * m;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo((x1 + j(2)) * m, (y1 + j(3)) * m);
  ctx.quadraticCurveTo(
    ((x1 + x2) / 2 + nx * bend) * m,
    ((y1 + y2) / 2 + ny * bend) * m,
    (x2 + j(4)) * m,
    (y2 + j(5)) * m,
  );
  ctx.stroke();
}

// ---------- page ----------
interface Layer {
  c: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  pen: PenId;
  color: string;
}

export interface RenderOptions {
  hand?: LoadedHand | null;
  watermark?: boolean;
}

export function renderPage(
  canvas: HTMLCanvasElement,
  lines: LaidLine[],
  s: DocSettings,
  pageNo: number,
  total: number,
  pxPerMm: number,
  opts: RenderOptions = {},
) {
  if (!s.photoLook) return drawPage(canvas, lines, s, pageNo, total, pxPerMm, opts);
  const page = document.createElement("canvas");
  drawPage(page, lines, s, pageNo, total, pxPerMm, opts);
  toPhoto(page, canvas, pxPerMm, pageNo);
}

function drawPage(
  canvas: HTMLCanvasElement,
  lines: LaidLine[],
  s: DocSettings,
  pageNo: number,
  total: number,
  m: number,
  opts: RenderOptions,
) {
  canvas.width = Math.round(A4.width * m);
  canvas.height = Math.round(A4.height * m);
  const ctx = canvas.getContext("2d")!;
  const W = canvas.width,
    H = canvas.height;
  drawPaper(ctx, s, m, pageNo);

  const hand = handFor(s, opts.hand ?? null);
  const layers = new Map<string, Layer>();
  const layer = (pen: PenId, ink: InkId) => {
    const color = pen === "pencil" ? PENCIL_GREY : inkColor(ink);
    const key = pen + color;
    let l = layers.get(key);
    if (!l) {
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const lc = c.getContext("2d")!;
      lc.fillStyle = lc.strokeStyle = "#000";
      lc.textBaseline = "alphabetic";
      l = { c, ctx: lc, pen, color };
      layers.set(key, l);
    }
    l.ctx.globalAlpha = PENS[pen].alpha;
    return l.ctx;
  };
  const hl = document.createElement("canvas");
  hl.width = W;
  hl.height = H;
  const hctx = hl.getContext("2d")!;
  hctx.fillStyle = "rgba(255, 222, 60, 0.6)";

  const rh = rowHeight(s);
  const rpp = rowsPerPage(s);

  for (const l of lines) {
    if (l.kind === "blank") continue;
    const prog = ((pageNo - 1) * rpp + l.row) / Math.max(1, total * rpp);
    const fat = s.fatigue * prog;
    const amp = s.realism * (1 + 2.2 * fat);
    const seed = pageNo * 1000 + l.row;

    if (l.kind === "table") {
      drawTable(l, s, hand, layer(s.pen, s.ink), m, rh, seed, amp);
      continue;
    }
    if (l.kind === "flow") {
      drawFlow(l, s, hand, layer(s.pen, s.ink), m, rh, seed, amp);
      continue;
    }

    const heading = l.kind === "heading";
    const size = sizeFor(s, l.kind);
    const baseY = s.margin + rh * (l.row + 1) - rh * 0.12 + (hash(seed, 1) - 0.5) * rh * 0.12 * amp;
    const tilt = (hash(seed, 2) - 0.5) * 0.012 * amp + fat * 0.006;
    const linePen: PenId = heading ? s.headingPen : s.pen;
    const lineInk: InkId = heading ? s.headingInk : s.ink;
    let cur = l.x;
    let lastEnd = l.x;
    l.words.forEach((word: Word, wi) => {
      const pen: PenId = word.marker ? "marker" : linePen;
      const ink: InkId = word.marker ? s.headingInk : lineInk;
      const bold = heading;
      const w = hand.measure(word.text, size, bold);
      const dx = (hash(seed, 40 + wi) - 0.5) * 0.35 * amp;
      const x = cur + dx;
      const y = baseY + (hash(seed, 80 + wi) - 0.5) * 0.3 * amp + (cur - l.x) * tilt;
      const space =
        hand.measure(" ", size, bold) * (0.88 + hash(seed, 10 + wi) * 0.24) * (1 + fat * 0.15);
      const next = l.words[wi + 1];

      if (word.highlight) {
        const top = y - size * 0.62,
          bottom = y + size * 0.14;
        const right = x + w + (next?.highlight ? space : 0.6);
        hctx.beginPath();
        hctx.moveTo((x - 0.6) * m, (top + (hash(seed, 120 + wi) - 0.5) * 0.6) * m);
        hctx.lineTo(right * m, (top + (hash(seed, 121 + wi) - 0.5) * 0.6) * m);
        hctx.lineTo(right * m, bottom * m);
        hctx.lineTo((x - 0.6) * m, (bottom + (hash(seed, 122 + wi) - 0.5) * 0.5) * m);
        hctx.closePath();
        hctx.fill();
      }

      const c = layer(pen, ink);
      hand.draw(
        c,
        word.text,
        x,
        y,
        size,
        bold,
        m,
        seed * 31 + wi,
        amp,
        PENS[pen].weight * (size / 4.9),
      );

      if (word.strike) {
        const sy = y - size * 0.22;
        wobblyLine(c, x - 0.5, sy, x + w + 0.5, sy - 0.3, m, seed * 7 + wi, amp, PENS[pen].line);
        if (hash(seed, 200 + wi) > 0.5)
          wobblyLine(
            c,
            x - 0.3,
            sy + 0.5,
            x + w + 0.3,
            sy + 0.2,
            m,
            seed * 7 + wi + 3,
            amp,
            PENS[pen].line,
          );
      }
      if (word.underline) {
        const end = x + w + (next?.underline ? space : 0);
        wobblyLine(c, x - 0.3, y + 1, end, y + 1.1, m, seed * 13 + wi, amp, PENS[pen].line);
      }
      if (pen === "fountain" && hash(seed, 300 + wi) < 0.07) {
        c.save();
        c.globalAlpha = 0.5;
        c.beginPath();
        c.ellipse(x * m, (y - size * 0.15) * m, m * 0.35, m * 0.28, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
      lastEnd = x + w;
      cur = cur + w + space;
    });
    if (heading && s.underlineHeadings && l.words.length) {
      const y = baseY + 1.3 + (lastEnd - l.x) * tilt;
      wobblyLine(
        layer(linePen, lineInk),
        l.x - 0.5,
        baseY + 1.3,
        lastEnd + 1,
        y,
        m,
        seed * 17,
        amp,
        PENS[linePen].line,
      );
    }
  }

  // handwritten page number
  {
    const size = sizeFor(s, "body") * 0.8;
    const label = `- ${pageNo} -`;
    const w = hand.measure(label, size, false);
    hand.draw(
      layer(s.pen, s.ink),
      label,
      A4.width / 2 - w / 2,
      A4.height - Math.max(8, s.margin / 2),
      size,
      false,
      m,
      pageNo * 97,
      s.realism,
      0,
    );
  }

  // composite: highlighter first, then ink layers, both soaked into the paper
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.drawImage(hl, 0, 0);
  for (const l of layers.values()) {
    const c = l.ctx;
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-in";
    c.fillStyle = l.color;
    c.fillRect(0, 0, W, H);
    if (PENS[l.pen].grain > 0) {
      c.globalCompositeOperation = "destination-out";
      c.globalAlpha = PENS[l.pen].grain;
      c.fillStyle = c.createPattern(noiseTile("alpha"), "repeat")!;
      c.fillRect(0, 0, W, H);
    }
    ctx.drawImage(l.c, 0, 0);
  }
  ctx.restore();

  if (opts.watermark) {
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-0.55);
    ctx.font = `600 ${m * 8}px "Manrope", sans-serif`;
    ctx.fillStyle = "rgba(70, 80, 100, 0.12)";
    ctx.textAlign = "center";
    for (let k = -2; k <= 2; k++) ctx.fillText("WriteStyle AI · free version", 0, k * m * 55);
    ctx.restore();
  }
}

function fitText(hand: Hand, text: string, size: number, avail: number) {
  const w = hand.measure(text, size, false);
  return w > avail ? { size: (size * avail) / w, w: avail } : { size, w };
}

function drawTable(
  l: LaidLine,
  s: DocSettings,
  hand: Hand,
  c: CanvasRenderingContext2D,
  m: number,
  rh: number,
  seed: number,
  amp: number,
) {
  const cells = l.cells ?? [];
  const xs = l.colX ?? [];
  const top = s.margin + rh * l.row,
    bottom = top + rh;
  const lw = PENS[s.pen].line;
  const size = sizeFor(s, "body");
  const left = xs[0]!,
    right = xs[xs.length - 1]!;
  if (l.tableFirst) wobblyLine(c, left, top, right, top, m, seed * 3 + 1, amp, lw);
  wobblyLine(c, left, bottom, right, bottom, m, seed * 3 + 2, amp, lw);
  xs.forEach((x, i) =>
    wobblyLine(c, x, top - 0.3, x, bottom + 0.3, m, seed * 3 + 10 + i, amp * 0.5, lw),
  );
  cells.forEach((cell, i) => {
    if (!cell) return;
    const f = fitText(hand, cell, size, xs[i + 1]! - xs[i]! - 3);
    hand.draw(
      c,
      cell,
      xs[i]! + 1.5,
      bottom - rh * 0.28,
      f.size,
      false,
      m,
      seed * 41 + i,
      amp,
      PENS[s.pen].weight,
    );
  });
}

function drawFlow(
  l: LaidLine,
  s: DocSettings,
  hand: Hand,
  c: CanvasRenderingContext2D,
  m: number,
  rh: number,
  seed: number,
  amp: number,
) {
  const boxes = l.boxes ?? [];
  const n = boxes.length;
  if (!n) return;
  const lw = PENS[s.pen].line;
  const top = s.margin + rh * l.row;
  const boxH = Math.min(rh * 2.2, rh * 3 - 2);
  const y0 = top + (rh * 3 - boxH) / 2;
  const gap = 9;
  const avail = A4.width - s.margin * 2;
  const boxW = Math.min(48, (avail - gap * (n - 1)) / n);
  const start = s.margin + (avail - (n * boxW + gap * (n - 1))) / 2;
  const size = sizeFor(s, "body");
  boxes.forEach((t, i) => {
    const x0 = start + i * (boxW + gap),
      x1 = x0 + boxW,
      y1 = y0 + boxH;
    const k = seed * 50 + i * 6;
    wobblyLine(c, x0 - 0.8, y0, x1 + 0.6, y0 + 0.2, m, k, amp, lw);
    wobblyLine(c, x1, y0 - 0.6, x1 - 0.2, y1 + 0.7, m, k + 1, amp, lw);
    wobblyLine(c, x1 + 0.5, y1, x0 - 0.4, y1 - 0.2, m, k + 2, amp, lw);
    wobblyLine(c, x0, y1 + 0.6, x0 + 0.2, y0 - 0.7, m, k + 3, amp, lw);
    const f = fitText(hand, t, size, boxW - 4);
    hand.draw(
      c,
      t,
      x0 + (boxW - f.w) / 2,
      y0 + boxH / 2 + f.size * 0.25,
      f.size,
      false,
      m,
      k + 4,
      amp,
      PENS[s.pen].weight,
    );
    if (i < n - 1) {
      const ay = y0 + boxH / 2,
        ax0 = x1 + 1.2,
        ax1 = x1 + gap - 1.2;
      wobblyLine(c, ax0, ay, ax1, ay + 0.2, m, k + 5, amp, lw);
      wobblyLine(c, ax1, ay + 0.2, ax1 - 2.2, ay - 1.4, m, k + 6, amp * 0.5, lw);
      wobblyLine(c, ax1, ay + 0.2, ax1 - 2.2, ay + 1.7, m, k + 7, amp * 0.5, lw);
    }
  });
}

/** Make the page look like a phone photo of paper lying on a desk. */
function toPhoto(page: HTMLCanvasElement, out: HTMLCanvasElement, m: number, pageNo: number) {
  out.width = Math.round(page.width * 1.1);
  out.height = Math.round(page.height * 1.1);
  const ctx = out.getContext("2d")!;
  const W = out.width,
    H = out.height;
  const desk = ctx.createLinearGradient(0, 0, W, H);
  desk.addColorStop(0, "#7a6150");
  desk.addColorStop(1, "#43342a");
  ctx.fillStyle = desk;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = ctx.createPattern(noiseTile("grey"), "repeat")!;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate((hash(pageNo, 500) - 0.5) * 0.04);
  ctx.transform(1, 0.004, -0.006 + (hash(pageNo, 501) - 0.5) * 0.006, 1, 0, 0);
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = m * 6;
  ctx.shadowOffsetX = m * 1.5;
  ctx.shadowOffsetY = m * 3;
  const pw = page.width * 0.96,
    ph = page.height * 0.96;
  ctx.filter = "blur(0.5px)";
  ctx.drawImage(page, -pw / 2, -ph / 2, pw, ph);
  ctx.restore();

  // uneven room light and a soft vignette, like a phone camera
  const light = ctx.createLinearGradient(0, 0, W, H);
  light.addColorStop(0, "rgba(255,250,235,0.10)");
  light.addColorStop(0.55, "rgba(0,0,0,0)");
  light.addColorStop(1, "rgba(0,0,0,0.22)");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, W, H);
  const v = ctx.createRadialGradient(
    W / 2,
    H / 2,
    Math.min(W, H) * 0.45,
    W / 2,
    H / 2,
    Math.max(W, H) * 0.75,
  );
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.25)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

// ---------- export ----------
async function renderAll(text: string, s: DocSettings, watermark: boolean) {
  const { fontOk, hand } = await prepare(s);
  const pages = layoutWithCanvas(text, s, hand);
  const canvases = pages.map((lines, i) => {
    const c = document.createElement("canvas");
    renderPage(c, lines, s, i + 1, pages.length, 9, { hand, watermark }); // ~230 dpi
    return c;
  });
  return { canvases, fontOk };
}

export async function exportPdf(
  text: string,
  s: DocSettings,
  opts: { watermark?: boolean; filename?: string } = {},
) {
  const { jsPDF } = await import("jspdf");
  const { canvases, fontOk } = await renderAll(text, s, !!opts.watermark);
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
  canvases.forEach((c, i) => {
    if (i > 0) pdf.addPage("a4", "portrait");
    pdf.addImage(c.toDataURL("image/jpeg", 0.9), "JPEG", 0, 0, A4.width, A4.height);
  });
  pdf.save(opts.filename ?? "writestyle-assignment.pdf");
  return { pages: canvases.length, fontOk };
}

/** One JPG per page, e.g. for WhatsApp or an LMS upload. */
export async function exportImages(
  text: string,
  s: DocSettings,
  opts: { watermark?: boolean } = {},
) {
  const { canvases, fontOk } = await renderAll(text, s, !!opts.watermark);
  for (let i = 0; i < canvases.length; i++) {
    const blob = await new Promise<Blob | null>((r) => canvases[i]!.toBlob(r, "image/jpeg", 0.9));
    if (!blob) continue;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `writestyle-page-${i + 1}.jpg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    await new Promise((r) => setTimeout(r, 400));
  }
  return { pages: canvases.length, fontOk };
}

/** Small preview of the student's own handwriting (used on the "My handwriting" page). */
export function drawSample(
  canvas: HTMLCanvasElement,
  hand: LoadedHand,
  text: string,
  ink: InkId = "blue",
) {
  const m = 4;
  canvas.width = 190 * m;
  canvas.height = 40 * m;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fcfcfa";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const ink2 = document.createElement("canvas");
  ink2.width = canvas.width;
  ink2.height = canvas.height;
  const lc = ink2.getContext("2d")!;
  const s: DocSettings = { ...DEFAULT_SETTINGS, font: "mine", ink };
  const H = handFor(s, hand);
  const size = sizeFor(s, "body");
  let x = 5,
    y = 14,
    i = 0;
  for (const w of text.split(" ")) {
    const ww = H.measure(w, size, false);
    if (x + ww > 185) {
      x = 5;
      y += 13;
    }
    H.draw(lc, w, x, y, size, false, m, 77 + i++, 0.6, 0);
    x += ww + H.measure(" ", size, false);
  }
  // glyphs are black masks: tint them with the ink colour
  lc.globalCompositeOperation = "source-in";
  lc.fillStyle = inkColor(ink);
  lc.fillRect(0, 0, ink2.width, ink2.height);
  ctx.drawImage(ink2, 0, 0);
}

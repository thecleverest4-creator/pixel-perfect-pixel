// Pure layout engine shared by the live preview and PDF export (units: mm).
export const A4 = { width: 210, height: 297 };
export const PT_TO_MM = 0.3528;

export type LineKind = "body" | "heading" | "blank" | "table" | "flow";

/** One word with its inline style. */
export interface Word {
  text: string;
  marker?: boolean; // **word**
  highlight?: boolean; // ==word==
  underline?: boolean; // __word__
  strike?: boolean; // a written "mistake" that is crossed out
}

export interface LaidLine {
  text: string;
  x: number; // mm from left page edge
  row: number; // row index on page
  kind: LineKind;
  words: Word[];
  span?: number; // rows used (flow diagrams use 3)
  cells?: string[]; // table cells
  colX?: number[]; // table column edges in mm (length = cells + 1)
  tableFirst?: boolean;
  boxes?: string[]; // flow diagram steps
}

export interface LayoutOptions {
  fontSize: number; // pt
  lineSpacing: number; // multiplier
  margin: number; // mm (all sides)
  mistakes?: number; // 0..1, how often a word is miswritten and crossed out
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

/** Deterministic pseudo-random value in [0, 1), so preview and PDF always match. */
export function hash(a: number, b: number) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Split a line into words, keeping **marker**, ==highlight== and __underline__ styles. */
export function parseInline(line: string): Word[] {
  const out: Word[] = [];
  const re = /\*\*(.+?)\*\*|==(.+?)==|__(.+?)__/g;
  let last = 0;
  const push = (s: string, style: Omit<Word, "text">) => {
    for (const t of s.split(/\s+/)) if (t) out.push({ text: t, ...style });
  };
  for (let m = re.exec(line); m; m = re.exec(line)) {
    push(line.slice(last, m.index), {});
    if (m[1] !== undefined) push(m[1], { marker: true });
    else if (m[2] !== undefined) push(m[2], { highlight: true });
    else if (m[3] !== undefined) push(m[3], { underline: true });
    last = m.index + m[0].length;
  }
  push(line.slice(last), {});
  return out;
}

const WRONG = "aeiounrst";
function addMistakes(words: Word[], rate: number, counter: { n: number }): Word[] {
  if (!rate) return words;
  const out: Word[] = [];
  for (const w of words) {
    const n = counter.n++;
    const plain = !w.marker && !w.highlight && /^[A-Za-z]{5,}[.,;:]?$/.test(w.text);
    if (plain && hash(n, 991) < rate * 0.06) {
      const letters = w.text.replace(/[.,;:]$/, "");
      const cut = 2 + Math.floor(hash(n, 992) * (letters.length - 3));
      let bad = WRONG[Math.floor(hash(n, 993) * WRONG.length)];
      if (bad === letters[cut]) bad = "e" === bad ? "a" : "e";
      out.push({ text: letters.slice(0, cut) + bad, strike: true });
    }
    out.push(w);
  }
  return out;
}

function lineWidth(ws: Word[], kind: LineKind, measure: Measure) {
  if (!ws.length) return 0;
  return ws.reduce((a, w) => a + measure(w.text, kind), 0) + measure(" ", kind) * (ws.length - 1);
}

function wrapWords(words: Word[], maxW: number, kind: LineKind, measure: Measure): Word[][] {
  const out: Word[][] = [];
  let cur: Word[] = [];
  for (const word of words) {
    if (lineWidth([...cur, word], kind, measure) <= maxW) {
      cur.push(word);
      continue;
    }
    if (cur.length) out.push(cur);
    cur = [];
    // break very long words by characters
    if (measure(word.text, kind) > maxW) {
      let chunk = "";
      for (const ch of word.text) {
        if (measure(chunk + ch, kind) > maxW && chunk) {
          out.push([{ ...word, text: chunk }]);
          chunk = ch;
        } else chunk += ch;
      }
      cur = [{ ...word, text: chunk }];
    } else cur = [word];
  }
  if (cur.length) out.push(cur);
  return out.length ? out : [[]];
}

const joinText = (ws: Word[]) => ws.map((w) => w.text).join(" ");
const TABLE_ROW = /^\s*\|.*\|\s*$/;
const TABLE_SEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

type Flat = Omit<LaidLine, "row">;

export function layoutDocument(text: string, o: LayoutOptions, measure: Measure): LaidLine[][] {
  const maxW = A4.width - o.margin * 2;
  const flat: Flat[] = [];
  const src = text.replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n");
  const counter = { n: 0 };
  const rate = o.mistakes ?? 0;

  for (let i = 0; i < src.length; i++) {
    const line = src[i]!.trimEnd();
    if (!line.trim()) {
      flat.push({ text: "", x: o.margin, kind: "blank", words: [] });
      continue;
    }

    // Tables: consecutive lines like | a | b |
    if (TABLE_ROW.test(line)) {
      const rows: string[][] = [];
      while (i < src.length && TABLE_ROW.test(src[i]!.trimEnd())) {
        const r = src[i]!.trim();
        if (!TABLE_SEP.test(r))
          rows.push(
            r
              .replace(/^\|/, "")
              .replace(/\|$/, "")
              .split("|")
              .map((c) => c.trim()),
          );
        i++;
      }
      i--;
      const cols = Math.max(...rows.map((r) => r.length));
      const widths = Array.from({ length: cols }, (_, c) =>
        Math.max(12, ...rows.map((r) => measure(r[c] ?? "", "body") + 5)),
      );
      const total = widths.reduce((a, b) => a + b, 0);
      const k = total > maxW ? maxW / total : 1;
      const colX = [o.margin];
      widths.forEach((w) => colX.push(colX[colX.length - 1]! + w * k));
      rows.forEach((r, ri) =>
        flat.push({
          text: r.join(" | "),
          x: o.margin,
          kind: "table",
          words: [],
          cells: Array.from({ length: cols }, (_, c) => r[c] ?? ""),
          colX,
          tableFirst: ri === 0,
        }),
      );
      continue;
    }

    // Flow diagram: >> Input -> Process -> Output
    const flow = line.match(/^\s*>>\s*(.+)$/);
    if (flow) {
      const boxes = flow[1]!.split(/\s*->\s*/).filter(Boolean);
      flat.push({ text: boxes.join(" -> "), x: o.margin, kind: "flow", words: [], boxes, span: 3 });
      continue;
    }

    const h = line.match(/^#{1,6}\s+(.*)$/);
    if (h) {
      for (const ws of wrapWords(parseInline(h[1]!), maxW, "heading", measure))
        flat.push({ text: joinText(ws), x: o.margin, kind: "heading", words: ws });
      continue;
    }
    const list = line.match(/^(\s*)([-*•]|\d+[.)])\s+(.*)$/);
    if (list) {
      const indent = 6 + Math.min(list[1]!.length, 8) * 1.5;
      const marker = /^\d/.test(list[2]!) ? list[2]! : "•";
      const markerW = measure(marker + " ", "body");
      const inner = wrapWords(
        addMistakes(parseInline(list[3]!), rate, counter),
        maxW - indent - markerW,
        "body",
        measure,
      );
      inner.forEach((ws, j) =>
        flat.push(
          j === 0
            ? {
                text: joinText([{ text: marker }, ...ws]),
                x: o.margin + indent,
                kind: "body",
                words: [{ text: marker }, ...ws],
              }
            : { text: joinText(ws), x: o.margin + indent + markerW, kind: "body", words: ws },
        ),
      );
      continue;
    }
    for (const ws of wrapWords(
      addMistakes(parseInline(line.trim()), rate, counter),
      maxW,
      "body",
      measure,
    ))
      flat.push({ text: joinText(ws), x: o.margin, kind: "body", words: ws });
  }

  // trim trailing blanks
  while (flat.length && flat[flat.length - 1]!.kind === "blank") flat.pop();

  const perPage = rowsPerPage(o);
  const pages: LaidLine[][] = [];
  let page: LaidLine[] = [];
  let row = 0;
  for (const l of flat) {
    const span = Math.min(l.span ?? 1, perPage);
    if (row + span > perPage) {
      pages.push(page);
      page = [];
      row = 0;
    }
    if (row === 0 && l.kind === "blank") continue; // no blank lines at page top
    const placed: LaidLine = { ...l, row };
    if (row === 0 && l.kind === "table") placed.tableFirst = true; // table continues on a new page
    page.push(placed);
    row += span;
  }
  pages.push(page);
  return pages;
}

export function countStats(text: string) {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  return { words, chars: text.length };
}

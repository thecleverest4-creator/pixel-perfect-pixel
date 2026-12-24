import { describe, expect, it } from "vitest";
import { layoutDocument, rowsPerPage, countStats } from "./layout";

const measure = (t: string) => t.length * 2; // 2mm per char
const opts = { fontSize: 14, lineSpacing: 1.6, margin: 20 };

describe("layout", () => {
  it("wraps lines within the page width", () => {
    const pages = layoutDocument("word ".repeat(200), opts, measure);
    for (const l of pages.flat()) expect(measure(l.text)).toBeLessThanOrEqual(170);
  });
  it("flows long text onto multiple pages without exceeding rows", () => {
    const pages = layoutDocument("line\n".repeat(200), opts, measure);
    expect(pages.length).toBeGreaterThan(1);
    for (const p of pages) expect(p.length).toBeLessThanOrEqual(rowsPerPage(opts));
  });
  it("detects headings and lists", () => {
    const p = layoutDocument("# Title\n- item\n1. first", opts, measure)[0]!;
    expect(p[0]!.kind).toBe("heading");
    expect(p[0]!.text).toBe("Title");
    expect(p[1]!.text).toBe("• item");
    expect(p[2]!.text).toBe("1. first");
  });
  it("keeps inline styles", () => {
    const p = layoutDocument("A **bold** ==hi== __u__ word", opts, measure)[0]!;
    const w = p[0]!.words;
    expect(w.map((x) => x.text)).toEqual(["A", "bold", "hi", "u", "word"]);
    expect(w[1]!.marker && w[2]!.highlight && w[3]!.underline).toBe(true);
  });
  it("lays out tables and flow diagrams", () => {
    const p = layoutDocument("| a | b |\n|---|---|\n| 1 | 2 |\n>> X -> Y", opts, measure)[0]!;
    expect(p.filter((l) => l.kind === "table").map((l) => l.cells)).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
    const flow = p.find((l) => l.kind === "flow")!;
    expect(flow.boxes).toEqual(["X", "Y"]);
    expect(flow.span).toBe(3);
  });
  it("adds crossed-out mistakes only when asked", () => {
    const text = "Assignment ".repeat(300);
    const none = layoutDocument(text, opts, measure)
      .flat()
      .flatMap((l) => l.words);
    const some = layoutDocument(text, { ...opts, mistakes: 1 }, measure)
      .flat()
      .flatMap((l) => l.words);
    expect(none.some((w) => w.strike)).toBe(false);
    expect(some.some((w) => w.strike)).toBe(true);
  });
  it("counts words and characters", () => {
    expect(countStats("hello big world")).toEqual({ words: 3, chars: 15 });
  });
});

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
    const [p] = layoutDocument("# Title\n- item\n1. first", opts, measure);
    expect(p[0].kind).toBe("heading");
    expect(p[0].text).toBe("Title");
    expect(p[1].text).toBe("• item");
    expect(p[2].text).toBe("1. first");
  });
  it("counts words and characters", () => {
    expect(countStats("hello big world")).toEqual({ words: 3, chars: 15 });
  });
});

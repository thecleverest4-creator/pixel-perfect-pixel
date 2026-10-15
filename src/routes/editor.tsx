import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Eraser, FileText, Loader2, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/SiteChrome";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { countStats } from "@/lib/handwriting/layout";
import {
  DEFAULT_SETTINGS, FONTS, INKS, ensureFont, exportPdf, layoutWithCanvas, renderPage,
  type DocSettings, type PaperId,
} from "@/lib/handwriting/render";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/editor")({
  head: () => ({
    meta: [
      { title: "Editor — WriteStyle AI" },
      { name: "description", content: "Write or paste your text, style it as handwriting and download an A4 PDF." },
      { property: "og:title", content: "Document Editor — WriteStyle AI" },
      { property: "og:description", content: "Live handwriting-style preview with real PDF export." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Editor,
});

const SAMPLE = `# Climate Change and Coastal Cities

Rising sea levels pose a significant threat to coastal cities around the world. As global temperatures increase, glaciers melt and ocean water expands, pushing tides further inland.

## Key impacts
- Flooding of low-lying neighbourhoods
- Saltwater intrusion into drinking water
- Damage to roads, ports & power lines

## Possible responses
1. Building sea walls and storm barriers
2. Restoring wetlands and mangroves
3. Planning managed retreat where needed

In conclusion, cities must combine engineering with nature-based solutions — and act soon. Costs today (≈ €1bn) are far lower than tomorrow's.`;

function Editor() {
  const [text, setText] = useState("");
  const [s, setS] = useState<DocSettings>(DEFAULT_SETTINGS);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [zoom, setZoom] = useState(1);
  const [busy, setBusy] = useState(false);
  const [fontsReady, setFontsReady] = useState(0);
  const stats = countStats(text);
  const set = <K extends keyof DocSettings>(k: K, v: DocSettings[K]) => setS((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    Promise.all(FONTS.map((f) => ensureFont(f.id))).then(() => setFontsReady((n) => n + 1));
  }, []);

  const download = async () => {
    if (!text.trim()) return toast.error("Please add some text before downloading.");
    setBusy(true);
    try {
      const r = await exportPdf(text, s);
      if (!r.fontOk) toast.warning("The handwriting font couldn't load, so a fallback font was used.");
      toast.success(`PDF downloaded (${r.pages} page${r.pages > 1 ? "s" : ""}).`);
    } catch (e) {
      console.error(e);
      toast.error("Sorry, the PDF couldn't be created. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-desk lg:h-screen">
      <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-4">
        <Logo />
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => { setS(DEFAULT_SETTINGS); setZoom(1); toast("Formatting reset."); }}>
            <RotateCcw /> <span className="hidden sm:inline">Reset</span>
          </Button>
          <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setTab("preview")}>Preview</Button>
          <Button size="sm" onClick={download} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : <Download />} Download PDF
          </Button>
        </div>
      </header>

      <div className="flex border-b border-border bg-background lg:hidden" role="tablist">
        {(["edit", "preview"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={cn("flex-1 py-3 text-sm font-semibold capitalize", tab === t ? "border-b-2 border-primary text-primary" : "text-muted-foreground")}>
            {t}
          </button>
        ))}
      </div>

      <div className="grid flex-1 lg:min-h-0 lg:grid-cols-[300px_minmax(0,1fr)_minmax(0,1.1fr)]">
        <aside className={cn("space-y-6 overflow-y-auto border-r border-border bg-background p-5", tab !== "edit" && "hidden lg:block")}>
          <section>
            <h2 className="mb-3 text-sm font-semibold">Handwriting style</h2>
            <div className="grid gap-2">
              {FONTS.map((f) => (
                <button key={f.id} onClick={() => set("font", f.id)} aria-pressed={s.font === f.id}
                  className={cn("rounded-xl border px-3 py-2 text-left transition", s.font === f.id ? "border-primary bg-accent" : "border-border hover:bg-muted")}>
                  <span className="block text-xl leading-tight" style={{ fontFamily: `"${f.family}"` }}>The quick brown fox</span>
                  <span className="text-xs text-muted-foreground">{f.label}</span>
                </button>
              ))}
            </div>
          </section>
          <section>
            <h2 className="mb-3 text-sm font-semibold">Ink colour</h2>
            <div className="flex gap-2">
              {INKS.map((i) => (
                <button key={i.id} onClick={() => set("ink", i.id)} aria-pressed={s.ink === i.id}
                  className={cn("flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs", s.ink === i.id ? "border-primary bg-accent" : "border-border")}>
                  <span className="size-3 rounded-full" style={{ background: i.color }} /> {i.label}
                </button>
              ))}
            </div>
          </section>
          <section>
            <h2 className="mb-3 text-sm font-semibold">Paper (A4)</h2>
            <div className="grid grid-cols-3 gap-2">
              {(["ruled", "plain", "grid"] as PaperId[]).map((p) => (
                <button key={p} onClick={() => set("paper", p)} aria-pressed={s.paper === p}
                  className={cn("rounded-lg border py-2 text-xs font-medium capitalize", s.paper === p ? "border-primary bg-accent text-accent-foreground" : "border-border")}>
                  {p}
                </button>
              ))}
            </div>
          </section>
          <Range label="Font size" value={s.fontSize} unit="pt" min={9} max={24} step={1} onChange={(v) => set("fontSize", v)} />
          <Range label="Line spacing" value={s.lineSpacing} unit="×" min={1.3} max={2.5} step={0.1} onChange={(v) => set("lineSpacing", v)} />
          <Range label="Margins" value={s.margin} unit="mm" min={10} max={35} step={1} onChange={(v) => set("margin", v)} />
        </aside>

        <section className={cn("flex flex-col p-4 lg:min-h-0", tab !== "edit" && "hidden lg:flex")}>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="doc-text" className="text-sm font-semibold">Your text</Label>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setText(SAMPLE)}><FileText /> Sample</Button>
              <Button variant="outline" size="sm" onClick={() => setText("")} disabled={!text}><Eraser /> Clear</Button>
            </div>
          </div>
          <textarea id="doc-text" value={text} onChange={(e) => setText(e.target.value)}
            placeholder={"Paste or type your assignment here…\n\nTip: start a line with # for a heading, - for a bullet, 1. for a numbered item."}
            className="min-h-[50vh] flex-1 resize-none rounded-2xl border border-input bg-card p-4 text-[15px] leading-relaxed shadow-soft outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">{stats.words} words · {stats.chars} characters</p>
        </section>

        <section className={cn("flex flex-col border-l border-border lg:min-h-0", tab !== "preview" && "hidden lg:flex")}>
          <div className="flex items-center justify-between border-b border-border bg-background px-4 py-2">
            <span className="text-sm font-semibold">Live preview</span>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}><ZoomOut /></Button>
              <span className="w-12 text-center text-xs tabular-nums">{Math.round(zoom * 100)}%</span>
              <Button variant="ghost" size="icon" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}><ZoomIn /></Button>
            </div>
          </div>
          <Preview text={text} s={s} zoom={zoom} fontsReady={fontsReady} />
        </section>
      </div>
    </div>
  );
}

function Range(p: { label: string; value: number; unit: string; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="mb-2 flex justify-between text-sm"><span className="font-semibold">{p.label}</span><span className="text-muted-foreground tabular-nums">{p.value}{p.unit}</span></div>
      <Slider aria-label={p.label} value={[p.value]} min={p.min} max={p.max} step={p.step} onValueChange={([v]) => p.onChange(v)} />
    </div>
  );
}

function Preview({ text, s, zoom, fontsReady }: { text: string; s: DocSettings; zoom: number; fontsReady: number }) {
  const [pages, setPages] = useState<ReturnType<typeof layoutWithCanvas>>([[]]);
  useEffect(() => {
    let alive = true;
    ensureFont(s.font).then(() => alive && setPages(layoutWithCanvas(text || " ", s)));
    return () => { alive = false; };
  }, [text, s, fontsReady]);
  const width = useMemo(() => 420 * zoom, [zoom]);
  return (
    <div className="flex-1 overflow-auto p-6">
      {!text.trim() && <p className="mb-4 text-center text-sm text-muted-foreground">Add text to see your pages here.</p>}
      <div className="flex flex-col items-center gap-6">
        {pages.map((lines, i) => (
          <PageCanvas key={i} lines={lines} s={s} n={i + 1} total={pages.length} width={width} />
        ))}
      </div>
    </div>
  );
}

function PageCanvas({ lines, s, n, total, width }: { lines: ReturnType<typeof layoutWithCanvas>[number]; s: DocSettings; n: number; total: number; width: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const dpr = window.devicePixelRatio || 1;
    renderPage(ref.current, lines, s, n, total, (width / 210) * dpr);
  }, [lines, s, n, total, width]);
  return <canvas ref={ref} aria-label={`Page ${n} of ${total}`} className="max-w-none bg-card shadow-page" style={{ width, aspectRatio: "210 / 297" }} />;
}

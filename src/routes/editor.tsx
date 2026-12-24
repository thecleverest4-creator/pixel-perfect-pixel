import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  Eraser,
  FileText,
  Image as ImageIcon,
  Loader2,
  Lock,
  RotateCcw,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/SiteChrome";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { countStats } from "@/lib/handwriting/layout";
import { hasHand, loadHand, type LoadedHand } from "@/lib/handwriting/myhand";
import {
  DEFAULT_SETTINGS,
  FONTS,
  INKS,
  PENS,
  ensureFont,
  exportImages,
  exportPdf,
  layoutWithCanvas,
  renderPage,
  type DocSettings,
  type InkId,
  type PaperId,
  type PenId,
  type ToneId,
} from "@/lib/handwriting/render";
import { isUnlocked, PAYMENT, redeem } from "@/lib/unlock";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/editor")({
  head: () => ({
    meta: [
      { title: "Editor — WriteStyle AI" },
      {
        name: "description",
        content:
          "Write or paste your text, style it as realistic handwriting and download an A4 PDF.",
      },
      { property: "og:title", content: "Document Editor — WriteStyle AI" },
      {
        property: "og:description",
        content: "Live handwriting preview with pens, markers, paper textures and real PDF export.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Editor,
});

const SAMPLE = `# Climate Change and Coastal Cities

Rising sea levels pose a **significant threat** to coastal cities around the world. As global temperatures increase, glaciers melt and ocean water expands, pushing tides further inland.

## Key impacts
- Flooding of ==low-lying neighbourhoods==
- Saltwater intrusion into drinking water
- Damage to roads, ports & power lines

## How flooding happens
>> Warming -> Ice melts -> Sea rises -> Flooding

## Possible responses
| Response | Cost | Time |
|---|---|---|
| Sea walls | High | 5 years |
| Mangroves | Low | 10 years |

In conclusion, cities must combine engineering with __nature-based solutions__ and act soon.`;

const TIPS: [string, string][] = [
  ["# Heading", "heading"],
  ["**word**", "marker"],
  ["==word==", "highlighter"],
  ["__word__", "underline"],
  ["- item / 1. item", "lists"],
  ["| a | b |", "table"],
  [">> A -> B -> C", "flow diagram"],
];

function Editor() {
  const [text, setText] = useState("");
  const [s, setS] = useState<DocSettings>(DEFAULT_SETTINGS);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [zoom, setZoom] = useState(1);
  const [busy, setBusy] = useState<"" | "pdf" | "jpg">("");
  const [fontsReady, setFontsReady] = useState(0);
  const [mine, setMine] = useState(false);
  const [hand, setHand] = useState<LoadedHand | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const stats = countStats(text);
  const set = <K extends keyof DocSettings>(k: K, v: DocSettings[K]) =>
    setS((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    Promise.all(FONTS.map((f) => ensureFont(f.id))).then(() => setFontsReady((n) => n + 1));
    setMine(hasHand());
    setUnlocked(isUnlocked());
  }, []);
  useEffect(() => {
    if (s.font === "mine") loadHand().then(setHand);
  }, [s.font]);

  const download = async (kind: "pdf" | "jpg") => {
    if (!text.trim()) {
      toast.error("Please add some text before downloading.");
      return;
    }
    setBusy(kind);
    try {
      const opts = { watermark: !unlocked };
      const r = kind === "pdf" ? await exportPdf(text, s, opts) : await exportImages(text, s, opts);
      if (!r.fontOk && s.font !== "mine")
        toast.warning("The handwriting font couldn't load, so a fallback font was used.");
      toast.success(
        `${kind === "pdf" ? "PDF" : "Images"} downloaded (${r.pages} page${r.pages > 1 ? "s" : ""}).`,
      );
      if (!unlocked)
        toast("Free version includes a watermark.", {
          action: { label: "Remove", onClick: () => setPayOpen(true) },
        });
    } catch (e) {
      console.error(e);
      toast.error("Sorry, the file couldn't be created. Please try again.");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-desk lg:h-screen">
      <header className="flex h-16 shrink-0 animate-fade-up items-center justify-between gap-2 border-b border-border bg-background/90 px-4 backdrop-blur">
        <Logo />
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setS(DEFAULT_SETTINGS);
              setZoom(1);
              toast("Formatting reset.");
            }}
          >
            <RotateCcw /> <span className="hidden sm:inline">Reset</span>
          </Button>
          {!unlocked && (
            <Button variant="outline" size="sm" onClick={() => setPayOpen(true)}>
              <Lock /> <span className="hidden sm:inline">Remove watermark</span>
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => download("jpg")} disabled={!!busy}>
            {busy === "jpg" ? <Loader2 className="animate-spin" /> : <ImageIcon />}{" "}
            <span className="hidden sm:inline">JPG</span>
          </Button>
          <Button
            size="sm"
            className="btn-shine transition hover:scale-[1.03]"
            onClick={() => download("pdf")}
            disabled={!!busy}
          >
            {busy === "pdf" ? <Loader2 className="animate-spin" /> : <Download />} PDF
          </Button>
        </div>
      </header>

      <div className="flex border-b border-border bg-background lg:hidden" role="tablist">
        {(["edit", "preview"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn(
              "flex-1 py-3 text-sm font-semibold capitalize",
              tab === t ? "border-b-2 border-primary text-primary" : "text-muted-foreground",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid flex-1 lg:min-h-0 lg:grid-cols-[320px_minmax(0,1fr)_minmax(0,1.1fr)]">
        <aside
          className={cn(
            "space-y-6 overflow-y-auto border-r border-border bg-background p-5",
            tab !== "edit" && "hidden lg:block",
          )}
        >
          <section>
            <h2 className="mb-3 text-sm font-semibold">Handwriting style</h2>
            <div className="grid gap-2">
              {mine ? (
                <button
                  onClick={() => set("font", "mine")}
                  aria-pressed={s.font === "mine"}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-left transition",
                    s.font === "mine" ? "border-primary bg-accent" : "border-border hover:bg-muted",
                  )}
                >
                  <span className="block text-sm font-semibold">My handwriting</span>
                  <span className="text-xs text-muted-foreground">
                    From your sample sheet ·{" "}
                    <Link to="/my-handwriting" className="underline">
                      update
                    </Link>
                  </span>
                </button>
              ) : (
                <Link
                  to="/my-handwriting"
                  className="flex items-center gap-2 rounded-xl border border-dashed border-primary/50 px-3 py-2 text-sm font-semibold text-primary hover:bg-accent"
                >
                  <Sparkles className="size-4" /> Use your own handwriting
                </Link>
              )}
              {FONTS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => set("font", f.id)}
                  aria-pressed={s.font === f.id}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-left transition",
                    s.font === f.id ? "border-primary bg-accent" : "border-border hover:bg-muted",
                  )}
                >
                  <span
                    className="block text-xl leading-tight"
                    style={{ fontFamily: `"${f.family}"` }}
                  >
                    The quick brown fox
                  </span>
                  <span className="text-xs text-muted-foreground">{f.label}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-sm font-semibold">Pen & ink</h2>
            <Choice
              label="Body text pen"
              value={s.pen}
              options={penOptions}
              onChange={(v) => set("pen", v)}
            />
            <InkChoice label="Body ink" value={s.ink} onChange={(v) => set("ink", v)} />
            <Choice
              label="Headings pen"
              value={s.headingPen}
              options={penOptions}
              onChange={(v) => set("headingPen", v)}
            />
            <InkChoice
              label="Headings & marker ink"
              value={s.headingInk}
              onChange={(v) => set("headingInk", v)}
            />
            <Toggle
              label="Underline headings"
              checked={s.underlineHeadings}
              onChange={(v) => set("underlineHeadings", v)}
            />
          </section>

          <section className="space-y-4">
            <h2 className="text-sm font-semibold">Realism</h2>
            <Range
              label="Natural variation"
              value={Math.round(s.realism * 100)}
              unit="%"
              min={0}
              max={100}
              step={5}
              onChange={(v) => set("realism", v / 100)}
            />
            <Range
              label="Crossed-out mistakes"
              value={Math.round(s.mistakes * 100)}
              unit="%"
              min={0}
              max={100}
              step={5}
              onChange={(v) => set("mistakes", v / 100)}
            />
            <Range
              label="Tiredness on later pages"
              value={Math.round(s.fatigue * 100)}
              unit="%"
              min={0}
              max={100}
              step={5}
              onChange={(v) => set("fatigue", v / 100)}
            />
          </section>

          <section className="space-y-4">
            <h2 className="text-sm font-semibold">Paper (A4)</h2>
            <Choice
              label="Lines"
              value={s.paper}
              options={
                [
                  ["ruled", "Ruled"],
                  ["plain", "Plain"],
                  ["grid", "Grid"],
                ] as [PaperId, string][]
              }
              onChange={(v) => set("paper", v)}
            />
            <Choice
              label="Paper colour"
              value={s.paperTone}
              options={
                [
                  ["white", "White"],
                  ["cream", "Cream"],
                  ["old", "Old"],
                ] as [ToneId, string][]
              }
              onChange={(v) => set("paperTone", v)}
            />
            <Toggle label="Paper texture" checked={s.texture} onChange={(v) => set("texture", v)} />
            <Toggle
              label="Mobile photo look"
              hint="Paper on a desk, with shadow and room light"
              checked={s.photoLook}
              onChange={(v) => set("photoLook", v)}
            />
          </section>

          <section className="space-y-4">
            <h2 className="text-sm font-semibold">Size & spacing</h2>
            <Range
              label="Text size"
              value={s.fontSize}
              unit="pt"
              min={9}
              max={24}
              step={1}
              onChange={(v) => set("fontSize", v)}
            />
            <Range
              label="Line spacing"
              value={s.lineSpacing}
              unit="×"
              min={1.3}
              max={2.5}
              step={0.1}
              onChange={(v) => set("lineSpacing", v)}
            />
            <Range
              label="Margins"
              value={s.margin}
              unit="mm"
              min={10}
              max={35}
              step={1}
              onChange={(v) => set("margin", v)}
            />
          </section>
        </aside>

        <section className={cn("flex flex-col p-4 lg:min-h-0", tab !== "edit" && "hidden lg:flex")}>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="doc-text" className="text-sm font-semibold">
              Your text
            </Label>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setText(SAMPLE)}>
                <FileText /> Sample
              </Button>
              <Button variant="outline" size="sm" onClick={() => setText("")} disabled={!text}>
                <Eraser /> Clear
              </Button>
            </div>
          </div>
          <textarea
            id="doc-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={"Paste or type your assignment here…"}
            className="min-h-[45vh] flex-1 resize-none rounded-2xl border border-input bg-card p-4 font-mono text-[14px] leading-relaxed shadow-soft outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
            {stats.words} words · {stats.chars} characters
          </p>
          <div className="mt-3 rounded-xl border border-border bg-background p-3">
            <p className="mb-2 text-xs font-semibold">How to format</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-3">
              {TIPS.map(([code, what]) => (
                <span key={code}>
                  <code className="rounded bg-muted px-1">{code}</code>{" "}
                  <span className="text-muted-foreground">{what}</span>
                </span>
              ))}
            </div>
          </div>
        </section>

        <section
          className={cn(
            "flex flex-col border-l border-border lg:min-h-0",
            tab !== "preview" && "hidden lg:flex",
          )}
        >
          <div className="flex items-center justify-between border-b border-border bg-background px-4 py-2">
            <span className="text-sm font-semibold">Live preview</span>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Zoom out"
                onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
              >
                <ZoomOut />
              </Button>
              <span className="w-12 text-center text-xs tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Zoom in"
                onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}
              >
                <ZoomIn />
              </Button>
            </div>
          </div>
          <Preview
            text={text}
            s={s}
            zoom={zoom}
            fontsReady={fontsReady}
            hand={s.font === "mine" ? hand : null}
            watermark={!unlocked}
          />
        </section>
      </div>

      <PayDialog
        open={payOpen}
        onOpenChange={setPayOpen}
        onUnlocked={() => {
          setUnlocked(true);
          setPayOpen(false);
        }}
      />
    </div>
  );
}

const penOptions = Object.entries(PENS).map(([id, p]) => [id, p.label]) as [PenId, string][];

function Choice<T extends string>(p: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-muted-foreground">{p.label}</p>
      <div className="flex flex-wrap gap-1.5">
        {p.options.map(([id, label]) => (
          <button
            key={id}
            onClick={() => p.onChange(id)}
            aria-pressed={p.value === id}
            className={cn(
              "rounded-lg border px-2.5 py-1.5 text-xs font-medium",
              p.value === id
                ? "border-primary bg-accent text-accent-foreground"
                : "border-border hover:bg-muted",
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function InkChoice(p: { label: string; value: InkId; onChange: (v: InkId) => void }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-muted-foreground">{p.label}</p>
      <div className="flex flex-wrap gap-1.5">
        {INKS.map((i) => (
          <button
            key={i.id}
            onClick={() => p.onChange(i.id)}
            aria-pressed={p.value === i.id}
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs",
              p.value === i.id ? "border-primary bg-accent" : "border-border",
            )}
          >
            <span className="size-3 rounded-full" style={{ background: i.color }} /> {i.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Toggle(p: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-3">
      <span>
        <span className="block text-sm">{p.label}</span>
        {p.hint && <span className="block text-xs text-muted-foreground">{p.hint}</span>}
      </span>
      <Switch checked={p.checked} onCheckedChange={p.onChange} aria-label={p.label} />
    </label>
  );
}

function Range(p: {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="mb-2 flex justify-between text-sm">
        <span>{p.label}</span>
        <span className="text-muted-foreground tabular-nums">
          {p.value}
          {p.unit}
        </span>
      </div>
      <Slider
        aria-label={p.label}
        value={[p.value]}
        min={p.min}
        max={p.max}
        step={p.step}
        onValueChange={([v]) => v !== undefined && p.onChange(v)}
      />
    </div>
  );
}

function PayDialog({
  open,
  onOpenChange,
  onUnlocked,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onUnlocked: () => void;
}) {
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const msg = encodeURIComponent(
    "Hi, I paid for WriteStyle AI (no watermark). Here is my receipt:",
  );
  const submit = async () => {
    setChecking(true);
    const ok = await redeem(code);
    setChecking(false);
    if (ok) {
      toast.success("Unlocked! Your downloads no longer have a watermark.");
      onUnlocked();
    } else toast.error("That code isn't valid. Please check it and try again.");
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove the watermark</DialogTitle>
          <DialogDescription>
            One-time payment of {PAYMENT.price}. Unlimited pages, no watermark.
          </DialogDescription>
        </DialogHeader>
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          <li>
            Send {PAYMENT.price} to <b>{PAYMENT.accountName}</b> — JazzCash{" "}
            <b>{PAYMENT.jazzcash}</b> or Easypaisa <b>{PAYMENT.easypaisa}</b>.
          </li>
          <li>
            Send the payment screenshot on{" "}
            <a
              className="font-semibold text-primary underline"
              href={`https://wa.me/${PAYMENT.whatsapp}?text=${msg}`}
              target="_blank"
              rel="noreferrer"
            >
              WhatsApp
            </a>
            .
          </li>
          <li>Enter the unlock code you receive:</li>
        </ol>
        <Input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="WS-XXXX-XXXX"
          aria-label="Unlock code"
        />
        <DialogFooter>
          <Button onClick={submit} disabled={!code.trim() || checking}>
            {checking && <Loader2 className="animate-spin" />} Unlock
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Preview({
  text,
  s,
  zoom,
  fontsReady,
  hand,
  watermark,
}: {
  text: string;
  s: DocSettings;
  zoom: number;
  fontsReady: number;
  hand: LoadedHand | null;
  watermark: boolean;
}) {
  const [pages, setPages] = useState<ReturnType<typeof layoutWithCanvas>>([[]]);
  useEffect(() => {
    let alive = true;
    ensureFont(s.font).then(() => alive && setPages(layoutWithCanvas(text || " ", s, hand)));
    return () => {
      alive = false;
    };
  }, [text, s, fontsReady, hand]);
  const width = useMemo(() => 420 * zoom, [zoom]);
  return (
    <div className="flex-1 overflow-auto p-6">
      {!text.trim() && (
        <p className="mb-4 text-center text-sm text-muted-foreground">
          Add text to see your pages here.
        </p>
      )}
      <div className="flex flex-col items-center gap-6">
        {pages.map((lines, i) => (
          <PageCanvas
            key={i}
            lines={lines}
            s={s}
            n={i + 1}
            total={pages.length}
            width={width}
            hand={hand}
            watermark={watermark}
          />
        ))}
      </div>
    </div>
  );
}

function PageCanvas({
  lines,
  s,
  n,
  total,
  width,
  hand,
  watermark,
}: {
  lines: ReturnType<typeof layoutWithCanvas>[number];
  s: DocSettings;
  n: number;
  total: number;
  width: number;
  hand: LoadedHand | null;
  watermark: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const dpr = window.devicePixelRatio || 1;
    renderPage(ref.current, lines, s, n, total, (width / 210) * dpr, { hand, watermark });
  }, [lines, s, n, total, width, hand, watermark]);
  return (
    <canvas
      ref={ref}
      aria-label={`Page ${n} of ${total}`}
      className="max-w-none animate-fade-up bg-card shadow-page"
      style={{ width, aspectRatio: "210 / 297" }}
    />
  );
}

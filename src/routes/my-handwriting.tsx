import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Camera, Download, Loader2, Trash2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Reveal, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { Button } from "@/components/ui/button";
import {
  clearHand,
  downloadTemplate,
  extractHand,
  glyphCount,
  loadHand,
  missingChars,
  readHand,
  saveHand,
  SHEET,
  type HandData,
} from "@/lib/handwriting/myhand";
import { drawSample } from "@/lib/handwriting/render";

export const Route = createFileRoute("/my-handwriting")({
  head: () => ({
    meta: [
      { title: "Use your own handwriting — WriteStyle AI" },
      {
        name: "description",
        content:
          "Fill in a sample sheet, take a photo, and write every assignment in your own handwriting.",
      },
      { property: "og:title", content: "Your own handwriting — WriteStyle AI" },
      {
        property: "og:description",
        content: "Turn a photo of your handwriting into a personal handwriting style.",
      },
    ],
  }),
  component: MyHandwriting,
});

type Pt = { x: number; y: number };
const CORNER_NAMES = ["Top left", "Top right", "Bottom right", "Bottom left"];
const SAMPLE_TEXT = "The quick brown fox jumps over the lazy dog. Assignment 1, 2026!";

/** Find the four black corner squares: the densest dark patch in each corner of the photo. */
function detectCorners(img: HTMLImageElement): Pt[] {
  const scale = 400 / Math.max(img.naturalWidth, img.naturalHeight);
  const w = Math.round(img.naturalWidth * scale),
    h = Math.round(img.naturalHeight * scale);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const cx = c.getContext("2d", { willReadFrequently: true })!;
  cx.drawImage(img, 0, 0, w, h);
  const d = cx.getImageData(0, 0, w, h).data;
  // integral image of "dark" pixels
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const dark = 0.3 * d[i]! + 0.59 * d[i + 1]! + 0.11 * d[i + 2]! < 90 ? 1 : 0;
      I[(y + 1) * (w + 1) + x + 1] =
        dark + I[y * (w + 1) + x + 1]! + I[(y + 1) * (w + 1) + x]! - I[y * (w + 1) + x]!;
    }
  const box = Math.max(4, Math.round(((Math.min(w, h) * SHEET.markerSize) / 210) * 0.9));
  const sum = (x: number, y: number) =>
    I[(y + box) * (w + 1) + x + box]! -
    I[y * (w + 1) + x + box]! -
    I[(y + box) * (w + 1) + x]! +
    I[y * (w + 1) + x]!;
  const regions = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
  const coarse = regions.map(([rx, ry]) => {
    const x0 = rx ? Math.round(w * 0.6) : 0,
      y0 = ry ? Math.round(h * 0.6) : 0;
    const x1 = rx ? w - box : Math.round(w * 0.4),
      y1 = ry ? h - box : Math.round(h * 0.4);
    let best = -1,
      bx = (x0 + x1) / 2,
      by = (y0 + y1) / 2;
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        // prefer the patch furthest into the corner when equally dark
        const v = sum(x, y) + (rx ? x : w - x) * 0.002 + (ry ? y : h - y) * 0.002;
        if (v > best) {
          best = v;
          bx = x;
          by = y;
        }
      }
    return { x: (bx + box / 2) / w, y: (by + box / 2) / h };
  });
  return coarse.map((p) => refine(img, p));
}

/** Sharpen a rough corner guess: centre of the dark square, measured on a larger copy of the photo. */
function refine(img: HTMLImageElement, p: Pt): Pt {
  const scale = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight));
  const W = img.naturalWidth * scale,
    H = img.naturalHeight * scale;
  const r = Math.max(6, Math.round((Math.min(W, H) * SHEET.markerSize) / 210));
  const cx = Math.round(p.x * W),
    cy = Math.round(p.y * H);
  const c = document.createElement("canvas");
  c.width = c.height = r * 2;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(
    img,
    (cx - r) / scale,
    (cy - r) / scale,
    (r * 2) / scale,
    (r * 2) / scale,
    0,
    0,
    r * 2,
    r * 2,
  );
  const d = x.getImageData(0, 0, r * 2, r * 2).data;
  let sx = 0,
    sy = 0,
    n = 0;
  for (let j = 0; j < r * 2; j++)
    for (let i = 0; i < r * 2; i++) {
      const k = (j * r * 2 + i) * 4;
      if (0.3 * d[k]! + 0.59 * d[k + 1]! + 0.11 * d[k + 2]! < 100) {
        sx += i;
        sy += j;
        n++;
      }
    }
  if (n < r) return p;
  return { x: (cx - r + sx / n) / W, y: (cy - r + sy / n) / H };
}

function MyHandwriting() {
  const [src, setSrc] = useState<string | null>(null);
  const [corners, setCorners] = useState<Pt[]>([]);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<HandData | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const sampleRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<number | null>(null);

  useEffect(() => setSaved(readHand()), []);
  useEffect(() => {
    if (!saved || !sampleRef.current) return;
    loadHand().then((h) => h && sampleRef.current && drawSample(sampleRef.current, h, SAMPLE_TEXT));
  }, [saved]);

  const onFile = (f?: File) => {
    if (!f) return;
    if (src) URL.revokeObjectURL(src);
    setSrc(URL.createObjectURL(f));
    setCorners([]);
  };

  const onPointer = (e: React.PointerEvent) => {
    if (drag.current === null || !boxRef.current) return;
    const r = boxRef.current.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    setCorners((cs) => cs.map((p, i) => (i === drag.current ? { x, y } : p)));
  };

  const create = async () => {
    const img = imgRef.current;
    if (!img || corners.length !== 4) return;
    setBusy(true);
    await new Promise((r) => setTimeout(r, 30));
    try {
      const pts = corners.map((p) => ({ x: p.x * img.naturalWidth, y: p.y * img.naturalHeight }));
      const hand = extractHand(img, pts);
      if (glyphCount(hand) < 20) {
        toast.error(
          "Only a few letters were found. Check that the 4 dots sit on the black squares and the photo is bright and sharp.",
        );
        return;
      }
      saveHand(hand);
      setSaved(hand);
      toast.success(`Your handwriting is ready: ${glyphCount(hand)} characters found.`);
    } catch (e) {
      console.error(e);
      toast.error(
        "Sorry, the photo couldn't be read. Try a brighter photo taken straight from above.",
      );
    } finally {
      setBusy(false);
    }
  };

  const missing = saved ? missingChars(saved) : [];

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-8 px-4 py-12">
        <div>
          <h1 className="animate-fade-up text-3xl font-bold sm:text-4xl">
            Use your <span className="text-brand">own handwriting</span>
          </h1>
          <p className="mt-3 text-muted-foreground">
            Write the alphabet once on our sample sheet, take a photo, and every assignment can be
            written in your own hand. Everything stays on your device — the photo is never uploaded.
          </p>
        </div>

        <Step n={1} title="Print and fill in the sample sheet">
          <p className="text-sm text-muted-foreground">
            Print the sheet (or copy the boxes onto plain paper). Write each letter in its box with
            the pen you normally use, sitting on the grey line.
          </p>
          <Button className="mt-4" onClick={() => downloadTemplate()}>
            <Download /> Download sample sheet (PDF)
          </Button>
        </Step>

        <Step n={2} title="Take a photo and upload it">
          <p className="text-sm text-muted-foreground">
            Lay the sheet flat in good light and take the photo from straight above, with all four
            black squares in view.
          </p>
          <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-muted">
            <Camera className="size-4" /> Choose photo
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => onFile(e.target.files?.[0])}
            />
          </label>

          {src && (
            <div className="mt-5">
              <p className="mb-2 text-sm">
                Drag the four dots onto the centres of the black squares
                {corners.length ? "" : " (finding them…)"}.
              </p>
              <div
                ref={boxRef}
                className="relative mx-auto max-w-md touch-none select-none"
                onPointerMove={onPointer}
                onPointerUp={() => (drag.current = null)}
                onPointerLeave={() => (drag.current = null)}
              >
                <img
                  ref={imgRef}
                  src={src}
                  alt="Your filled-in sample sheet"
                  className="w-full rounded-lg border border-border"
                  onLoad={(e) => setCorners(detectCorners(e.currentTarget))}
                />
                {corners.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`${CORNER_NAMES[i]} corner`}
                    onPointerDown={(e) => {
                      drag.current = i;
                      boxRef.current?.setPointerCapture(e.pointerId);
                    }}
                    className="absolute grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-primary text-[10px] font-bold text-primary-foreground shadow-lg"
                    style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              <Button className="mt-4" onClick={create} disabled={busy || corners.length !== 4}>
                {busy ? <Loader2 className="animate-spin" /> : <Wand2 />} Create my handwriting
              </Button>
            </div>
          )}
        </Step>

        <Step n={3} title="Check and use it">
          {saved ? (
            <>
              <canvas
                ref={sampleRef}
                className="w-full rounded-lg border border-border"
                aria-label="Sample of your handwriting"
              />
              <p className="mt-3 text-sm text-muted-foreground">
                {glyphCount(saved)} characters saved.
                {missing.length > 0 && (
                  <>
                    {" "}
                    Not found (a standard font is used for these):{" "}
                    <span className="font-mono">{missing.join(" ")}</span>
                  </>
                )}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  to="/editor"
                  className="inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  Open the editor
                </Link>
                <Button
                  variant="outline"
                  onClick={() => {
                    clearHand();
                    setSaved(null);
                    toast("Your handwriting was removed from this device.");
                  }}
                >
                  <Trash2 /> Delete my handwriting
                </Button>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                In the editor, choose “My handwriting” under Handwriting style.
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Your handwriting preview will appear here.
            </p>
          )}
        </Step>
      </main>
      <SiteFooter />
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <Reveal
      as="section"
      delay={n * 80}
      className="rounded-2xl border border-border bg-card p-6 shadow-soft"
    >
      <h2 className="flex items-center gap-3 text-lg font-semibold">
        <span className="grid size-8 place-items-center rounded-full bg-primary text-sm text-primary-foreground">
          {n}
        </span>
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </Reveal>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Camera,
  Check,
  ClipboardPaste,
  Download,
  Highlighter,
  Image as ImageIcon,
  PenTool,
  Sparkles,
  Table2,
  Wand2,
  FileText,
  Layers,
  Eye,
} from "lucide-react";
import { Reveal, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { PAYMENT } from "@/lib/unlock";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "WriteStyle AI — Realistic handwritten pages from your typed text" },
      {
        name: "description",
        content:
          "Turn typed text into realistic handwritten A4 pages — in a handwriting font or your own handwriting, with pens, markers, tables and diagrams.",
      },
      { property: "og:title", content: "WriteStyle AI — Realistic handwritten pages" },
      {
        property: "og:description",
        content: "Your own handwriting, pens and markers, paper textures and print-ready A4 PDFs.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const steps = [
  {
    icon: ClipboardPaste,
    title: "Paste your text",
    body: "Type or paste your work. Headings, lists, tables and diagrams are kept.",
  },
  {
    icon: PenTool,
    title: "Pick pen & paper",
    body: "A handwriting style or your own hand, ball pen or marker, ruled or plain paper.",
  },
  {
    icon: Download,
    title: "Download",
    body: "Get a print-ready A4 PDF, or JPG pages that look like a phone photo.",
  },
];

const features = [
  {
    icon: Camera,
    title: "Your own handwriting",
    body: "Fill in one sample sheet, snap a photo, and write in your own hand.",
  },
  {
    icon: PenTool,
    title: "Pens & markers",
    body: "Ball pen, gel, fountain pen, pencil and marker — separate for headings.",
  },
  {
    icon: Highlighter,
    title: "Highlight & underline",
    body: "Mark key words with a highlighter or a hand-drawn underline.",
  },
  {
    icon: Sparkles,
    title: "Natural variation",
    body: "Every letter is a little different, like real writing — even crossed-out slips.",
  },
  {
    icon: Table2,
    title: "Tables & diagrams",
    body: "Hand-drawn tables and flow diagrams from simple text.",
  },
  {
    icon: Layers,
    title: "Paper textures",
    body: "White, cream or old paper; ruled, plain or grid.",
  },
  {
    icon: ImageIcon,
    title: "Phone-photo look",
    body: "Pages that look photographed on a desk, ready to share.",
  },
  { icon: Eye, title: "Live preview", body: "Every A4 page updates as you type, with zoom." },
];

const faqs = [
  ["Do I need to install anything?", "No. WriteStyle runs in your browser on phone or laptop."],
  [
    "How does “my own handwriting” work?",
    "Download our sample sheet, write each letter once in its box, take a photo and upload it. Your letters are cut out on your device and used to write your pages. The photo is never uploaded.",
  ],
  [
    "Can I print the pages?",
    "Yes. Downloads are real A4 PDFs sized for printing, or JPG images if you prefer.",
  ],
  [
    "What does the free version include?",
    "Every feature. Downloads carry a light watermark until you upgrade.",
  ],
  [
    "How do I pay?",
    `A one-time payment of ${PAYMENT.price} via JazzCash or Easypaisa removes the watermark.`,
  ],
] as const;

const DEMO = [
  "The Water Cycle",
  "Water evaporates from oceans,",
  "rises, cools and condenses",
  "into clouds before falling",
  "again as rain or snow.",
];

function Index() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        {/* hero */}
        <section className="relative -mt-16 overflow-hidden bg-hero pt-16">
          <div
            className="pointer-events-none absolute -right-40 -top-40 size-[520px] rounded-full bg-primary/10 blur-3xl"
            aria-hidden
          />
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 py-20 md:grid-cols-[1.05fr_1fr] md:py-28">
            <div>
              <p className="inline-flex animate-fade-up items-center gap-2 rounded-full border border-primary/20 bg-background/70 px-3 py-1 text-xs font-semibold text-primary backdrop-blur">
                <Sparkles className="size-3.5" /> Now with your own handwriting
              </p>
              <h1 className="mt-5 animate-fade-up text-4xl font-bold leading-[1.08] sm:text-5xl lg:text-6xl [animation-delay:100ms]">
                Typed text in, <br />
                <span className="relative inline-block text-brand">
                  handwritten pages
                  <svg
                    className="absolute -bottom-3 left-0 w-full text-primary"
                    viewBox="0 0 300 14"
                    fill="none"
                    aria-hidden
                    preserveAspectRatio="none"
                  >
                    <path
                      className="animate-draw"
                      d="M3 9c60-6 140-8 294-2"
                      stroke="currentColor"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>{" "}
                out.
              </h1>
              <p className="mt-7 max-w-lg animate-fade-up text-lg text-muted-foreground [animation-delay:200ms]">
                Realistic A4 pages in a handwriting style — or your own — with pens, markers, tables
                and diagrams. Ready to print in seconds.
              </p>
              <div className="mt-9 flex animate-fade-up flex-wrap items-center gap-3 [animation-delay:300ms]">
                <Link
                  to="/editor"
                  className="group btn-shine inline-flex items-center gap-2 rounded-full px-7 py-3.5 font-semibold text-primary-foreground shadow-page transition hover:scale-[1.03]"
                >
                  Start writing free{" "}
                  <ArrowRight className="size-4 transition group-hover:translate-x-1" />
                </Link>
                <Link
                  to="/my-handwriting"
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-6 py-3.5 font-semibold backdrop-blur transition hover:border-primary hover:text-primary"
                >
                  <Camera className="size-4" /> Use my handwriting
                </Link>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-md" aria-hidden>
              <div className="absolute inset-0 translate-x-5 translate-y-4 rotate-6 rounded-lg bg-card/70 shadow-soft" />
              <div className="relative animate-float rounded-lg bg-card shadow-page [--r:-2deg]">
                <div
                  className="bg-ruled relative rounded-lg px-8 pb-10 pt-9"
                  style={{
                    fontFamily: "Caveat",
                    fontSize: 26,
                    lineHeight: "32px",
                    color: "oklch(0.42 0.16 262)",
                  }}
                >
                  <span className="absolute inset-y-0 left-6 w-px bg-destructive/40" />
                  {DEMO.map((l, i) => (
                    <p
                      key={l}
                      className={`animate-write pl-2 ${i === 0 ? "font-bold" : ""}`}
                      style={{ animationDelay: `${500 + i * 900}ms` }}
                    >
                      {i === 0 ? <span className="bg-[oklch(0.92_0.15_95/0.6)] px-1">{l}</span> : l}
                    </p>
                  ))}
                  <PenTool className="animate-pen absolute left-10 top-16 size-6 text-navy drop-shadow" />
                </div>
              </div>
              <Chip className="-top-5 left-2 [animation-delay:1s]" icon={Camera}>
                Your own handwriting
              </Chip>
              <Chip className="-right-4 top-1/2 [animation-delay:2s]" icon={Highlighter}>
                Pen, marker & highlighter
              </Chip>
              <Chip className="-bottom-5 left-10 [animation-delay:3s]" icon={FileText}>
                Print-ready A4 PDF
              </Chip>
            </div>
          </div>
        </section>

        {/* how */}
        <section id="how" className="scroll-mt-20 mx-auto max-w-6xl px-4 py-24">
          <Reveal className="text-center">
            <p className="font-hand text-2xl text-primary">three easy steps</p>
            <h2 className="mt-1 text-3xl font-bold sm:text-4xl">How it works</h2>
          </Reveal>
          <div className="relative mt-14 grid gap-6 md:grid-cols-3">
            <div
              className="absolute left-[16%] right-[16%] top-8 hidden border-t-2 border-dashed border-primary/25 md:block"
              aria-hidden
            />
            {steps.map((s, i) => (
              <Reveal key={s.title} delay={i * 150} className="relative text-center">
                <span className="relative mx-auto grid size-16 place-items-center rounded-2xl bg-brand text-primary-foreground shadow-page">
                  <s.icon className="size-7" />
                  <span className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-background text-xs font-bold text-primary shadow-soft">
                    {i + 1}
                  </span>
                </span>
                <h3 className="mt-5 text-xl font-semibold">{s.title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-muted-foreground">{s.body}</p>
              </Reveal>
            ))}
          </div>
        </section>

        {/* own handwriting */}
        <section className="bg-desk">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-24 md:grid-cols-2">
            <Reveal>
              <p className="font-hand text-2xl text-primary">the star feature</p>
              <h2 className="mt-1 text-3xl font-bold sm:text-4xl">Write in your own handwriting</h2>
              <p className="mt-4 text-muted-foreground">
                Fill in one sample sheet, take a photo, and WriteStyle learns your letters. Every
                page then looks like you wrote it — with the small differences real handwriting has.
              </p>
              <ul className="mt-6 space-y-3">
                {[
                  "Works with a phone photo",
                  "Letters are cut out on your device — the photo is never uploaded",
                  "Mix with markers, highlighter and tables",
                ].map((t) => (
                  <li key={t} className="flex gap-3">
                    <Check className="mt-0.5 size-5 shrink-0 text-primary" /> {t}
                  </li>
                ))}
              </ul>
              <Link
                to="/my-handwriting"
                className="group mt-8 inline-flex items-center gap-2 rounded-full bg-navy px-6 py-3 font-semibold text-navy-foreground transition hover:scale-[1.03]"
              >
                <Wand2 className="size-4" /> Set up my handwriting{" "}
                <ArrowRight className="size-4 transition group-hover:translate-x-1" />
              </Link>
            </Reveal>
            <Reveal delay={150} className="relative">
              <div className="grid grid-cols-6 gap-2 rounded-2xl bg-card p-5 shadow-page">
                {"abcdefghijklmnopqrstuvwx".split("").map((ch, i) => (
                  <div
                    key={ch}
                    className="lift grid aspect-[5/4] place-items-center rounded-md border border-border text-2xl text-[oklch(0.4_0.16_262)]"
                    style={{ fontFamily: "Caveat", transitionDelay: `${i * 20}ms` }}
                  >
                    {ch}
                  </div>
                ))}
              </div>
              <div
                className="absolute -bottom-6 -right-3 rotate-3 rounded-xl bg-card px-4 py-3 shadow-page"
                style={{ fontFamily: "Caveat", fontSize: 24, color: "oklch(0.4 0.16 262)" }}
              >
                …now in <u>your</u> hand ✓
              </div>
            </Reveal>
          </div>
        </section>

        {/* features */}
        <section id="features" className="scroll-mt-20 mx-auto max-w-6xl px-4 py-24">
          <Reveal className="text-center">
            <p className="font-hand text-2xl text-primary">looks real, not typed</p>
            <h2 className="mt-1 text-3xl font-bold sm:text-4xl">Everything you need</h2>
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f, i) => (
              <Reveal key={f.title} delay={(i % 4) * 100}>
                <div className="lift group h-full rounded-2xl border border-border bg-card p-6 shadow-soft">
                  <span className="grid size-11 place-items-center rounded-xl bg-accent text-primary transition group-hover:bg-brand group-hover:text-primary-foreground">
                    <f.icon className="size-5" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* pricing */}
        <section id="pricing" className="scroll-mt-20 bg-desk">
          <div className="mx-auto max-w-4xl px-4 py-24">
            <Reveal className="text-center">
              <p className="font-hand text-2xl text-primary">simple pricing</p>
              <h2 className="mt-1 text-3xl font-bold sm:text-4xl">Start free, upgrade once</h2>
            </Reveal>
            <div className="mt-12 grid gap-6 md:grid-cols-2">
              <Reveal>
                <Plan
                  name="Free"
                  price="Rs. 0"
                  note="forever"
                  items={[
                    "Every handwriting & pen option",
                    "Your own handwriting",
                    "PDF & JPG downloads",
                    "Light watermark on downloads",
                  ]}
                  cta="Start free"
                />
              </Reveal>
              <Reveal delay={150}>
                <Plan
                  featured
                  name="Pro"
                  price={PAYMENT.price}
                  note="one-time"
                  items={[
                    "Everything in Free",
                    "No watermark",
                    "Unlimited pages",
                    "Pay with JazzCash or Easypaisa",
                  ]}
                  cta="Get Pro"
                />
              </Reveal>
            </div>
          </div>
        </section>

        {/* faq */}
        <section id="faq" className="scroll-mt-20 mx-auto max-w-3xl px-4 py-24">
          <Reveal className="text-center">
            <h2 className="text-3xl font-bold sm:text-4xl">Questions</h2>
          </Reveal>
          <Reveal delay={100}>
            <Accordion type="single" collapsible className="mt-10">
              {faqs.map(([q, a]) => (
                <AccordionItem key={q} value={q}>
                  <AccordionTrigger className="text-left text-base">{q}</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">{a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Reveal>
        </section>

        {/* cta */}
        <section className="px-4 pb-24">
          <Reveal className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-navy px-8 py-16 text-center text-navy-foreground shadow-page">
            <div
              className="pointer-events-none absolute -left-20 -top-20 size-72 rounded-full bg-primary/40 blur-3xl"
              aria-hidden
            />
            <div
              className="pointer-events-none absolute -bottom-24 -right-10 size-72 rounded-full bg-[oklch(0.5_0.2_285/0.5)] blur-3xl"
              aria-hidden
            />
            <h2 className="relative text-3xl font-bold sm:text-4xl">
              Your next page is one paste away
            </h2>
            <p className="relative mx-auto mt-3 max-w-md text-navy-foreground/75">
              Open the editor, paste your text and watch it turn into handwriting.
            </p>
            <Link
              to="/editor"
              className="group relative mt-8 inline-flex items-center gap-2 rounded-full bg-background px-7 py-3.5 font-semibold text-navy transition hover:scale-[1.04]"
            >
              Start writing <ArrowRight className="size-4 transition group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function Chip({
  className,
  icon: Icon,
  children,
}: {
  className: string;
  icon: typeof Camera;
  children: string;
}) {
  return (
    <span
      className={`absolute hidden animate-float items-center gap-2 rounded-full border border-border bg-background/90 px-3 py-1.5 text-xs font-semibold shadow-soft backdrop-blur sm:inline-flex ${className}`}
    >
      <Icon className="size-3.5 text-primary" /> {children}
    </span>
  );
}

function Plan({
  name,
  price,
  note,
  items,
  cta,
  featured = false,
}: {
  name: string;
  price: string;
  note: string;
  items: string[];
  cta: string;
  featured?: boolean;
}) {
  return (
    <div
      className={`lift relative h-full rounded-3xl p-8 ${featured ? "bg-navy text-navy-foreground shadow-page" : "border border-border bg-card shadow-soft"}`}
    >
      {featured && (
        <span className="btn-shine absolute -top-3 right-6 rounded-full px-3 py-1 text-xs font-bold text-primary-foreground">
          Best value
        </span>
      )}
      <p className="font-semibold">{name}</p>
      <p className="mt-3 flex items-baseline gap-2">
        <span className="font-display text-4xl font-bold">{price}</span>
        <span className={featured ? "text-navy-foreground/70" : "text-muted-foreground"}>
          {note}
        </span>
      </p>
      <ul className="mt-6 space-y-3 text-sm">
        {items.map((t) => (
          <li key={t} className="flex gap-2">
            <Check
              className={`size-4 shrink-0 ${featured ? "text-[oklch(0.8_0.1_255)]" : "text-primary"}`}
            />{" "}
            {t}
          </li>
        ))}
      </ul>
      <Link
        to="/editor"
        className={`mt-8 inline-flex w-full justify-center rounded-full px-5 py-3 font-semibold transition hover:scale-[1.02] ${featured ? "bg-background text-navy" : "btn-shine text-primary-foreground"}`}
      >
        {cta}
      </Link>
    </div>
  );
}

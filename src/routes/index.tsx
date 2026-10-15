import { createFileRoute, Link } from "@tanstack/react-router";
import { ClipboardPaste, Download, Eye, FileText, Palette, PenTool, SlidersHorizontal } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "WriteStyle AI — Turn Your Text Into Handwriting-Style Documents" },
      { name: "description", content: "Format your assignment text in handwriting-style fonts on ruled, plain or grid paper and export printable A4 PDFs." },
      { property: "og:title", content: "WriteStyle AI — Handwriting-Style Documents" },
      { property: "og:description", content: "Customize handwriting fonts, ink and paper, preview live, and download A4 PDFs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const steps = [
  { icon: ClipboardPaste, title: "Paste your text", body: "Type or paste your own assignment. Headings, lists and paragraphs are kept." },
  { icon: Palette, title: "Choose a style", body: "Pick a handwriting font, ink colour, paper and spacing." },
  { icon: Download, title: "Download PDF", body: "Export a print-ready A4 PDF that matches the preview." },
];
const features = [
  { icon: PenTool, title: "Handwriting styles", body: "Five distinct, openly licensed handwriting fonts." },
  { icon: FileText, title: "Paper customization", body: "Ruled notebook, plain white or grid paper with adjustable margins." },
  { icon: Eye, title: "Live preview", body: "See every A4 page update instantly as you type, with zoom." },
  { icon: SlidersHorizontal, title: "PDF export", body: "Real multi-page A4 PDFs generated right in your browser." },
];

function Index() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="bg-hero">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 md:grid-cols-2 md:py-28">
            <div>
              <p className="mb-4 inline-block rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">For university students</p>
              <h1 className="text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">Turn Your Text Into Handwriting-Style Documents</h1>
              <p className="mt-5 max-w-lg text-lg text-muted-foreground">
                Customize fonts, ink and paper, watch the pages update live, and export printable A4 PDFs — no account needed.
              </p>
              <Link to="/editor" className="mt-8 inline-flex rounded-full bg-primary px-7 py-3.5 font-semibold text-primary-foreground shadow-soft hover:bg-primary/90">
                Create Your Document
              </Link>
            </div>
            <div className="relative mx-auto w-full max-w-sm rotate-2 rounded-md bg-card p-8 shadow-page" aria-hidden>
              <div className="space-y-[18px] border-l-2 border-destructive/30 pl-4" style={{ fontFamily: "Caveat", fontSize: 24, color: "var(--primary)" }}>
                <p className="font-bold">The Water Cycle</p>
                <p>Water evaporates from oceans,</p>
                <p>rises, cools and condenses</p>
                <p>into clouds before falling</p>
                <p>again as rain or snow.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20">
          <h2 className="text-center text-3xl font-bold">How it works</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <div key={s.title} className="rounded-2xl border border-border bg-card p-6 shadow-soft">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-accent text-primary"><s.icon className="size-5" /></span>
                  <span className="text-sm font-semibold text-muted-foreground">Step {i + 1}</span>
                </div>
                <h3 className="mt-4 text-xl font-semibold">{s.title}</h3>
                <p className="mt-2 text-muted-foreground">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-desk">
          <div className="mx-auto max-w-6xl px-4 py-20">
            <h2 className="text-center text-3xl font-bold">Everything you need</h2>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((f) => (
                <div key={f.title} className="rounded-2xl bg-card p-6 shadow-soft">
                  <f.icon className="size-6 text-primary" />
                  <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

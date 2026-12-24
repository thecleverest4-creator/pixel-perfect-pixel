import { Link } from "@tanstack/react-router";
import { PenLine } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link
      to="/"
      className={cn(
        "group flex items-center gap-2 font-semibold",
        light ? "text-navy-foreground" : "text-foreground",
      )}
    >
      <span className="grid size-9 place-items-center rounded-xl bg-brand text-primary-foreground shadow-soft transition group-hover:-rotate-6">
        <PenLine className="size-4" />
      </span>
      <span className="text-lg">
        WriteStyle <span className={light ? "text-[oklch(0.8_0.1_255)]" : "text-primary"}>AI</span>
      </span>
    </Link>
  );
}

const NAV = [
  { href: "/#how", label: "How it works" },
  { href: "/#features", label: "Features" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
];

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-all duration-300",
        scrolled
          ? "border-b border-border bg-background/80 shadow-soft backdrop-blur-lg"
          : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Logo />
        <nav className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex">
          {NAV.map((n) => (
            <a
              key={n.href}
              href={n.href}
              className="relative transition hover:text-foreground after:absolute after:-bottom-1 after:left-0 after:h-0.5 after:w-0 after:rounded after:bg-primary after:transition-all hover:after:w-full"
            >
              {n.label}
            </a>
          ))}
        </nav>
        <Link
          to="/editor"
          className="btn-shine rounded-full px-5 py-2 text-sm font-semibold text-primary-foreground shadow-soft transition hover:scale-[1.03]"
        >
          Start writing
        </Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const cols = [
    {
      title: "Product",
      links: [
        ["/editor", "Editor"],
        ["/my-handwriting", "Your own handwriting"],
        ["/#pricing", "Pricing"],
      ],
    },
    {
      title: "Company",
      links: [
        ["/about", "About"],
        ["/contact", "Contact"],
      ],
    },
    {
      title: "Legal",
      links: [
        ["/privacy", "Privacy Policy"],
        ["/terms", "Terms"],
      ],
    },
  ] as const;
  return (
    <footer className="bg-navy text-navy-foreground">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm text-navy-foreground/70">
            Neat, natural-looking handwritten pages from your typed text — made for students in
            Pakistan.
          </p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <p className="text-sm font-semibold">{c.title}</p>
            <ul className="mt-3 space-y-2 text-sm text-navy-foreground/70">
              {c.links.map(([href, label]) => (
                <li key={href}>
                  <a href={href} className="transition hover:text-navy-foreground">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-navy-foreground/60">
        © 2026 WriteStyle AI
      </div>
    </footer>
  );
}

/** Fades and slides its children in when they scroll into view. */
export function Reveal({
  children,
  className,
  delay = 0,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "section" | "li";
}) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<"ssr" | "hidden" | "shown">("ssr");
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return setState("shown");
    setState("hidden");
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setState("shown");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag
      ref={ref as never}
      style={{ transitionDelay: `${delay}ms` }}
      className={cn(
        "transition-all duration-700 ease-out",
        state === "hidden" && "translate-y-6 opacity-0",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

export function InfoPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <div className="bg-hero">
          <div className="mx-auto max-w-3xl px-4 pb-10 pt-16">
            <h1 className="animate-fade-up text-4xl font-bold sm:text-5xl">{title}</h1>
          </div>
        </div>
        <div className="mx-auto max-w-3xl animate-fade-up space-y-4 px-4 pb-20 leading-relaxed text-muted-foreground [animation-delay:150ms]">
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

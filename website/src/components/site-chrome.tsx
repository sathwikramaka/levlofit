"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Wordmark } from "./wordmark";

const links = [
  { href: "/#week", label: "Your week" },
  { href: "/#how", label: "How it checks" },
  { href: "/#food", label: "Indian food" },
  { href: "/#handbook", label: "Handbook" },
  { href: "/#faq", label: "FAQ" },
];

/** Header, mobile menu, theme toggle, back to top, and the one observer that marks a scene as seen (.is-in).
 * The header wears the colour of the scene it is over (data-tone). */
export function SiteChrome() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [tone, setTone] = useState("");
  const path = usePathname();

  // Keep utm_* from the landing URL for this visit, so the contact form can say which link brought someone in.
  useEffect(() => {
    try {
      const utm: Record<string, string> = {};
      new URLSearchParams(location.search).forEach((v, k) => {
        if (k.startsWith("utm_") && Object.keys(utm).length < 5) utm[k.slice(0, 20)] = v.slice(0, 100);
      });
      if (Object.keys(utm).length) sessionStorage.setItem("utm", JSON.stringify(utm));
    } catch {}
  }, []);

  useEffect(() => {
    // One observer for every [data-seen] scene; each plays once.
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }),
      { rootMargin: "0px 0px -10% 0px" },
    );
    document.querySelectorAll("[data-seen]").forEach((el) => io.observe(el));

    // The header takes the colour of the scene it is over: a thin strip at the top of the screen watches for one.
    const strip = new IntersectionObserver(
      (entries) => {
        const now = entries.find((e) => e.isIntersecting);
        setTone((t) => (now ? (now.target as HTMLElement).dataset.tone! : entries.some((e) => (e.target as HTMLElement).dataset.tone === t) ? "" : t));
      },
      { rootMargin: "-32px 0px -95% 0px" },
    );
    document.querySelectorAll("[data-tone]").forEach((el) => strip.observe(el));
    const onScroll = () => setScrolled(scrollY > 480);
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      io.disconnect();
      strip.disconnect();
      setTone("");
      removeEventListener("scroll", onScroll);
    };
  }, [path]); // re-observe on each page, since the header lives in the layout

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);

  // Reads the live colour scheme (saved choice or system), so no theme state is kept in React.
  const toggleTheme = () => {
    const next = getComputedStyle(document.documentElement).colorScheme !== "dark";
    document.documentElement.dataset.theme = next ? "dark" : "light";
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {}
  };

  return (
    <>
      <header className={`site-header fixed inset-x-0 top-0 z-40 ${tone && !open ? `scene-${tone}` : ""}`}>
        <nav aria-label="Main" className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-6 px-5 sm:px-8">
          <Link href="/" className="shrink-0">
            <Wordmark />
          </Link>
          <ul className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="inline-flex min-h-11 items-center px-3 text-[15px] font-medium underline-offset-[6px] hover:underline">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              className="press grid h-11 w-11 place-items-center rounded-full"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                {/* globals.css shows the sun in dark mode and the moon in light mode */}
                <g className="icon-sun">
                  <circle cx="12" cy="12" r="4.5" />
                  <path d="M12 2.5v2M12 19.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2.5 12h2M19.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
                </g>
                <path className="icon-moon" d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => dispatchEvent(new Event("open-search"))}
              aria-label="Search"
              className="press grid h-11 w-11 place-items-center rounded-full"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              className="relative grid h-11 w-11 place-items-center rounded-xl md:hidden"
            >
              <span className={`absolute h-[1.5px] w-5 bg-ink transition-transform duration-300 ease-spring ${open ? "rotate-45" : "-translate-y-[4px]"}`} />
              <span className={`absolute h-[1.5px] w-5 bg-ink transition-transform duration-300 ease-spring ${open ? "-rotate-45" : "translate-y-[4px]"}`} />
            </button>
          </div>
        </nav>
      </header>

      <div
        id="mobile-menu"
        className={`fixed inset-0 z-30 bg-bg transition-opacity duration-200 md:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
        aria-hidden={!open}
      >
        <ul className="flex h-full flex-col justify-center gap-2 px-8">
          {[...links, { href: "/privacy", label: "Privacy" }, { href: "/terms", label: "Terms" }].map((l, i) => (
            <li key={l.href} className="overflow-hidden">
              <a
                href={l.href}
                tabIndex={open ? 0 : -1}
                onClick={() => setOpen(false)}
                style={{ transitionDelay: open ? `${100 + i * 60}ms` : "0ms" }}
                className={`block py-2 font-display text-3xl font-bold tracking-[-0.03em] transition-[transform,opacity] duration-500 ease-spring ${open ? "translate-y-0 opacity-100" : "translate-y-12 opacity-0"}`}
              >
                {l.label}
              </a>
            </li>
          ))}
          <li>
            <button
              type="button"
              tabIndex={open ? 0 : -1}
              onClick={() => {
                setOpen(false);
                dispatchEvent(new Event("open-contact"));
              }}
              className="font-display block py-2 text-3xl font-bold tracking-[-0.03em]"
            >
              Contact
            </button>
          </li>
        </ul>
      </div>

      {path !== "/" && (
      <nav aria-label="Back to top">
      <a
        href="#"
        onClick={(e) => {
          e.preventDefault();
          scrollTo({ top: 0 });
        }}
        aria-label="Back to top"
        tabIndex={scrolled ? 0 : -1}
        className={`no-print fixed right-6 bottom-6 z-30 hidden h-12 w-12 sm:grid place-items-center rounded-full border border-line bg-surface text-ink transition-[transform,opacity] duration-300 ease-spring ${scrolled ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <path d="M12 19V5M6 11l6-6 6 6" />
        </svg>
      </a>
      </nav>
      )}
    </>
  );
}

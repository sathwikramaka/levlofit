"use client";

import { useEffect, useState } from "react";

/** A chapter's sections as a sticky contents list beside the text; the section being read is marked. */
export function ChapterToc({ sections }: { sections: { id: string; text: string }[] }) {
  const [active, setActive] = useState(sections[0]?.id);

  useEffect(() => {
    // The heading nearest the top third of the screen is the one being read.
    const io = new IntersectionObserver(
      (entries) => {
        const seen = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (seen[0]) setActive(seen[0].target.id);
      },
      { rootMargin: "0px 0px -66% 0px" },
    );
    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [sections]);

  if (sections.length < 2) return null;
  return (
    <nav aria-label="In this chapter" className="sticky top-28">
      <p className="font-mono text-[11px] tracking-[0.15em] text-muted uppercase">In this chapter</p>
      <ol className="mt-4 space-y-1 border-l border-line">
        {sections.map((s) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              aria-current={active === s.id ? "location" : undefined}
              className="-ml-px block border-l-2 border-transparent py-1.5 pl-4 text-[14px] leading-snug text-muted transition-colors duration-300 hover:text-ink aria-[current=location]:border-accent aria-[current=location]:font-semibold aria-[current=location]:text-ink"
            >
              {s.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

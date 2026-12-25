"use client";

import { useEffect, useState } from "react";

/** A chapter's sections as a sticky contents list beside the text; the section being read is marked. */
export function ChapterToc({ sections }: { sections: { id: string; text: string }[] }) {
  const [active, setActive] = useState(sections[0]?.id);

  useEffect(() => {
    // The last heading above the top third of the screen is the one being read, also after a jump back to the top.
    const io = new IntersectionObserver(
      () => {
        const above = sections.filter((s) => (document.getElementById(s.id)?.getBoundingClientRect().top ?? Infinity) < innerHeight * 0.34);
        setActive((above.at(-1) ?? sections[0]).id);
      },
      { rootMargin: "99999px 0px -66% 0px" },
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
      <p className="text-[14px] font-semibold text-muted">In this chapter</p>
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

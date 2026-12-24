"use client";

import Link from "next/link";
import { useState } from "react";

export type Spine = { slug: string; number: number; part: string; partTitle: string; title: string; minutes: number };

/** The Handbook as a shelf: one spine per chapter, as tall as it is long to read, in reading order. The spine under the
 * pointer or the keyboard steps out and shows its title; every one is a link. */
export function Shelf({ spines }: { spines: Spine[] }) {
  const [on, setOn] = useState(spines[1]);
  const parts = [...new Set(spines.map((s) => s.part))];
  return (
    <div data-seen className="shelf">
      <Link href={`/handbook/${on.slug}`} tabIndex={-1} className="block min-h-[7.5rem] sm:min-h-[9rem]">
        <span className="block max-w-[24ch] text-[clamp(26px,3.6vw,46px)] leading-[1.08] font-bold tracking-[-0.03em]">{on.title}</span>
        <span className="mt-3 block text-[16px] text-muted">
          Chapter {on.number}, {on.minutes} min to read
        </span>
      </Link>
      <div className="shelf-scroll">
        <ol className="shelf-row">
          {parts.map((p) => (
            <li key={p} className="grid content-end">
              <ol className="flex items-end gap-[3px]">
                {spines.filter((s) => s.part === p).map((s) => (
                  <li key={s.slug}>
                    <Link
                      href={`/handbook/${s.slug}`}
                      prefetch={false}
                      aria-label={s.title}
                      data-on={s.slug === on.slug}
                      onPointerEnter={() => setOn(s)}
                      onFocus={() => setOn(s)}
                      className="spine"
                      style={{ "--h": `${70 + Math.min(12, s.minutes) * 15}px`, "--n": s.number } as React.CSSProperties}
                    />
                  </li>
                ))}
              </ol>
              <p className="mt-3 max-w-[14ch] text-[14px] leading-tight text-muted">{spines.find((s) => s.part === p)!.partTitle}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

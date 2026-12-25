import type { Metadata } from "next";
import Link from "next/link";
import { ViewTransition } from "react";
import { Field } from "@/components/field";
import { SearchButton } from "@/components/search";
import { TodayChapter } from "@/components/today-chapter";
import { chapters, HANDBOOK_NOTE, spines } from "@/lib/handbook";

export const metadata: Metadata = {
  title: "The Handbook",
  description: "Levlofit's guide to training, food, recovery and tracking, with the sources for each chapter.",
};

export default function HandbookIndex() {
  const parts = [...new Map(chapters.map((c) => [c.part, c.partTitle])).entries()].map(([part, title]) => ({
    part,
    title,
    list: chapters.filter((c) => c.part === part),
  }));
  return (
    <main id="main">
      <Field tone="orange">
        <div className="grid gap-10 lg:grid-cols-[1fr_minmax(0,380px)] lg:items-end lg:gap-20">
          <div>
            <h1 className="section-title">Know why, not just what.</h1>
            <p className="mt-6 max-w-[46ch] text-[18px] leading-relaxed font-medium">
              {chapters.length} chapters on training, food, recovery and progress, the same ones as in the app. Sources are named in the chapters.
            </p>
            <SearchButton />
          </div>
          <TodayChapter spines={spines} />
        </div>
      </Field>
      <div className="mx-auto grid max-w-[1360px] gap-12 px-5 pt-14 pb-28 sm:px-8 lg:grid-cols-[240px_minmax(0,52rem)] lg:gap-20 lg:pt-20">
        <nav aria-label="Parts of the Handbook">
          <ol className="grid grid-cols-2 gap-x-6 lg:sticky lg:top-28 lg:block">
            {parts.map((p) => (
              <li key={p.part}>
                <a href={`#part-${p.part}`} className="flex min-h-11 items-center justify-between gap-3 border-b border-line text-[16px] font-semibold underline-offset-[6px] hover:underline">
                  {p.title}
                  <span className="font-normal text-muted tabular-nums">{p.list.length}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div>
          <p className="max-w-[68ch] text-[15px] leading-relaxed text-muted">{HANDBOOK_NOTE}</p>
          {parts.map((p) => (
            <section key={p.part} aria-labelledby={`part-${p.part}`} className="mt-16">
              <h2 id={`part-${p.part}`} className="text-[clamp(28px,3.4vw,44px)] leading-[1.05] font-bold tracking-[-0.03em]">
                {p.title}
              </h2>
              <ol className="mt-6 border-t border-line">
                {p.list.map((c) => (
                  <li key={c.slug} className="border-b border-line">
                    <Link href={`/handbook/${c.slug}`} prefetch={false} className="chapter-row group flex min-h-14 items-baseline gap-4 py-4 sm:gap-6">
                      <span className="w-6 shrink-0 text-[15px] text-muted tabular-nums">{c.number}</span>
                      <span className="flex-1">
                        <ViewTransition name={`chapter-${c.slug}`}>
                          <span className="block text-[18px] leading-snug font-semibold underline decoration-transparent underline-offset-4 transition-colors duration-150 group-hover:decoration-accent">{c.title}</span>
                        </ViewTransition>
                        {/* On a phone the titles alone keep 89 chapters within a few flicks. */}
                        <span className="mt-1 hidden text-[16px] leading-relaxed text-muted sm:block">{c.summary}</span>
                      </span>
                      <span className="shrink-0 text-[15px] text-muted tabular-nums">{c.minutes} min</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}

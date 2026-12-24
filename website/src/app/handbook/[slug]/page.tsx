import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { ChapterToc } from "@/components/chapter-toc";
import { HandbookBlock, sectionId } from "@/components/handbook-blocks";
import { chapterBySlug, chapters, HANDBOOK_NOTE } from "@/lib/handbook";

export const dynamicParams = false;
export const generateStaticParams = () => chapters.map((c) => ({ slug: c.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = chapterBySlug((await params).slug);
  return c ? { title: `${c.title}, Handbook`, description: c.summary } : {};
}

export default async function ChapterPage({ params }: { params: Promise<{ slug: string }> }) {
  const c = chapterBySlug((await params).slug);
  if (!c) notFound();
  const i = chapters.indexOf(c);
  const prev = chapters[i - 1], next = chapters[i + 1];
  const sections = c.blocks.filter((b) => b.t === "h2" && typeof b.text === "string").map((b) => ({ id: sectionId(b.text as string), text: b.text as string }));
  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-4 pt-36 pb-28 sm:px-6 lg:grid-cols-[minmax(0,48rem)_1fr]">
    <main id="main" className="min-w-0">
      <nav aria-label="Breadcrumb" className="text-[14px] text-muted">
        <Link href="/handbook" className="underline underline-offset-4">The Handbook</Link>
        <span aria-hidden> / </span>
        {c.volume ? `${c.volume}, chapter ${c.number}` : `Part ${c.part}. ${c.partTitle}`}
      </nav>
      {/* The title flies in from the chapter list (shared element), where the browser supports view transitions. */}
      <ViewTransition name={`chapter-${c.slug}`}>
        <h1 className="mt-4 text-[clamp(34px,5vw,56px)] leading-[1.02] font-bold tracking-[-0.035em]">{c.title}</h1>
      </ViewTransition>
      <p className="mt-4 text-[18px] leading-relaxed text-muted">{c.summary}</p>
      <p className="mt-3 text-[14px] text-muted">{c.minutes} minutes to read</p>
      <div className={`mt-10 ${c.volume ? "space-y-7" : "space-y-6"}`}>
        {c.blocks.map((b, n) => (
          <HandbookBlock key={n} b={b} sources={c.sources} />
        ))}
      </div>
      <section aria-labelledby="sources" className="mt-14 border-t border-line pt-8">
        <h2 id="sources" className="text-[20px] font-bold">Sources</h2>
        <ol className="mt-4 space-y-2 text-[14px] leading-relaxed [overflow-wrap:anywhere] text-muted">
          {Object.entries(c.sources).map(([k, v], n) => (
            <li key={k} id={`src-${k}`}>
              [{n + 1}] {v}
            </li>
          ))}
        </ol>
        <p className="mt-6 text-[13px] leading-relaxed text-muted">{HANDBOOK_NOTE}</p>
      </section>
      <nav aria-label="Chapters" className="mt-10 flex justify-between gap-3 text-[15px]">
        {prev ? (
          <Link href={`/handbook/${prev.slug}`} className="flex-1 rounded-2xl border border-line p-4 transition-colors hover:border-ink">
            <span className="block font-mono text-[11px] tracking-wide text-muted">← PREVIOUS CHAPTER</span>
            <span className="mt-1 block font-semibold">{prev.title}</span>
          </Link>
        ) : <span className="flex-1" />}
        {next ? (
          <Link href={`/handbook/${next.slug}`} className="flex-1 rounded-2xl border border-line p-4 transition-colors hover:border-ink text-right">
            <span className="block font-mono text-[11px] tracking-wide text-muted">NEXT CHAPTER →</span>
            <span className="mt-1 block font-semibold">{next.title}</span>
          </Link>
        ) : <span className="flex-1" />}
      </nav>
    </main>
    <aside className="hidden lg:block">
      <ChapterToc sections={sections} />
    </aside>
    </div>
  );
}

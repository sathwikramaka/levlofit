import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { ChapterToc } from "@/components/chapter-toc";
import { Field, PhoneContents } from "@/components/field";
import { HandbookBlock, sectionId } from "@/components/handbook-blocks";
import { chapterBySlug, chapters, HANDBOOK_NOTE, minutesText } from "@/lib/handbook";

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
    <main id="main" className="read">
      {/* How far the reader is: the bubble runs along a line under the header (scroll-driven CSS, no script). */}
      <div aria-hidden className="read-track no-print"><span /></div>
      <Field>
      <nav aria-label="Breadcrumb" className="text-[15px] text-muted">
        <Link href="/handbook" className="underline underline-offset-4">The Handbook</Link>
        <span aria-hidden> / </span>
        {c.volume ? `${c.volume.replace(" · ", ": ")}, chapter ${c.number}` : `Part ${c.part}. ${c.partTitle}`}
      </nav>
      {/* The title flies in from the chapter list (shared element), where the browser supports view transitions. */}
      <ViewTransition name={`chapter-${c.slug}`}>
        <h1 className="mt-5 max-w-[18ch] text-[clamp(38px,6vw,84px)] leading-[1] font-bold tracking-[-0.04em] text-balance">{c.title}</h1>
      </ViewTransition>
      <p className="mt-6 max-w-[52ch] text-[19px] leading-relaxed">{c.summary}</p>
      <p className="mt-3 text-[15px] text-muted">{minutesText(c.minutes)} to read</p>
      </Field>
      <div className="mx-auto grid max-w-[1360px] gap-12 px-5 pt-12 pb-24 sm:px-8 lg:grid-cols-[240px_minmax(0,44rem)] lg:gap-20 lg:pt-20">
      <aside className="hidden lg:block">
        <ChapterToc sections={sections} />
      </aside>
      <article className="min-w-0">
      <PhoneContents title="In this chapter" items={sections} />
      <div className={`chapter-body ${c.volume ? "space-y-7" : "space-y-6"}`}>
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
      </article>
      </div>
      <nav aria-label="Chapters" className="chapter-next scene-bar no-print" data-tone="bar">
        <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
          {next && (
            <Link href={`/handbook/${next.slug}`} className="group block">
              <span className="block text-[16px] text-muted">Next chapter, {minutesText(next.minutes)}</span>
              <span className="mt-3 block max-w-[20ch] text-[clamp(32px,5vw,68px)] leading-[1.02] font-bold tracking-[-0.035em] text-balance underline decoration-transparent decoration-[3px] underline-offset-8 transition-colors duration-150 group-hover:decoration-accent">{next.title}</span>
            </Link>
          )}
          <p className="mt-10 flex flex-wrap gap-x-8 text-[16px] font-medium [&>a]:inline-flex [&>a]:min-h-11 [&>a]:items-center [&>a]:underline [&>a]:underline-offset-[6px]">
            {prev && <Link href={`/handbook/${prev.slug}`}>Previous: {prev.title}</Link>}
            <Link href="/handbook">All chapters</Link>
          </p>
        </div>
      </nav>
    </main>
  );
}

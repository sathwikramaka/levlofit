"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import type { Spine } from "@/components/shelf";

const never = () => () => {};
/** Days since 1970 on the visitor's own calendar. */
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

/** One chapter a day, in reading order and the same for everyone, so there is a short thing to read on each visit. The
 * page is static: the date is read in the browser, and until then the link leads to the whole Handbook. */
export function TodayChapter({ spines }: { spines: Spine[] }) {
  const day = useSyncExternalStore(never, today, () => null);
  const c = day === null ? null : spines[day % spines.length];
  return (
    <Link href={c ? `/handbook/${c.slug}` : "/handbook"} className="today-chapter group">
      <span className="text-[16px] text-muted">{c ? `Today’s chapter, ${c.minutes} ${c.minutes === 1 ? "minute" : "minutes"}` : "The Handbook"}</span>
      <span className="mt-1 block text-[clamp(24px,3vw,38px)] leading-[1.12] font-bold tracking-[-0.025em] underline decoration-transparent underline-offset-[6px] transition-colors duration-150 group-hover:decoration-accent">
        {c ? c.title : "Read a chapter"}
      </span>
    </Link>
  );
}

"use client";

import { useSyncExternalStore } from "react";
import moves from "@/lib/moves.json";

const never = () => () => {};
/** Days since 1970 on the visitor's own calendar. */
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

/** One move a day, the same for everyone, so there is something small to do on each visit. The page is static: the date is
 * read in the browser. The cues are the app's own (moves.json, checked by app/test/site_first_week_test.dart). */
export function TodaysMove() {
  const day = useSyncExternalStore(never, today, () => 0);
  const m = moves[day % moves.length];
  return (
    <section id="today" className="scene-dark" data-tone="dark" aria-labelledby="today-title">
      <div className="mx-auto grid max-w-[1360px] gap-12 px-5 py-24 sm:px-8 sm:py-36 lg:grid-cols-[1fr_minmax(0,560px)] lg:gap-20">
        <div>
          <h2 id="today-title" className="text-[20px] font-semibold sm:text-[24px]">
            Today’s move
          </h2>
          <p className="mt-5 font-display text-[clamp(44px,8.4vw,124px)] leading-[0.98] font-extrabold tracking-[-0.035em] text-balance">{m.name}</p>
          <p className="mt-7 max-w-[36ch] text-[19px] leading-relaxed text-muted">
            Try it once, slowly, where you are. No equipment, no account. There is another one here tomorrow.
          </p>
        </div>
        <div className="self-end">
          <ol className="border-b border-line">
            {m.cues.map((c, i) => (
              <li key={c} className="grid grid-cols-[34px_1fr] border-t border-line py-5 text-[18px] leading-snug sm:text-[21px]">
                <span className="font-bold text-accent-text">{i + 1}</span>
                <span>{c}</span>
              </li>
            ))}
          </ol>
          <p className="mt-6 max-w-[52ch] text-[15px] leading-relaxed text-muted">
            Stop if it hurts, or if you feel dizzy or unwell. In the app the moves fit your level and your injuries, and every set is counted for you.
          </p>
        </div>
      </div>
    </section>
  );
}

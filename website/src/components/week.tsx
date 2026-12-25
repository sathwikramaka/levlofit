"use client";

import { useEffect, useRef, useState } from "react";
import week from "@/lib/coach_week.json";

/** What happens around the messages of each day. The messages themselves are the app's own
 * (coach_week.json, written and checked by app/test/site_week_test.dart). */
const story = [
  "Anand trains at six. The coach already knows the first move and the last weight.",
  "A rest day. Breakfast and dinner come from the week’s meal plan.",
  "Monday’s squat went up, so the message changed. Then the day got away, and Anand skipped it.",
  "No blame, and no double session to make up for it.",
  "Back at it, from the same weight.",
  "Nothing to lift. The food still counts.",
  "Two of three done, said as it is. Then the next week.",
];

/** One week with the coach. The page scrolls normally while the week stays in view and the bubble travels along it; the
 * line tips on the day that is missed and levels again after it. Without JavaScript or with reduced motion the seven
 * days are a plain list. */
export function Week() {
  const root = useRef<HTMLElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const [day, setDay] = useState(0);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      const p = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / (el.offsetHeight - innerHeight || 1)));
      bubble.current?.style.setProperty("transform", `translateX(${(p * 100).toFixed(2)}%)`);
      setDay(Math.min(6, Math.floor(p * 7)));
    };
    const onScroll = () => {
      raf ||= requestAnimationFrame(read);
    };
    // Listens only while the week is near the screen.
    const io = new IntersectionObserver(([e]) => {
      removeEventListener("scroll", onScroll);
      if (e.isIntersecting) addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    });
    io.observe(el);
    return () => {
      io.disconnect();
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const go = (i: number) => {
    const el = root.current!;
    scrollTo({ top: el.offsetTop + ((i + 0.5) / 7) * (el.offsetHeight - innerHeight) });
  };

  return (
    <section id="week" ref={root} className="week scene-dark" data-tone="dark" aria-labelledby="week-title">
      <div className="week-stage mx-auto max-w-[1360px] px-5 sm:px-8">
        <h2 id="week-title" className="text-[20px] font-semibold sm:text-[24px]">
          One week with the coach
        </h2>
        <ol className="week-days">
          {week.map((d, i) => (
            <li key={d.day} className="week-day" data-pos={i === day ? "on" : i < day ? "past" : "next"}>
              <div>
                <h3 className="week-name font-display font-extrabold tracking-[-0.03em]">{d.day}</h3>
                <p className="week-note mt-4 max-w-[34ch] text-[17px] leading-snug text-muted sm:text-[20px]">{story[i]}</p>
              </div>
              <ul className="grid gap-3">
                {d.messages.map((m) => (
                  <li key={m.kind} className="week-message">
                    <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden className="shrink-0">
                      <rect width="40" height="40" rx="11" fill="#0e0e10" />
                      <path d="M12 9v21h18" fill="none" stroke="#f0eee9" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
                      <circle cx="24" cy="19" r="5" fill="#ff6a1a" />
                    </svg>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-baseline justify-between gap-3">
                        <span className="text-[16px] font-bold">{m.title}</span>
                        <span className="shrink-0 text-[13px] text-[#5c5c63]">{m.at}</span>
                      </p>
                      <p className="mt-0.5 text-[15px] leading-snug text-[#3a3a3e]">{m.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <nav aria-label="Days of the week" className="week-track" data-tipped={day === 2}>
          <div aria-hidden className="week-line" />
          <div aria-hidden ref={bubble} className="week-runner">
            <span />
          </div>
          <ul className="grid grid-cols-7">
            {week.map((d, i) => (
              <li key={d.day}>
                <button type="button" onClick={() => go(i)} aria-current={i === day ? "step" : undefined} aria-label={d.day} className="week-tick">
                  {d.day.slice(0, 3)}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <p className="week-foot text-[13px] leading-snug text-muted">
          Sample account, the app’s own messages. Two a day unless you change it; you pick the kinds, the times and the quiet hours.
        </p>
      </div>
    </section>
  );
}

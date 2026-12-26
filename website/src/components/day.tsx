"use client";

import { useState } from "react";

/** The three steps of a day, in the app's own words (app/lib/dashboard_today.dart). */
const steps = [
  ["Move", "Your planned session, or a short one", "The session is on the first screen, with last time’s weight beside it. The very first one is easy on purpose. On a rest day this step is the rest."],
  ["Eat", "Your planned meals, with protein in each", "You tick it when you have eaten well. It never asks you to stay under a number."],
  ["Recover", "Sleep, stretch, or say how today went", "Any one of them counts. The coach uses it to set tomorrow."],
] as const;

const lines = ["Three steps. Start with any.", "One done. That already counts.", "Two done. Nearly level.", "Level. That is the whole day."];

/** Today, to try with a finger: each step ticked brings the ground closer to level. A tick can be taken back, and
 * nothing here is saved or sent. */
export function Day() {
  const [done, setDone] = useState([false, false, false]);
  const [last, setLast] = useState(0);
  const n = done.filter(Boolean).length;
  return (
    <section id="day" className="day scene-orange" data-tone="orange" aria-labelledby="day-title">
      <div className="mx-auto grid max-w-[1360px] gap-10 px-5 pt-24 pb-32 sm:px-8 sm:pt-36 sm:pb-44 lg:grid-cols-[1fr_minmax(0,520px)] lg:gap-20">
        <div>
          <h2 id="day-title" className="section-title max-w-[12ch]">
            A day is three steps.
          </h2>
          <p aria-live="polite" className="mt-8 text-[clamp(20px,2.2vw,28px)] font-semibold tracking-[-0.02em]">
            {lines[n]}
          </p>
          <p className="mt-3 min-h-[5lh] max-w-[40ch] text-[17px] leading-relaxed sm:min-h-[4lh]">{steps[last][2]}</p>
        </div>
        <ul className="self-start border-t-2 border-ink">
          {steps.map(([title, detail], i) => (
            <li key={title} className="border-b-2 border-ink">
              <button
                type="button"
                aria-pressed={done[i]}
                onClick={() => {
                  setDone(done.map((d, j) => (j === i ? !d : d)));
                  setLast(i);
                }}
                className="day-step"
              >
                <span aria-hidden className="day-tick">
                  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                </span>
                <span>
                  <span className="block text-[26px] leading-tight font-bold tracking-[-0.02em] sm:text-[32px]">{title}</span>
                  <span className="mt-1 block text-[16px]">{detail}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div aria-hidden className="day-ground" data-done={n}>
        <span />
      </div>
    </section>
  );
}

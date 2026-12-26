"use client";

import { useState } from "react";
import { FitBot } from "@/components/fit-bot";
import plan from "@/lib/bad_day.json";

const say = plan.say as Record<string, string[]>;

/** The plan for a bad day, made with two taps in the coach's own words (bad_day.json, written and checked by
 * supabase/functions/_shared/site-answers.test.ts). Nothing is saved or sent. */
export function BadDay() {
  const [block, setBlock] = useState("tired");
  const [least, setLeast] = useState("first_move");
  const row = (q: { text: string; options: { value: string; label: string }[] }, on: string, set: (v: string) => void) => (
    <fieldset>
      <legend className="text-[19px] font-bold tracking-[-0.01em]">{q.text}</legend>
      <div className="mt-4 flex flex-wrap gap-2.5">
        {q.options.map((o) => (
          <button key={o.value} type="button" aria-pressed={o.value === on} onClick={() => set(o.value)} className="pick press">
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
  return (
    <div className="mt-20 grid gap-10 sm:mt-28 lg:grid-cols-[1fr_minmax(0,480px)] lg:gap-20">
      <div>
        <h3 className="max-w-[20ch] text-[clamp(28px,3.6vw,48px)] leading-[1.08] font-bold tracking-[-0.03em]">Make your plan for a bad day now.</h3>
        <div className="mt-8 grid gap-8">
          {row(plan.blocks, block, setBlock)}
          {row(plan.least, least, setLeast)}
        </div>
      </div>
      <div className="self-end">
        <div className="chat-coach !bg-bg" aria-live="polite">
          <p className="flex items-center gap-3 leading-tight">
            <FitBot />
            <span className="text-[17px] font-bold">Levlofit AI</span>
          </p>
          <div key={`${block} ${least}`} className="note grid gap-3 text-[clamp(21px,2.1vw,27px)] leading-[1.28] font-semibold tracking-[-0.02em]">
            {say[`${block} ${least}`].map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </div>
        <p className="mt-5 max-w-[46ch] text-[15px] leading-relaxed text-muted">
          These are the coach’s own words. In the app it asks you both questions on your second day, and brings your answer back when you miss a session. What you tap here is
          not saved.
        </p>
      </div>
    </div>
  );
}

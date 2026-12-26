"use client";

import { Fragment, useState } from "react";
import { FitBot } from "@/components/fit-bot";
import answers from "@/lib/coach_answers.json";

/** **bold** from the coach's own text. */
const bold = (s: string) => s.split("**").map((t, i) => (i % 2 ? <strong key={i} className="font-bold">{t}</strong> : <Fragment key={i}>{t}</Fragment>));

function Answer({ text }: { text: string }) {
  return text.split("\n\n").map((block, i) =>
    block.startsWith("- ") ? (
      <ul key={i} className="grid gap-2.5">
        {block.split("\n").map((l) => (
          <li key={l} className="relative pl-5 before:absolute before:top-[0.6em] before:left-0 before:h-[7px] before:w-[7px] before:rounded-full before:bg-accent">
            {bold(l.slice(2))}
          </li>
        ))}
      </ul>
    ) : (
      <p key={i}>{bold(block)}</p>
    ),
  );
}

/** Four days a plan does not know about, and what the coach says. The answers are its own words
 * (coach_answers.json, written and checked by supabase/functions/_shared/site-answers.test.ts). */
export function Answers() {
  const [on, setOn] = useState(0);
  return (
    <section id="ask" className="mx-auto max-w-[1360px] px-5 py-24 sm:px-8 sm:py-36" aria-labelledby="ask-title">
      <h2 id="ask-title" className="section-title max-w-[17ch]">
        Tell it what is going on.
      </h2>
      <div className="mt-10 grid gap-8 lg:mt-20 lg:grid-cols-[1fr_minmax(0,560px)] lg:gap-20">
        <div className="contents lg:block">
          <ul className="border-b border-line">
            {answers.map((a, i) => (
              <li key={a.topic} className="border-t border-line">
                <button type="button" aria-pressed={i === on} aria-controls="answer" onClick={() => setOn(i)} className="ask-row font-display">
                  <span aria-hidden className="ask-dot" />
                  <span>{a.topic}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="order-last max-w-[46ch] lg:mt-6 text-[15px] leading-relaxed text-muted">
            These four are written into the app, shown here word for word for a vegetarian. Other questions are answered by an AI that reads your plan and your logs. It
            can make mistakes, and it is not a doctor.
          </p>
        </div>
        <div id="answer" aria-live="polite" className="grid content-start">
          {answers.map((a, i) => (
            <div key={a.topic} className="chat" data-on={i === on} aria-hidden={i !== on} inert={i !== on}>
              <p className="chat-me">{a.question}</p>
              <div className="chat-coach">
                <p className="flex items-center gap-3 leading-tight">
                  <FitBot />
                  <span>
                    <span className="block text-[17px] font-bold">Levlofit AI</span>
                    <span className="block text-[14px] text-muted">Your coach, not a doctor</span>
                  </span>
                </p>
                <Answer text={a.answer} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

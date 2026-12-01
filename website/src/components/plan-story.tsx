"use client";

import { useEffect, useRef, useState } from "react";

/** "How it works" as a short story: the steps scroll by normally while the example plan stays pinned and changes with
 * the step in view (answers, then the checks, then the plan with its sources). No scroll hijacking: the page scrolls
 * at its own speed. On wide screens the panel is pinned beside the steps; on phones it is pinned at the top and the
 * steps pass under it, read in the band just below it. */

const steps = [
  {
    n: "01",
    title: "You answer",
    body: "Goals first, then a short check of where you really are in each. Body, schedule, a health check, equipment, allergies, how you eat and what you can cook with, including a hostel or PG mess.",
  },
  {
    n: "02",
    title: "It checks",
    body: "Before planning, every answer is tested against your numbers. Unsafe or mismatched choices are changed, and the change is shown.",
  },
  {
    n: "03",
    title: "It explains",
    body: "Each decision carries its reason and a named source. Ask Levlofit AI anything about your plan and it answers from the plan itself.",
  },
];

const answers = [
  ["Goal", "Strength, then cut"],
  ["Days a week", "4"],
  ["Diet", "Vegetarian"],
  ["Eats at", "Hostel mess"],
  ["Equipment", "Home, dumbbells"],
  ["BMI", "17.9"],
];

function Row({ k, v, flag }: { k: string; v: string; flag?: boolean }) {
  return (
    <div className="flex items-center border-t border-line py-2.5 text-[14px] first:border-t-0">
      <span className="flex-1 text-muted">{k}</span>
      <span className={`font-semibold ${flag ? "text-accent-text" : ""}`}>{v}</span>
    </div>
  );
}

function Panel({ step }: { step: number }) {
  return (
    <div className="rounded-[28px] border border-line bg-surface-2/60 p-1.5">
      <div className="relative overflow-hidden rounded-[22px] border border-line bg-surface p-6">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[11px] tracking-[0.15em] text-muted uppercase">{["Your answers", "Checked", "Your plan"][step]}</p>
          <p className="font-mono text-[10px] tracking-[0.2em] text-muted">EXAMPLE PLAN</p>
        </div>
        {/* The three states share one grid cell: the panel takes the tallest one's height, so nothing jumps. */}
        <div className="mt-4 grid">
        <div className="story-state" data-on={step === 0} aria-hidden={step !== 0}>
          {answers.map(([k, v]) => (
            <Row key={k} k={k} v={v} />
          ))}
          <div className="mt-3 rounded-2xl border border-dashed border-line p-3.5">
            <p className="font-mono text-[10px] tracking-[0.2em] text-muted">NOT CHECKED YET</p>
            <p className="mt-1 text-[14px] font-semibold">Nothing is planned from these yet</p>
            <p className="mt-1 text-[13px] text-muted">Every answer is tested against your numbers first.</p>
          </div>
        </div>
        <div className="story-state" data-on={step === 1} aria-hidden={step !== 1}>
          {answers.map(([k, v]) => (
            <Row key={k} k={k} v={k === "Goal" ? "Strength, maintain" : v} flag={k === "Goal"} />
          ))}
          <div className="mt-3 rounded-2xl border border-danger/40 p-3.5">
            <p className="font-mono text-[10px] tracking-[0.2em] text-muted">CHANGED</p>
            <p className="mt-1 text-[14px] font-semibold">Cutting became maintenance</p>
            <p className="mt-1 text-[13px] text-muted">A BMI under 18.5 is underweight. Build strength first, then cut. Source: WHO BMI classification.</p>
          </div>
        </div>
        <div className="story-state" data-on={step === 2} aria-hidden={step !== 2}>
          <Row k="Training" v="4 days, strength" />
          <Row k="Food" v="Mess meals, gaps filled" />
          <Row k="Protein" v="1.6 g per kg" />
          <Row k="Activity" v="150 to 300 min a week" />
          <p className="mt-3 text-[13px] leading-relaxed text-muted">Sources: ISSN protein position stand, 2017. WHO physical activity guidelines, 2020.</p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-[13px] font-semibold">
            <span className="pulse h-2 w-2 rounded-full bg-accent" /> Ask Levlofit AI why
          </p>
        </div>
        </div>
      </div>
    </div>
  );
}

export function PlanStory() {
  const [step, setStep] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    // The step crossing the reading line is the one shown: mid-screen beside the panel, or below the pinned panel on phones.
    const wide = window.matchMedia("(min-width: 1024px)").matches;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setStep(Number((e.target as HTMLElement).dataset.step));
      },
      { rootMargin: wide ? "-45% 0px -45% 0px" : "-72% 0px -18% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="mt-14 grid gap-10 lg:grid-cols-[1fr_1fr] lg:gap-16">
      <div className="sticky top-20 z-10 self-start lg:top-28" data-reveal>
        <Panel step={step} />
        <div className="mt-4 flex gap-2" aria-hidden>
          {steps.map((s, i) => (
            <span key={s.n} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${i <= step ? "bg-accent" : "bg-surface-2"}`} />
          ))}
        </div>
      </div>
      <ol className="grid gap-[34vh] pb-[18vh] lg:gap-[30vh] lg:py-[10vh]">
        {steps.map((s, i) => (
          <li
            key={s.n}
            ref={(el) => {
              refs.current[i] = el;
            }}
            data-step={i}
            data-reveal
            data-active={step === i}
            className="rounded-2xl border border-line p-6 transition-[border-color,opacity] duration-500 data-[active=true]:border-ink lg:data-[active=false]:[&>*]:opacity-50 [&>*]:transition-opacity [&>*]:duration-500"
          >
            <p className="font-mono text-[13px] text-accent-text">{s.n}</p>
            <h3 className="mt-4 text-[24px] font-bold tracking-tight">{s.title}</h3>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">{s.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

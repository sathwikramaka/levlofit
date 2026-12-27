"use client";

import { FirstWeek, type Place } from "@/components/first-week";
import { useEffect, useMemo, useRef, useState } from "react";
// The app's own plan engine (copied from supabase/functions/_shared by "npm run engine" before every dev and build),
// so the website and the app can never disagree on the numbers.
import { generatePlan, validateInput } from "@/lib/plan-engine";

const GOALS = { cut: "lose fat", maintain: "stay the same", bulk: "gain muscle", gain: "gain weight" } as const;
type Goal = keyof typeof GOALS;
const PLACES: Record<Place, string> = { none: "with no equipment", home: "with dumbbells", gym: "in a gym" };
type Form = { age: string; sex: "male" | "female"; height: string; weight: string; goal: Goal; days: string; place: Place };

/** Runs the plan engine on a few answers. Returns the numbers, or the engine's own message for an answer out of range. */
export function estimate(f: Form) {
  try {
    const plan = generatePlan(
      validateInput({
        ageYears: Number(f.age),
        sex: f.sex,
        heightCm: Number(f.height),
        weightKg: Number(f.weight),
        weightGoal: f.goal,
        daysPerWeek: Number(f.days),
        goals: [{ goal: "strength", name: "Strength", kind: "strength", coachLedFromLevel: null, experience: "beginner" }],
        diet: "vegetarian",
        restrictions: [],
        otherRestrictions: [],
      }),
    );
    const n = plan.nutrition;
    return {
      ok: true as const,
      bmi: plan.bmi.value,
      kcal: n.energyKcal,
      protein: n.proteinG,
      notes: plan.review.filter((r) => r.level !== "advice").map(({ id, title, why, source }) => ({ id, title, why, source })),
      // No week to show while a doctor has to say yes first.
      week: plan.medicalHold ? null : { sessions: plan.goals[0].sessionsPerWeek, reps: plan.goals[0].dose?.reps ?? "8 to 12" },
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Check your answers.";
    return { ok: false as const, error: msg.replace("ageYears", "Age").replace("heightCm", "Height (cm)").replace("weightKg", "Weight (kg)") + "." };
  }
}

/** Counts to a new value in half a second; jumps with reduced motion. */
function Num({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  useEffect(() => {
    const from = shown.current, start = performance.now();
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const step = (t: number) => {
      const p = calm ? 1 : Math.min(1, (t - start) / 500);
      shown.current = Math.round(from + (value - from) * (1 - (1 - p) ** 3));
      if (ref.current) ref.current.textContent = shown.current.toLocaleString("en-IN");
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  // The text is the effect's to change after the first paint, so React never writes over a count.
  const [first] = useState(value);
  return <span ref={ref}>{first.toLocaleString("en-IN")}</span>;
}

/** What the coach still wants to know after sign-up, and when (supabase/functions/_shared/checkins.ts): one short card a day. */
const firstDays = [
  ["Day 1", "Which foods you like, and which you will not eat."],
  ["Day 2", "Why this matters to you now, and what usually gets in the way."],
  ["Day 3", "Your waist and a start photo, both optional."],
  ["Day 4", "Your build, your sleep and your days."],
  ["Day 5", "Your food budget and how long you can cook."],
  ["After week one", "How it went, and what should change."],
] as const;

/** The app's first step, live: answers in a sentence, tested by the same rules before anything is planned. It opens on a
 * person whose goal gets changed. Nothing typed here leaves the page: no request, no storage. */
export function Estimate() {
  const [f, setF] = useState<Form>({ age: "22", sex: "male", height: "170", weight: "52", goal: "cut", days: "4", place: "none" });
  const r = useMemo(() => estimate(f), [f]);
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const num = (k: "age" | "height" | "weight", label: string) => (
    <input aria-label={label} inputMode="decimal" maxLength={5} value={f[k]} onChange={set(k)} className="say" style={{ width: `${Math.max(2, f[k].length) + 1.1}ch` }} />
  );
  // Where the bubble sits: BMI 14 to 34 across the line.
  const at = r.ok ? Math.min(1, Math.max(0, (r.bmi - 14) / 20)) : 0.5;
  return (
    <section id="how" className="bg-surface" aria-labelledby="how-title">
      <div className="mx-auto max-w-[1360px] px-5 py-24 sm:px-8 sm:py-36">
        <h2 id="how-title" className="section-title max-w-[15ch]">
          It checks before it plans.
        </h2>
        <p className="mt-6 max-w-[52ch] text-[18px] leading-relaxed text-muted">
          Change anything in the sentence. This runs the app’s own rules, here on the page.
        </p>
        <div className="mt-12 grid gap-12 lg:mt-16 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <form onSubmit={(e) => e.preventDefault()} aria-label="Your details" className="text-[clamp(25px,3.2vw,44px)] leading-[1.6] font-semibold tracking-[-0.025em]">
            I am {num("age", "Age in years")} years old,{" "}
            <select aria-label="Sex" value={f.sex} onChange={set("sex")} className="say">
              <option value="male">male</option>
              <option value="female">female</option>
            </select>
            , {num("height", "Height in centimetres")} cm tall and {num("weight", "Weight in kilograms")} kg. I want to{" "}
            <select aria-label="Goal" value={f.goal} onChange={set("goal")} className="say">
              {Object.entries(GOALS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>{" "}
            and can train{" "}
            <select aria-label="Training days a week" value={f.days} onChange={set("days")} className="say">
              {[2, 3, 4, 5, 6].map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>{" "}
            days a week,{" "}
            <select aria-label="Where I train" value={f.place} onChange={set("place")} className="say">
              {Object.entries(PLACES).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
            .
          </form>
          <div aria-live="polite">
            {r.ok ? (
              <>
                <div className="flex flex-wrap gap-x-12 gap-y-6">
                  <p>
                    <span className="block font-display text-[clamp(44px,5vw,72px)] leading-none font-extrabold tracking-[-0.03em]">
                      <Num value={r.kcal} />
                    </span>
                    <span className="mt-2 block text-[16px] text-muted">kcal a day</span>
                  </p>
                  <p>
                    <span className="block font-display text-[clamp(44px,5vw,72px)] leading-none font-extrabold tracking-[-0.03em]">
                      <Num value={r.protein} />
                    </span>
                    <span className="mt-2 block text-[16px] text-muted">grams of protein</span>
                  </p>
                </div>
                <div className="bmi mt-10" aria-hidden>
                  <span className="bmi-range" />
                  <span className="bmi-runner" style={{ transform: `translateX(${(at * 100).toFixed(1)}%)` }}>
                    <span />
                  </span>
                </div>
                <p className="mt-3 text-[15px] text-muted">
                  BMI {r.bmi}. The marked part is 18.5 to 25, the WHO healthy range.
                </p>
                <ul className="mt-8 grid gap-6">
                  {r.notes.map((n) => (
                    <li key={n.id} className="note">
                      <p className="text-[20px] font-bold tracking-[-0.01em]">{n.title}</p>
                      <p className="mt-1 text-[16px] leading-relaxed">{n.why}</p>
                      <p className="mt-1.5 text-[14px] text-muted">{n.source.startsWith("Self-Coaching") ? "Levlofit’s own coaching rule" : n.source}</p>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-[18px] font-semibold text-danger">{r.error}</p>
            )}
          </div>
        </div>
        {r.ok && r.week && <FirstWeek sessions={r.week.sessions} reps={r.week.reps} place={f.place} />}
        <div className="mt-20 sm:mt-28">
          <h3 className="max-w-[24ch] text-[clamp(26px,3vw,40px)] leading-[1.12] font-bold tracking-[-0.025em]">Then it gets to know you, one short question card at a time.</h3>
          <ol className="mt-8 grid border-b border-line sm:mt-12 lg:grid-cols-6 lg:gap-6 lg:border-b-0">
            {firstDays.map(([day, text]) => (
              <li key={day} className="grid grid-cols-[132px_1fr] gap-4 border-t border-line py-5 lg:block lg:border-t-2 lg:border-ink">
                <p className="text-[17px] font-bold">{day}</p>
                <p className="text-[16px] leading-relaxed text-muted lg:mt-2">{text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 max-w-[60ch] text-[16px] leading-relaxed text-muted">Skip any of them. Your answers go into the plan or the coach’s advice. The photo is only for you.</p>
        </div>
        <p className="mt-14 max-w-[80ch] text-[14px] leading-relaxed text-muted">
          An estimate for a vegetarian beginner training for strength, not medical advice. Nothing you type here leaves this page. The app asks more, a health
          check and allergies among them, and your first workout sets your starting level. Its rules come from WHO, ACSM, ISSN and ICMR-NIN, or are
          Levlofit’s own coaching rules, and every change it makes says which.
        </p>
      </div>
    </section>
  );
}

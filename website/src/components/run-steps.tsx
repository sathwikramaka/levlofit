// The app's own running plan (copied from supabase/functions/_shared by "npm run engine"), so the page cannot disagree with it.
import { RUN_STEPS, type RunStep } from "@/lib/run-plan";

const time = (s: number) => (s % 60 ? `${s} seconds` : `${s / 60} ${s === 60 ? "minute" : "minutes"}`);
const words = (r: RunStep) => (r.walk ? `Run ${time(r.run)}, walk ${time(r.walk)}, ${r.times} times` : `Run ${time(r.run)} without stopping`);
const longest = Math.max(...RUN_STEPS.map((r) => (r.run + r.walk) * r.times - r.walk));

/** Every step of the running plan to scale: orange is running, the thin line between is walking. */
export function RunSteps() {
  return (
    <section id="run" className="bg-surface" aria-labelledby="run-title">
      <div className="mx-auto grid max-w-[1360px] gap-12 px-5 py-24 sm:px-8 sm:py-36 lg:grid-cols-[1fr_minmax(0,640px)] lg:gap-20">
        <div>
          <h2 id="run-title" className="section-title max-w-[11ch]">
            Never run? Start with one minute.
          </h2>
          <p className="mt-8 max-w-[42ch] text-[17px] leading-relaxed text-muted">
            Choose running as a goal and you begin where you are. On a run day the app tells you when to run and when to walk. A step takes two or three runs, a week at
            least. If a run was very hard or you cut it short, you stay on that step a little longer. After weeks away you start again a few steps lower.
          </p>
          <p className="mt-5 max-w-[42ch] text-[15px] leading-relaxed text-muted">
            The steps are Levlofit’s own coaching judgement, not a proven programme. With a heart condition or in a pregnancy a doctor comes first, and the steps do not go up.
          </p>
        </div>
        <ol className="grid content-start gap-4">
          {RUN_STEPS.map((r) => (
            <li key={words(r)}>
              <p className="text-[15px] font-semibold">{words(r)}</p>
              <div aria-hidden className="mt-1.5 flex h-3 items-center" style={{ width: `${(((r.run + r.walk) * r.times - r.walk) / longest) * 100}%` }}>
                {Array.from({ length: r.times }, (_, i) => (
                  <span key={i} className="contents">
                    {i > 0 && <span className="h-[2px] bg-line" style={{ flex: r.walk }} />}
                    <span className="h-3 rounded-full bg-accent" style={{ flex: r.run }} />
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

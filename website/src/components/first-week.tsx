import { DownloadButton } from "@/components/download";
import week from "@/lib/first_week.json";

const names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export type Place = keyof typeof week.first;

/** The week the answers above lead to: its days, and the moves of the first session, as the app builds them
 * (first_week.json, written and checked by app/test/site_first_week_test.dart). */
export function FirstWeek({ sessions, place, reps }: { sessions: number; place: Place; reps: string }) {
  const days = (week.days as Record<string, number[]>)[sessions];
  const first = week.first[place];
  if (!days) return null;
  return (
    <div className="mt-20 border-t-2 border-ink pt-10 sm:mt-28 sm:pt-14">
      <h3 className="max-w-[18ch] text-[clamp(30px,4.4vw,60px)] leading-[1.04] font-bold tracking-[-0.03em]">So your first week looks like this.</h3>
      <ol className="mt-10 grid grid-cols-7 sm:mt-14">
        {names.map((d, i) => {
          const on = days.includes(i + 1);
          return (
            <li key={d} data-on={on} className="first-day">
              <span aria-hidden className="first-ball" />
              <span className="mt-3 block text-[14px] font-bold sm:text-[18px]">{d}</span>
              <span className="mt-0.5 block text-[12px] text-muted sm:text-[15px]">{on ? "Train" : "Rest"}</span>
            </li>
          );
        })}
      </ol>
      <div className="mt-12 grid gap-10 sm:mt-16 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
        <div>
          <p className="text-[17px] text-muted">
            Your first session, about {first.minutes} minutes
          </p>
          <ol className="mt-4 border-b border-line">
            {first.moves.map((m) => (
              <li key={m.name} className="flex items-baseline justify-between gap-4 border-t border-line py-3.5">
                <span className="text-[clamp(19px,2vw,25px)] font-bold tracking-[-0.02em]">
                  {m.name}
                  {"needs" in m && <span className="block text-[15px] font-normal tracking-normal text-muted">{m.needs}</span>}
                </span>
                <span className="shrink-0 text-[15px] text-muted">{m.reps ? `${m.sets} sets of ${reps}` : `${m.sets} sets`}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="self-end">
          <p className="max-w-[34ch] text-[clamp(20px,2vw,25px)] leading-[1.35] font-semibold tracking-[-0.015em]">
            It is easy on purpose. In the app you see how each move is done, pick your own days, and make the week smaller if it looks like too much.
          </p>
          <div className="mt-8">
            <DownloadButton />
          </div>
        </div>
      </div>
    </div>
  );
}

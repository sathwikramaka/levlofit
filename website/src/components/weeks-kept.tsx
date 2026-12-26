/** Weeks kept, as the app counts them (weekKeptAt and weekStreak in app/lib/dashboard.dart): one planned session may be
 * missed in any week, and one short week a month is let off. A made-up example, not a user's numbers. */
const weeks = [3, 2, 3, 1, 2, 3, 3, 2];
const planned = 3;
const need = planned - 1;

export function WeeksKept() {
  return (
    <section id="weeks" className="mx-auto max-w-[1360px] px-5 py-24 sm:px-8 sm:py-36" aria-labelledby="weeks-title">
      <h2 id="weeks-title" className="section-title max-w-[14ch]">
        Miss a day. Keep the week.
      </h2>
      <ol data-seen className="weeks mt-14 sm:mt-20" aria-label="An example of eight weeks with three sessions planned in each">
        {weeks.map((n, i) => (
          <li key={i} data-kept={n >= need} style={{ "--n": i } as React.CSSProperties}>
            <div aria-hidden className="weeks-level">
              <span />
            </div>
            <p className="mt-5 text-[16px] font-bold sm:text-[18px]">
              {n} of {planned}
            </p>
            <p className="text-[14px] text-muted">{n >= need ? "Kept" : "Short, and fine"}</p>
          </li>
        ))}
      </ol>
      <div className="mt-14 grid gap-x-16 gap-y-6 text-[17px] leading-relaxed text-muted sm:mt-20 md:grid-cols-2">
        <p className="max-w-[52ch]">
          You can miss one planned session in any week. One short week a month does not count against you: illness, travel and exams happen. Nothing goes back to zero because
          of a bad day.
        </p>
        <p className="max-w-[52ch]">
          Coming back is what counts. After a break the coach offers a lighter start, not a double session. There is no reward for eating less, losing weight faster or
          training more than your plan asks.
        </p>
      </div>
    </section>
  );
}

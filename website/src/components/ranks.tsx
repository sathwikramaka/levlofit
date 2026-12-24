/** The ranks, as the app has them: eight, drawn as shields. Values are the app's own rules
 * (supabase/migrations/20261129100000_game_exp.sql); nothing here is a user number. */

const ranks = [
  ["Iron", 1],
  ["Bronze", 5],
  ["Silver", 10],
  ["Gold", 20],
  ["Platinum", 35],
  ["Diamond", 50],
  ["Elite", 75],
  ["Legend", 100],
] as const;

/** A rank shield: one to four chevrons; the upper four ranks filled, with the orange bubble on top. Draws itself
 * when its section scrolls in (.draw in globals.css). */
function Shield({ tier }: { tier: number }) {
  const filled = tier >= 4;
  const count = (tier % 4) + 1;
  const y0 = 57 - ((count - 1) * 12.5) / 2;
  return (
    <svg viewBox="0 0 100 115" aria-hidden className="draw h-auto w-[clamp(46px,7vw,92px)] overflow-visible" style={{ "--t": tier } as React.CSSProperties}>
      <path
        className="draw-line"
        pathLength={1}
        d="M50 14 H90 V57 Q90 94 50 111 Q10 94 10 57 V14 Z"
        fill={filled ? "var(--ink)" : "none"}
        stroke="var(--ink)"
        strokeWidth={5}
        strokeLinejoin="round"
      />
      {Array.from({ length: count }, (_, i) => (
        <path
          key={i}
          className="draw-chevron"
          style={{ "--c": i } as React.CSSProperties}
          d={`M30 ${y0 + i * 12.5 - 7} L50 ${y0 + i * 12.5 + 4} L70 ${y0 + i * 12.5 - 7}`}
          fill="none"
          stroke={filled ? "var(--bg)" : "var(--ink)"}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {filled && <circle className="draw-bubble" cx={50} cy={14} r={11} fill="var(--accent)" />}
    </svg>
  );
}

export function Ranks() {
  return (
    <section id="climb" className="mx-auto max-w-[1360px] px-5 py-24 sm:px-8 sm:py-36" aria-labelledby="climb-title">
      <h2 id="climb-title" className="section-title max-w-[15ch]">
        Showing up moves you up.
      </h2>
      <ol data-seen className="mt-14 grid grid-cols-4 gap-y-10 sm:mt-20 sm:grid-cols-8">
        {ranks.map(([name, from], i) => (
          <li key={name}>
            <Shield tier={i} />
            <p className="mt-4 text-[16px] font-bold sm:text-[18px]">{name}</p>
            <p className="text-[14px] text-muted">Level {from}</p>
          </li>
        ))}
      </ol>
      <div className="mt-14 grid gap-x-16 gap-y-6 text-[17px] leading-relaxed text-muted sm:mt-20 md:grid-cols-2">
        <p className="max-w-[52ch]">
          EXP comes from what you log: a session or a planned rest day, food near your target, water, steps, a chapter read. Nothing pays you to train more than your
          plan asks, or to eat less.
        </p>
        <p className="max-w-[52ch]">
          A streak that forgives: every 7 days in a row earn a freeze that covers a missed day, and you can hold two. The friends board is there only if you join it, and
          shows only the name you choose.
        </p>
      </div>
    </section>
  );
}

/** The game layer, as the app has it: eight ranks drawn as shields, the daily streak and the quests that earn EXP.
 * Values are the app's own rules (supabase/migrations/20261129100000_game_exp.sql); nothing here is a user number. */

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

const quests = [
  ["Train, or rest on a planned rest day", 50],
  ["Eat within 10% of your calorie target", 40],
  ["Drink your water target", 15],
  ["Walk your step goal", 15],
  ["Do the daily check-in", 10],
  ["Finish a Handbook chapter", 10],
] as const;

/** A rank shield: one to four chevrons; the upper four ranks filled, with the orange bubble on top. Draws itself
 * when its section scrolls in (.draw in globals.css). */
export function Shield({ tier, size = 56 }: { tier: number; size?: number }) {
  const filled = tier >= 4;
  const count = (tier % 4) + 1;
  const y0 = 57 - ((count - 1) * 12.5) / 2;
  return (
    <svg viewBox="0 0 100 115" width={size} height={size * 1.15} aria-hidden className="draw overflow-visible" style={{ "--t": tier } as React.CSSProperties}>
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
          stroke={filled ? "var(--surface)" : "var(--ink)"}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {filled && <circle className="draw-bubble" cx={50} cy={14} r={11} fill="var(--accent)" />}
    </svg>
  );
}

/** The streak flame with its flicker (.flame in globals.css; still under reduced motion). */
function Flame() {
  return (
    <svg viewBox="0 0 40 48" width={40} height={48} aria-hidden className="flame">
      <path d="M20 4 C31 18 33 34 20 46 C7 34 9 18 20 4 Z" fill="var(--accent)" />
      <path className="flame-tongue" d="M20 22 C26 30 26 38 20 44 C14 38 14 30 20 22 Z" fill="var(--surface)" opacity={0.85} />
    </svg>
  );
}

export function GameSection() {
  return (
    <section id="climb" className="mx-auto max-w-6xl px-4 py-28 sm:px-6 sm:py-36">
      <div data-reveal>
        <p className="font-mono text-[11px] tracking-[0.2em] text-muted uppercase">Come back tomorrow</p>
        <h2 className="mt-4 max-w-[20ch] text-[clamp(32px,5vw,56px)] leading-[1.02] font-bold tracking-[-0.035em]">Every day you log moves you up.</h2>
        <p className="mt-6 max-w-[52ch] text-[17px] leading-relaxed text-muted">
          EXP is counted on the server from what you actually log, once a day each, so it cannot be farmed. Nothing pays you to train more than your plan
          asks, or to eat less.
        </p>
      </div>

      <div data-reveal style={{ "--i": 1 } as React.CSSProperties} className="mt-14 rounded-[28px] border border-line bg-surface-2/60 p-1.5">
        <div className="rounded-[22px] border border-line bg-surface p-6 sm:p-8">
          <p className="font-mono text-[11px] tracking-[0.15em] text-muted uppercase">Eight ranks, level 1 to 100+</p>
          <ol className="mt-6 grid grid-cols-4 gap-y-8 sm:grid-cols-8">
            {ranks.map(([name, from], i) => (
              <li key={name} className="flex flex-col items-center gap-2">
                <Shield tier={i} />
                <span className="text-[14px] font-semibold">{name}</span>
                <span className="font-mono text-[11px] text-muted">LV {from}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-[1fr_1.3fr]">
        <div data-reveal style={{ "--i": 2 } as React.CSSProperties} className="rounded-2xl border border-line bg-surface p-6">
          <div className="flex items-center gap-4">
            <Flame />
            <p className="text-[20px] font-bold tracking-tight">A streak that forgives</p>
          </div>
          <p className="mt-4 text-[15px] leading-relaxed text-muted">
            Any EXP keeps the day. Every 7 days in a row adds 10% to the day&apos;s EXP, up to 50%, and earns a freeze that covers one missed day. Hold up to
            two.
          </p>
          <p className="mt-4 text-[15px] leading-relaxed text-muted">
            A weekly challenge, a monthly season with its own ranks, and 18 badges. An opt-in friends board shows only the name you choose.
          </p>
        </div>
        <div data-reveal style={{ "--i": 3 } as React.CSSProperties} className="rounded-2xl border border-line bg-surface p-6">
          <p className="font-mono text-[11px] tracking-[0.15em] text-muted uppercase">Daily quests</p>
          <ul className="mt-4">
            {quests.map(([q, exp], i) => (
              <li key={q} className="quest flex items-center gap-3 border-t border-line py-3 first:border-t-0" style={{ "--q": i } as React.CSSProperties}>
                <span className="quest-check grid h-5 w-5 shrink-0 place-items-center rounded-full border-[1.5px] border-muted/60" />
                <span className="flex-1 text-[15px]">{q}</span>
                <span className="font-mono text-[12px] text-muted">+{exp}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

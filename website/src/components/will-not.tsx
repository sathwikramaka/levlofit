/** What the app refuses to do. Each line is a rule of the app or the privacy page, not a slogan. */
const lines = [
  ["Promise you a body by a date.", "It shows what studies found and what your own numbers do."],
  ["Change your plan behind your back.", "Once your plan is made, a change to your days, your goal or your food waits for your yes."],
  ["Make you pay for a missed day.", "Your plan stays as it is, and nothing extra is added the next day."],
  ["Pretend to be a person, or a doctor.", "It is software, and when something needs a doctor it says so."],
  ["Sell what it knows about you.", "You can delete your account at any time, and your plans, logs and photos go with it."],
] as const;

export function WillNot() {
  return (
    <section id="promise" className="mx-auto max-w-[1360px] px-5 py-24 sm:px-8 sm:py-36" aria-labelledby="promise-title">
      <h2 id="promise-title" className="section-title max-w-[15ch]">
        Five things it will not do.
      </h2>
      <ol className="mt-14 sm:mt-20">
        {lines.map(([what, why]) => (
          <li key={what} className="grid gap-2 border-t border-line py-7 lg:grid-cols-[1.3fr_1fr] lg:items-baseline lg:gap-10">
            <h3 className="text-[clamp(24px,3vw,40px)] leading-[1.12] font-bold tracking-[-0.025em]">{what}</h3>
            <p className="max-w-[46ch] text-[17px] leading-relaxed text-muted">{why}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

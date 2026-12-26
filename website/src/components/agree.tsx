import { BadDay } from "@/components/bad-day";

/** What the coach agrees with a person, and when it comes back to it. Every line is something the app does: the plan page's
 * question (app/lib/onboarding.dart), the talk about the reason (_shared/talk.ts), and the reviews (_shared/reviews.ts). */
const talks = [
  ["Before you start", "“Can you do this week?”", "Your plan ends with that question. If you are not sure, it takes a day off or makes the sessions shorter, right there."],
  ["In the first days", "“What usually gets in the way?”", "It also asks what is the least you can still do on a bad day. After a missed session it brings back that small thing, not the whole plan."],
  ["Every week", "“How was your week?”", "What you did, what was hard, and one thing for next week. If life got in the way two weeks in a row, it offers a day less. After three full weeks it offers the day back."],
  ["Every month", "“Can you keep this plan up for 4 more weeks?”", "You look back at the month together, and it asks whether its own coaching helps you. Every third month it asks if your goal is still the right one."],
] as const;

export function Agree() {
  return (
    <section id="agree" className="bg-surface" aria-labelledby="agree-title">
      <div className="mx-auto max-w-[1360px] px-5 py-24 sm:px-8 sm:py-36">
      <h2 id="agree-title" className="section-title max-w-[15ch]">
        You decide. It remembers.
      </h2>
      <ol className="mt-14 border-b border-line sm:mt-20">
        {talks.map(([when, ask, text]) => (
          <li key={when} className="grid gap-2 border-t border-line py-8 lg:grid-cols-[190px_1.1fr_1fr] lg:gap-10 lg:py-10">
            <p className="text-[16px] font-semibold text-muted lg:pt-2">{when}</p>
            <h3 className="text-[clamp(26px,3vw,40px)] leading-[1.12] font-bold tracking-[-0.025em]">{ask}</h3>
            <p className="max-w-[46ch] text-[17px] leading-relaxed text-muted lg:pt-1.5">{text}</p>
          </li>
        ))}
      </ol>
      <p className="mt-8 max-w-[52ch] text-[17px] leading-relaxed">You can skip any question. Once your plan is made, your days, your goal and your food only change when you say yes.</p>
      <BadDay />
      </div>
    </section>
  );
}

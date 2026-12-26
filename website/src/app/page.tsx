import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { DownloadSection, webAppUrl } from "@/components/download";
import { Hero } from "@/components/hero";
import coach from "@/screens/coach.webp";
import food from "@/screens/food.webp";
import progress from "@/screens/progress.webp";
import train from "@/screens/train.webp";

// One short page that leads to the download (owner decision 2026-12-26): what the app does in four points, the questions
// people have before they install, and the button. Detail about features belongs in the app.
// Pictures are imported, so a new one gets a new address and no browser keeps showing the old one.
const points: [StaticImageData, string, string, string][] = [
  [coach, "A coach you can tell things", "A wedding tonight, exams, a bad week. It answers from your plan, and changes nothing until you say yes.", "Levlofit AI answers a question about a wedding tonight with what to eat before and what to put on the first plate"],
  [train, "One set at a time", "The weight in big type, last time’s numbers under it, and the rest counting down. At home, in a hostel or in a gym.", "The workout screen: a deadlift with its weight, the sets so far and the rest timer running"],
  [food, "Indian meals, in portions", "Rotis, bowls and glasses from your kitchen, hostel or mess, with enough protein. Your allergies are left out.", "The Food screen: the meals planned today and the protein they bring"],
  [progress, "Your own numbers", "What each lift was when you began and what it is now. One missed session does not undo a week.", "The Progress screen: what the bench press was at the start and is now, and the weeks kept"],
];

const faqs: [string, React.ReactNode][] = [
  ["Do I have to be fit, or have a gym?", "No. You start where you are: at home, in a hostel room or in a gym. The first session is easy on purpose, and you can make the week smaller before it begins."],
  [
    "Is the coach a person?",
    <>
      No. Levlofit AI is software. Your calories, protein and sessions are set by fixed rules, not by the AI. It explains them and answers your questions. It can make
      mistakes, and it is not a doctor. The <Link href="/privacy" className="font-semibold text-ink underline underline-offset-4">privacy page</Link> lists what it gets to see.
    </>,
  ],
  [
    "I have an allergy or a health condition. Can I use it?",
    "Tell it when you sign up. Foods you cannot eat are left out of every suggestion. Heart symptoms, pregnancy and conditions that limit exercise put a doctor’s visit first. With kidney disease it does not plan your meals: a renal dietitian should.",
  ],
  ["Will it message me all day?", "No. Two messages a day unless you change it. You choose which kinds, at what times, and the hours it must stay quiet."],
  [
    "Is the download safe?",
    "It comes only from this website, signed with Levlofit’s own key. Android installs updates only when they carry the same signature. It is not on the Play Store yet.",
  ],
  [
    "Does it work on iPhone?",
    webAppUrl
      ? "Yes, from Safari: open Levlofit there and add it to your Home Screen. Same account and plans. The coach’s messages, other reminders and step counts are Android only for now."
      : "Not yet. Levlofit is Android only for now.",
  ],
];

export default function Home() {
  return (
    <main id="main" className="overflow-x-clip">
      <Hero />

      <section id="what" className="scene-dark" data-tone="dark" aria-labelledby="what-title">
        <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 sm:py-28">
          <h2 id="what-title" className="section-title max-w-[16ch]">
            A coach for your training and your food.
          </h2>
          <ul className="shots mt-10 sm:mt-16" tabIndex={0} aria-label="What the app does">
            {points.map(([picture, title, text, alt]) => (
              <li key={title}>
                <div className="phone">
                  <Image src={picture} alt={alt} unoptimized className="h-auto w-full" />
                </div>
                <h3 className="mt-6 text-[21px] leading-tight font-bold tracking-[-0.015em]">{title}</h3>
                <p className="mt-2 max-w-[34ch] text-[16px] leading-relaxed text-muted">{text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-10 text-[14px] leading-relaxed text-muted">Sample account. Exercise animations by AscendAPI (ExerciseDB).</p>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 sm:py-28" aria-labelledby="faq-title">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
          <h2 id="faq-title" className="section-title max-w-[9ch] !text-[clamp(30px,4vw,56px)]">
            Before you install
          </h2>
          <div>
            {faqs.map(([q, a]) => (
              <details key={q} className="faq group border-t border-line last:border-b">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-5 text-[19px] font-semibold tracking-[-0.01em] [&::-webkit-details-marker]:hidden">
                  {q}
                  <span aria-hidden className="faq-dot" />
                </summary>
                <p className="max-w-[62ch] pb-7 text-[16px] leading-relaxed text-muted">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <DownloadSection />
    </main>
  );
}

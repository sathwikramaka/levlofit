import Image from "next/image";
import Link from "next/link";
import { Answers } from "@/components/answers";
import { DownloadSection, webAppUrl } from "@/components/download";
import { Day } from "@/components/day";
import { Agree } from "@/components/agree";
import { Estimate } from "@/components/estimate";
import { Hero } from "@/components/hero";
import { RunSteps } from "@/components/run-steps";
import { Shelf } from "@/components/shelf";
import { TodayChapter } from "@/components/today-chapter";
import { Week } from "@/components/week";
import { WeeksKept } from "@/components/weeks-kept";
import { chapters, spines } from "@/lib/handbook";

const shots = [
  ["focus", "One set at a time", "The weight in big type, last time’s numbers under it, and the rest counting down.", "The workout screen: loaded squat, set 2 of 3 at 62.5 kg, a new best of 62.5 kg × 8 beside last time’s 60 kg × 8, with the rest timer running"],
  ["recap", "What you worked", "Minutes, sets and weight lifted, with the muscles marked on the body.", "The end of a session: 51 minutes, 18 sets, 6.4 tonnes lifted, with thighs, arms, chest and back marked on the body"],
  ["progress", "Stronger, in plain numbers", "What each lift was when you began and what it is now, and the weeks you kept.", "The Progress screen: squat from 30 to 47.5 kg since 21 November, two more lifts, and 5 of the last 6 weeks kept"],
] as const;

// Names as the Indian Food Composition Tables 2017 give them (supabase/migrations/20260929170000_foods_ifct2017.sql).
const foods = [
  ["Rajmah", "Bajra", "Drumstick", "Amla", "Lotus root", "Khoa"],
  ["Horse gram", "Ragi", "Curry leaves", "Paneer", "Sapota", "Jowar"],
  ["Moth bean", "Custard apple", "Mustard leaves", "Jaggery", "Tamarind"],
];

const kitchen = [
  ["Your kitchen, or none", "A full stove, a kettle in a hostel room, or a mess where you do not choose. The plan uses what you have and fills the gaps."],
  ["Allergies come first", "They are asked before anything is planned and taken out of every suggestion, also the ones you type in yourself."],
  ["Portions you can serve", "Rotis, bowls and glasses, with the grams beside them. Vegetarian, eggitarian, vegan or non-vegetarian."],
];

const faqs = [
  [
    "Do I have to be fit, or have a gym?",
    "No. You start where you are: at home, in a hostel room or in a gym. The first session is easy on purpose, and you can make the week smaller before it begins.",
  ],
  [
    "Will I get results?",
    "Nobody can promise you that. What helps most people is training most weeks, adding a little over time and eating enough protein, and the app is built around those three. It shows you your own numbers, so you can judge for yourself.",
  ],
  [
    "Will it message me all day?",
    "No. Two messages a day unless you change it, from one to four. You choose which kinds, at what times, and the hours it must stay quiet. If you miss sessions and go silent, it stops writing.",
  ],
  [
    "Is the coach a person?",
    "No. Levlofit AI is software. Your calories, protein and sessions are set by fixed rules, not by the AI. It explains them, answers your questions, and changes the plan only after you say yes. It is not a doctor, and it says so when you need one.",
  ],
  ["I have an allergy. Is that covered?", "Allergies and intolerances are asked before your diet. Foods that contain them are removed from every suggestion, including ones you type in yourself."],
  [
    "I have a health condition. Can I use it?",
    "Tell it when you sign up. Heart symptoms, pregnancy and conditions that limit exercise put a doctor’s visit first. With kidney disease it does not plan your meals at all: a renal dietitian should, and the app keeps your food diary to show them.",
  ],
  [
    "What does the AI get to see?",
    "What you type, your first name, your plan and a short summary of your logs. When you talk about food, also your allergies and the food-related health conditions you chose. In a chat it does not get your email, your photos or the weight you logged, though your calorie target gives a rough idea of it. The privacy page lists everything.",
  ],
  ["Can I delete my account?", "Yes, from the account menu at any time. Your profile, plans and logs are deleted with it."],
  ["Why is it not on the Play Store?", "We share the app straight from this website first. A store listing may follow."],
  [
    "Is the download safe?",
    "It comes only from this website, signed with Levlofit’s own key. Android installs updates only when they carry the same signature, and the SHA-256 checksum next to the button lets you check the file.",
  ],
  [
    "Does it work on iPhone?",
    webAppUrl
      ? "Yes. iPhones cannot install Android apps, so on iPhone you open Levlofit in Safari and add it to your Home Screen. Same account, plans and data. The coach’s messages, other reminders and step counts are Android only for now."
      : "Not yet. Levlofit is Android only for now.",
  ],
];

export default function Home() {
  return (
    <main id="main" className="overflow-x-clip">
      {/* One orange behind both: on some screens the dark page showed between them as a thin line. */}
      <div className="scene-orange">
        <Hero />
        <Day />
      </div>
      <Week />
      <Answers />
      <Estimate />
      <Agree />

      <section id="gym" className="scene-dark" data-tone="dark" aria-labelledby="gym-title">
        <div className="mx-auto max-w-[1360px] px-5 py-24 sm:px-8 sm:py-36">
          <h2 id="gym-title" className="section-title max-w-[14ch]">
            In the gym it stays out of the way.
          </h2>
          <ul className="shots mt-14 lg:mt-24" tabIndex={0} aria-label="Screens of the app">
            {shots.map(([file, title, text, alt]) => (
              <li key={file}>
                <div className="phone">
                  <Image src={`/screens/${file}.webp`} alt={alt} width={960} height={2132} unoptimized className="h-auto w-full" />
                </div>
                <h3 className="mt-6 text-[21px] font-bold tracking-[-0.015em]">{title}</h3>
                <p className="mt-1.5 max-w-[34ch] text-[16px] leading-relaxed text-muted">{text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-12 max-w-[60ch] text-[14px] leading-relaxed text-muted">Sample account. Exercise animations by AscendAPI (ExerciseDB).</p>
        </div>
      </section>

      <RunSteps />

      <section id="food" className="py-24 sm:py-36" aria-labelledby="food-title">
        <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
          <h2 id="food-title" className="section-title max-w-[13ch]">
            It knows what is in your kitchen.
          </h2>
        </div>
        <div aria-hidden className="names mt-14 sm:mt-20">
          {foods.map((row) => (
            <p key={row[0]}>{row.join("\u2003")}</p>
          ))}
        </div>
        <div className="mx-auto mt-14 grid max-w-[1360px] gap-14 px-5 sm:mt-20 sm:px-8 lg:grid-cols-[minmax(0,340px)_1fr] lg:gap-24">
          <div className="phone mx-auto w-full max-w-[300px] lg:max-w-none">
            <Image src="/screens/diet.webp" alt="The Food screen: four meals planned today, with enough protein, and breakfast of two dosas, milk and papaya first" width={960} height={2132} unoptimized className="h-auto w-full" />
          </div>
          <div className="self-center">
            <p className="max-w-[36ch] text-[clamp(22px,2.6vw,34px)] leading-[1.25] font-semibold tracking-[-0.02em]">
              509 Indian foods from the Indian Food Composition Tables 2017 of the National Institute of Nutrition, more everyday foods from the USDA, and 16 home-cooked dishes added up from their ingredients.
            </p>
            <dl className="mt-10 border-b border-line">
              {kitchen.map(([t, d]) => (
                <div key={t} className="grid gap-1.5 border-t border-line py-6 sm:grid-cols-[210px_1fr] sm:gap-8">
                  <dt className="text-[17px] font-bold">{t}</dt>
                  <dd className="text-[16px] leading-relaxed text-muted">{d}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section id="handbook" className="bg-surface" aria-labelledby="handbook-title">
        <div className="mx-auto max-w-[1360px] px-5 pt-24 pb-20 sm:px-8 sm:pt-36">
          <div className="grid gap-12 lg:grid-cols-[1fr_minmax(0,380px)] lg:items-end lg:gap-20">
            <div>
              <h2 id="handbook-title" className="section-title max-w-[12ch]">
                {chapters.length} chapters of why.
              </h2>
              <p className="mt-6 max-w-[46ch] text-[17px] leading-relaxed text-muted">
                Training, food, recovery and habits in plain words, with sources named. Read it here or in the app.{" "}
                <Link href="/handbook" className="font-semibold whitespace-nowrap text-ink underline underline-offset-4">
                  Open the Handbook
                </Link>
              </p>
            </div>
            <TodayChapter spines={spines} />
          </div>
          <div className="mt-10 sm:mt-12">
            <Shelf spines={spines} />
          </div>
        </div>
      </section>

      <WeeksKept />

      <section id="faq" className="mx-auto max-w-[1360px] px-5 pb-24 sm:px-8 sm:pb-36" aria-labelledby="faq-title">
        <div className="grid gap-12 border-t border-line pt-20 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
          <h2 id="faq-title" className="text-[clamp(30px,3.6vw,46px)] leading-[1.05] font-bold tracking-[-0.03em]">
            Before you install
          </h2>
          <div>
            {faqs.map(([q, a]) => (
              <details key={q} className="faq group border-t border-line first:border-t-0">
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

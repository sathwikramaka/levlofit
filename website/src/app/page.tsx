import Image from "next/image";
import Link from "next/link";
import { Estimate } from "@/components/estimate";
import { GameSection } from "@/components/game-section";
import { PlanStory } from "@/components/plan-story";
import { chapters } from "@/lib/handbook";
import { DownloadButton, DownloadSection, IPhoneButton, webAppUrl } from "@/components/download";
import { Vial } from "@/components/vial";
import { Wordmark } from "@/components/wordmark";

/** Splits a headline into words that rise one by one (see .word in globals.css). */
function Rise({ text, offset = 0 }: { text: string; offset?: number }) {
  return text.split(" ").map((w, i) => (
    <span key={i} className="word">
      <span style={{ "--i": i + offset } as React.CSSProperties}>{w}&nbsp;</span>
    </span>
  ));
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-[11px] tracking-[0.2em] text-muted uppercase">{children}</p>;
}

/** Double-bezel frame from DESIGN.md: an outer tray holding an inner core. */
function Bezel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[28px] border border-line bg-surface-2/60 p-1.5 ${className}`}>
      <div className="h-full rounded-[22px] border border-line bg-surface p-6 sm:p-8">{children}</div>
    </div>
  );
}

/** The app in use, recorded from its own web build with a sample account on a local test stack at 7 am: Today, focus
 * mode with the rest timer, the session recap, the streak and a level-up, looping in a phone frame (13 s, silent). Its first frame sits underneath as a still, which is all that shows with reduced motion. */
function PhoneMock() {
  return (
    <figure className="float relative w-[220px] sm:w-[250px]">
      <div className="rounded-[48px] border border-line bg-surface-2 p-2.5">
        <div className="relative aspect-[480/1040] overflow-hidden rounded-[40px] border border-line bg-bg">
          <Image src="/screens/app-loop-poster.webp" alt="" fill sizes="340px" unoptimized priority className="object-cover" />
          <video
            className="hero-video absolute inset-0 h-full w-full object-cover"
            src="/screens/app-loop.mp4"
            poster="/screens/app-loop-poster.webp"
            autoPlay
            muted
            loop
            playsInline
            aria-label="Levlofit in use with the sample account Anand on a weekday morning: today's session, focus mode with the rest timer, the session recap with the muscles it worked, a 24-day streak and a level-up to Level 8"
          />
        </div>
      </div>
      <figcaption className="mt-3 text-center font-mono text-[10px] tracking-[0.2em] whitespace-nowrap text-muted">THE REAL APP, SAMPLE ACCOUNT</figcaption>
    </figure>
  );
}

/** The hero's scene: a tall window onto a training morning (corridor, stairs, rooftop sun; generated footage of places,
 * no people), with the real app in front of it. Reduced motion shows the first frame only. */
function HeroScene() {
  return (
    <div className="relative mx-auto w-full max-w-[500px] pb-14 sm:pb-16">
      <div className="parallax-far relative ml-auto aspect-[9/16] w-[80%] overflow-hidden rounded-[40px] border border-line">
        <Image src="/screens/hero-world-poster.webp" alt="" fill sizes="360px" unoptimized priority className="object-cover" />
        <video className="hero-video world-video absolute inset-0 h-full w-full object-cover" src="/screens/hero-world.mp4" poster="/screens/hero-world-poster.webp" autoPlay muted loop playsInline aria-hidden />
        <div className="absolute inset-0 bg-bg/25" />
      </div>
      <div className="parallax-near absolute bottom-0 left-0">
        <PhoneMock />
      </div>
    </div>
  );
}

const sources = [
  ["WHO", "Physical activity guidelines, 2020"],
  ["ACSM", "Exercise testing and prescription"],
  ["ISSN", "Position stands on protein and creatine"],
  ["ICMR-NIN", "Indian Food Composition Tables, 2017"],
  ["Lally et al.", "How long habits take to form, 2010"],
];

const also = [
  ["Levlofit AI", "Remembers what you tell it, reads the progress you log, explains your plan in plain words, and changes it only after you say yes."],
  ["Muscle map", "Tap a muscle on the body to see the moves that train it, each with an animated demo."],
  ["Body check, if you want it", "One photo gives posture notes and what to train more. The photo is never saved."],
  ["Strength and running", "Lift and run in one week: easy runs, lifting first, hard days apart. Every rule shows its source and how strong the evidence is."],
];

const faqs = [
  [
    "Where do the numbers come from?",
    "From published sources, not from an AI. Protein, calories, activity minutes and food limits are calculated by fixed rules, and each rule names its source.",
  ],
  [
    "What does Levlofit AI do?",
    "It explains your plan in plain words, answers questions about it and reads the progress you log. It never sets your numbers itself: when a different body goal, pace or number of training days makes sense, it proposes it, and the plan is rebuilt by its fixed rules only after you say yes. It is not a doctor. If your health check needs a doctor, it says so.",
  ],
  ["I have an allergy. Is that covered?", "Allergies and intolerances are asked before your diet. Foods that contain them are removed from every suggestion, including ones you type in yourself."],
  ["Can I delete my account?", "Yes, from the account menu at any time. Your profile, plans and logs are deleted with it."],
  ["Why is it not on the Play Store?", "We share the app straight from this website first. A store listing may follow."],
  [
    "Is the download safe?",
    "It comes only from this website, signed with Levlofit's own key. Android installs updates only when they carry the same signature, and the SHA-256 checksum next to the button lets you check the file.",
  ],
  [
    "Does it work on iPhone?",
    webAppUrl
      ? "Yes. iPhones cannot install Android apps, so on iPhone you open Levlofit in Safari and add it to your Home Screen. Same account, plans and data. Reminders while the app is closed and step counts are Android only for now."
      : "Not yet. Levlofit is Android only for now.",
  ],
];

export default function Home() {
  return (
    <>
      <div className="intro" aria-hidden>
        <Wordmark className="text-[34px]" />
      </div>
      <main id="main" className="overflow-x-clip">
        {/* Hero */}
        {/* The hero is a dark scene in both themes: the footage and the phone are lit like a film still. */}
        <div className="scene-dark">
        <section id="top" className="relative mx-auto grid min-h-[100dvh] max-w-6xl items-center gap-16 px-4 pt-36 pb-24 sm:px-6 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-3 font-mono text-[11px] tracking-[0.2em] text-muted uppercase">
              <Vial />
              Find your level
            </p>
            <h1 className="mt-7 text-[clamp(44px,8vw,92px)] leading-[0.95] font-bold tracking-[-0.045em]">
              <Rise text="Train with" />
              <br />
              <span className="text-accent-text">
                <Rise text="reasons." offset={2} />
              </span>
            </h1>
            <p data-reveal style={{ "--i": 3 } as React.CSSProperties} className="mt-7 max-w-[34ch] text-[18px] leading-relaxed text-muted">
              Levlofit checks your answers before it builds anything, then shows you why. Every rule comes from a source you can read.
            </p>
            <div data-reveal style={{ "--i": 4 } as React.CSSProperties} className="mt-9 flex flex-wrap gap-3">
              <DownloadButton compact />
              <IPhoneButton />
              <a
                href="#how"
                className="inline-flex h-12 items-center rounded-xl border border-ink px-5 text-[16px] font-semibold transition-colors duration-300 ease-spring hover:bg-ink hover:text-on-ink"
              >
                See how it works
              </a>
            </div>
          </div>
          <div data-reveal style={{ "--i": 2 } as React.CSSProperties}>
            <HeroScene />
          </div>
          {/* Scroll cue and the brand idea: the bubble finds its level as the page moves. */}
          <div aria-hidden className="absolute bottom-10 left-1/2 hidden w-[220px] -translate-x-1/2 sm:block">
            <div className="relative h-[18px] overflow-hidden rounded-full border border-line bg-surface-2">
              <span className="absolute inset-y-0 left-1/2 w-px bg-muted/50" />
              <span className="absolute inset-y-0 left-[38%] w-px bg-muted/25" />
              <span className="absolute inset-y-0 left-[62%] w-px bg-muted/25" />
              <span className="level-bubble absolute top-1/2 left-1/2 h-[10px] w-[22px] rounded-full bg-accent" />
            </div>
          </div>
        </section>
        </div>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-6xl px-4 py-28 sm:px-6 sm:py-36">
          <div data-reveal>
            <Eyebrow>How it works</Eyebrow>
            <h2 className="mt-4 max-w-[18ch] text-[clamp(32px,5vw,56px)] leading-[1.02] font-bold tracking-[-0.035em]">It does not just take your word for it.</h2>
          </div>
          <PlanStory />
          <div className="mt-20 border-t border-line pt-10">
            <div data-reveal>
              <Eyebrow>Where the rules come from</Eyebrow>
            </div>
            <ul className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-5">
              {sources.map(([org, what], i) => (
                <li key={org} data-reveal style={{ "--i": i } as React.CSSProperties}>
                  <p className="text-[17px] font-bold">{org}</p>
                  <p className="mt-1 text-[14px] leading-snug text-muted">{what}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <GameSection />

        {/* Also inside: one graphite band, four columns, no cards. */}
        <section id="also" className="bg-ink text-on-ink">
          <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-28">
            <div data-reveal>
              <p className="font-mono text-[11px] tracking-[0.2em] uppercase opacity-60">Also inside</p>
            </div>
            <ul className="mt-10 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
              {also.map(([t, b], i) => (
                <li key={t} data-reveal style={{ "--i": i } as React.CSSProperties} className="border-t border-current/20 pt-6">
                  <p className="font-mono text-[13px] text-accent">{String(i + 1).padStart(2, "0")}</p>
                  <p className="mt-4 text-[20px] font-bold tracking-tight">{t}</p>
                  <p className="mt-2 text-[15px] leading-relaxed opacity-70">{b}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Handbook */}
        <section id="handbook" className="border-y border-line bg-surface/50">
          <div className="mx-auto grid max-w-6xl gap-14 px-4 py-28 sm:px-6 sm:py-36 lg:grid-cols-[1fr_1.1fr]">
            <div data-reveal>
              <Eyebrow>The Handbook</Eyebrow>
              <h2 className="mt-4 text-[clamp(32px,5vw,56px)] leading-[1.02] font-bold tracking-[-0.035em]">Know why, not just what.</h2>
              <p className="mt-6 max-w-[42ch] text-[17px] leading-relaxed text-muted">
                A chapter-wise guide to training and food. Why an exercise matters, how to do it with good form, what it is good and bad for. Visual, searchable,
                and cited.
              </p>
            </div>
            <div data-reveal style={{ "--i": 1 } as React.CSSProperties}>
              <Bezel>
                <p className="mb-3 font-mono text-[11px] tracking-[0.15em] text-muted uppercase">{chapters.length} chapters, here and in the app</p>
                <ol>
                  {chapters.filter((c, i) => i === 0 || chapters[i - 1].part !== c.part).map((c) => (
                    <li key={c.slug} className="border-t border-line first:border-t-0">
                      <Link href={`/handbook/${c.slug}`} className="group flex items-center gap-4 py-3.5">
                        <span className="w-6 font-mono text-[12px] text-muted">{c.part}</span>
                        <span className="flex-1 text-[15px] font-semibold group-hover:underline group-hover:underline-offset-4">{c.title}</span>
                        <span className="font-mono text-[12px] text-muted">{c.minutes} min</span>
                      </Link>
                    </li>
                  ))}
                </ol>
                <Link href="/handbook" className="mt-4 inline-block text-[15px] font-semibold underline underline-offset-4">
                  All chapters
                </Link>
              </Bezel>
            </div>
          </div>
        </section>

        {/* Indian food */}
        <section id="food" className="mx-auto max-w-6xl px-4 py-28 sm:px-6 sm:py-36">
          <div data-reveal>
            <Eyebrow>Built for Indian kitchens</Eyebrow>
            <h2 className="mt-4 max-w-[20ch] text-[clamp(32px,5vw,56px)] leading-[1.02] font-bold tracking-[-0.035em]">Dal, paneer and rajma. Measured properly.</h2>
          </div>
          <div className="mt-14 grid gap-4 md:grid-cols-[1.4fr_1fr]">
            <div data-reveal>
              <Bezel className="h-full">
                <p className="font-mono text-[64px] leading-none font-medium tracking-tight sm:text-[88px]">542</p>
                <p className="mt-4 max-w-[40ch] text-[16px] leading-relaxed text-muted">
                  Indian foods from the Indian Food Composition Tables 2017, by the ICMR National Institute of Nutrition. Protein, energy and more per 100 g.
                </p>
              </Bezel>
            </div>
            <div className="grid gap-4">
              {[
                ["Allergies first", "Asked before your diet, and removed from every suggestion."],
                ["Hostel or PG mess", "Tell it which meals come from the mess. The plan works around them and fills the gaps."],
                ["Veg, egg or non-veg", "Vegetarian, eggitarian, vegan or non-vegetarian: your choice shapes every meal."],
              ].map(([t, b], i) => (
                <div key={t} data-reveal style={{ "--i": i + 1 } as React.CSSProperties} className="rounded-2xl border border-line bg-surface p-5">
                  <p className="text-[16px] font-bold">{t}</p>
                  <p className="mt-1 text-[14px] leading-relaxed text-muted">{b}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Estimate */}
        <section id="estimate" className="mx-auto max-w-6xl px-4 py-28 sm:px-6 sm:py-36">
          <div data-reveal>
            <Eyebrow>Try the numbers</Eyebrow>
            <h2 className="mt-4 max-w-[20ch] text-[clamp(32px,5vw,56px)] leading-[1.02] font-bold tracking-[-0.035em]">See your daily target before you install.</h2>
          </div>
          <div data-reveal className="mt-14" style={{ "--i": 1 } as React.CSSProperties}>
            <Estimate />
          </div>
        </section>

        <DownloadSection />

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-3xl px-4 py-28 sm:px-6 sm:py-36">
          <div data-reveal>
            <Eyebrow>Questions</Eyebrow>
            <h2 className="mt-4 text-[clamp(32px,5vw,56px)] leading-[1.02] font-bold tracking-[-0.035em]">Straight answers.</h2>
          </div>
          <div className="mt-12">
            {faqs.map(([q, a], i) => (
              <details key={q} data-reveal style={{ "--i": i } as React.CSSProperties} className="group border-t border-line last:border-b">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-5 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
                  {q}
                  <span className="relative grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line transition-colors duration-300 group-open:bg-ink group-open:text-on-ink">
                    <span className="absolute h-[1.5px] w-3 bg-current" />
                    <span className="absolute h-3 w-[1.5px] bg-current transition-transform duration-500 ease-spring group-open:rotate-90" />
                  </span>
                </summary>
                <p className="pb-6 text-[16px] leading-relaxed text-muted">{a}</p>
              </details>
            ))}
          </div>
        </section>

      </main>

    </>
  );
}

import { CONTACT_EMAIL } from "./contact";

const groups: [string, React.ReactNode][] = [
  [
    "Levlofit",
    <>
      &copy; 2026 Levlofit. All rights reserved. The app, the Handbook, the plan rules, the design, the name and the logo are not open source. Installing
      the app gives you a personal right to use it under our terms; copying, changing or reselling it needs written permission.
    </>,
  ],
  [
    "Food data",
    <>
      USDA FoodData Central, U.S. Department of Agriculture, public domain (CC0 1.0). For 509 Indian foods, the names, groups and figures (energy, protein, carbohydrate, fat, fibre
      and eight vitamins and minerals) are taken from the Indian Food Composition Tables 2017, National Institute of Nutrition (ICMR), Hyderabad, through the
      open-source @ifct2017/compositions package (code: MIT). The tables are the Institute&rsquo;s work; it has not reviewed or endorsed Levlofit. Packaged food lookups: Open Food Facts (openfoodfacts.org), Open Database License
      (ODbL 1.0); a product is shown only to the person who looked it up and saved with the values they checked against the pack.
    </>,
  ],
  [
    "Exercise media",
    <>
      Animations and instructions: ExerciseDB by AscendAPI (free tier, credit required). Drawings: Everkinetic by Greg Priday, CC BY-SA 4.0, unmodified.
      Some animations: CDC Growing Stronger, public domain. Muscle map outlines: react-native-body-highlighter, &copy; 2022 ELABBASSI Hicham, MIT.
    </>,
  ],
  [
    "Research, fonts and software",
    <>
      Research search: Europe PMC (EMBL-EBI), MedlinePlus (US National Library of Medicine) and Wikipedia (CC BY-SA 4.0). Web search: Tavily. Articles and pages stay with their authors. Fonts: Geist, Geist Mono and Unbounded (SIL
      OFL 1.1). Icons: Phosphor (MIT). Built with Flutter, Supabase, Next.js and React under BSD, MIT and Apache 2.0 licences; full texts are in the app
      under Profile, Levlofit 1.0, Licences.
    </>,
  ],
];

/** Licences and credits at the bottom of every page (the footer), so nothing needs a separate page. */
export function Credits() {
  return (
    <section id="licences" aria-labelledby="licences-title" className="mx-auto max-w-[1360px] scroll-mt-28 border-t border-line px-5 py-10 sm:px-8">
      <h2 id="licences-title" className="text-[15px] font-bold">
        Licences and credits
      </h2>
      <dl className="mt-5 grid gap-6 text-[13px] leading-relaxed text-muted sm:grid-cols-2">
        {groups.map(([title, body]) => (
          <div key={title}>
            <dt className="font-semibold text-ink">{title}</dt>
            <dd className="mt-1">{body}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-[13px] text-muted">Own something used here and the credit is wrong or missing? Email {CONTACT_EMAIL} and we fix or remove it.</p>
    </section>
  );
}

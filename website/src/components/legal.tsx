import { CONTACT_EMAIL, CopyButton } from "./contact";
import { Field, PhoneContents } from "./field";

export type LegalSection = { id: string; title: string; body: React.ReactNode };

/** Shared layout for the privacy and terms pages: sticky contents on wide screens, plain reading column. */
export function LegalPage({ title, intro, updated, sections }: { title: string; intro: string; updated: string; sections: LegalSection[] }) {
  return (
    <main id="main">
      <Field>
        <h1 className="section-title">{title}</h1>
        <p className="mt-6 max-w-[52ch] text-[19px] leading-relaxed">{intro}</p>
        <p className="mt-3 text-[15px] text-muted">Last updated {updated}</p>
      </Field>

      <div className="mx-auto grid max-w-[1360px] gap-12 px-5 pt-12 pb-28 sm:px-8 lg:grid-cols-[240px_minmax(0,44rem)] lg:gap-20 lg:pt-20">
        <nav aria-label="On this page" className="hidden lg:block">
          <ol className="sticky top-28 space-y-1 border-l border-line">
            {sections.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="-ml-px block border-l border-transparent py-1.5 pl-4 text-[14px] text-muted transition-colors duration-300 hover:border-ink hover:text-ink">
                  {i + 1}. {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <article className="min-w-0">
          <PhoneContents title="On this page" items={sections.map((s) => ({ id: s.id, text: s.title }))} />
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className={i ? "border-t border-line py-10" : "pb-10"}>
              <h2 className="text-[24px] font-bold tracking-tight">
                {i + 1}. {s.title}
              </h2>
              <div className="legal mt-4 text-[16px] leading-[1.7] text-muted">{s.body}</div>
            </section>
          ))}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5">
            <div>
              <p className="text-[15px] font-semibold">Questions about this page?</p>
              <p className="mt-1 text-[14px] text-muted">{CONTACT_EMAIL}</p>
            </div>
            <CopyButton text={CONTACT_EMAIL} label="Copy email" />
          </div>
        </article>
      </div>
    </main>
  );
}

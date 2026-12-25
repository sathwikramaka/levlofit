/** The opening of an inner page: one flat colour field with a tilted lower edge and the bubble resting at its low end,
 * the same shape that opens a page of the app (field-* in globals.css). */
export function Field({ tone = "bar", children }: { tone?: "bar" | "orange"; children: React.ReactNode }) {
  return (
    <div className={`field scene-${tone}`} data-tone={tone}>
      <div className="mx-auto max-w-[1360px] px-5 pt-28 sm:px-8 sm:pt-36">{children}</div>
      <span aria-hidden className="field-ball" />
    </div>
  );
}

/** The contents list of a long page on a phone, where the rail beside the text has no room. */
export function PhoneContents({ title, items }: { title: string; items: { id: string; text: string }[] }) {
  if (items.length < 2) return null;
  return (
    <details className="faq mb-10 border-y border-line lg:hidden">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden className="faq-dot" />
      </summary>
      <ol className="pb-4">
        {items.map((i) => (
          <li key={i.id}>
            <a href={`#${i.id}`} className="flex min-h-11 items-center text-[16px] text-muted">{i.text}</a>
          </li>
        ))}
      </ol>
    </details>
  );
}

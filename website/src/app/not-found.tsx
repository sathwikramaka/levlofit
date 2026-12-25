import type { Metadata } from "next";
import Link from "next/link";
import { Field } from "@/components/field";
import { SearchButton } from "@/components/search";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <main id="main">
      <Field tone="orange">
        <h1 className="section-title">This page is not here.</h1>
        <p className="mt-6 max-w-[44ch] text-[18px] leading-relaxed font-medium">
          The address may be old or mistyped. Go to the{" "}
          <Link href="/" className="font-semibold underline underline-offset-4">home page</Link> or{" "}
          <Link href="/handbook" className="font-semibold underline underline-offset-4">the Handbook</Link>, or search for what you need.
        </p>
        <SearchButton />
      </Field>
    </main>
  );
}

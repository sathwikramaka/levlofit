import type { Metadata } from "next";
import Link from "next/link";
import { Field } from "@/components/field";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <main id="main">
      <Field tone="orange">
        <h1 className="section-title">This page is not here.</h1>
        <p className="mt-6 max-w-[44ch] text-[18px] leading-relaxed font-medium">
          The address may be old or mistyped. The Handbook is in the app now, not on this website.
        </p>
        <Link href="/" className="press mt-8 inline-flex h-14 items-center rounded-full bg-ink px-7 text-[17px] font-bold text-on-ink">
          Go to the home page
        </Link>
      </Field>
    </main>
  );
}

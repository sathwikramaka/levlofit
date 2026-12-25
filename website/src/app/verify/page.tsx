import type { Metadata } from "next";
import { CaptchaCheck } from "@/components/captcha-check";

export const metadata: Metadata = {
  title: "A quick check",
  description: "Levlofit checks that a real person is signing up.",
  robots: { index: false, follow: false },
};

// The sign-up bot check (owner request 2026-12-22). The app opens this page when Supabase asks for a captcha token,
// and the page hands the token back: to the Android or iPhone app through its own link, or to the web app by
// postMessage. Nothing is stored here.
export default function VerifyPage() {
  return (
    <main id="main" className="mx-auto max-w-xl px-5 pt-36 pb-28 sm:px-6">
      <h1 className="text-[clamp(34px,5vw,56px)] leading-[1.02] font-bold tracking-[-0.035em]">A quick check</h1>
      <p className="mt-4 text-[18px] text-muted">Levlofit makes sure every account belongs to a real person. This takes a few seconds.</p>
      <CaptchaCheck />
    </main>
  );
}

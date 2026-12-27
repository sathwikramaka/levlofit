"use client";

import { useEffect, useRef, useState } from "react";

// Cloudflare Turnstile (free). The site key is public; it is set at build time (tools/build_site.sh reads
// TURNSTILE_SITE_KEY). The secret key goes only in Supabase Auth's captcha setting, never here.
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
// Fixed return targets only, so this page can never be used to send a token anywhere else.
const APP_LINK = "com.levlofit.app://captcha-callback?captcha_token=";
const WEB_PREFIX = "levlofit-captcha:";

type Turnstile = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id?: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

type State = "loading" | "ready" | "done-app" | "done-web" | "error" | "off";

export function CaptchaCheck() {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State>(SITE_KEY ? "loading" : "off");
  const [link, setLink] = useState("");

  useEffect(() => {
    if (!SITE_KEY || !box.current) return;
    const target = new URLSearchParams(location.search).get("return") === "web" ? "web" : "app";
    const el = box.current;
    let widget: string | undefined;

    const done = (token: string) => {
      if (target === "web") {
        // The web app opened this page as a popup on the same site; hand the token to it only.
        window.opener?.postMessage(WEB_PREFIX + token, location.origin);
        setState("done-web");
        window.close();
        return;
      }
      const back = APP_LINK + encodeURIComponent(token);
      setLink(back);
      setState("done-app");
      location.href = back;
    };

    const render = () => {
      if (!window.turnstile || widget) return;
      widget = window.turnstile.render(el, {
        sitekey: SITE_KEY,
        action: "signup",
        callback: done,
        "error-callback": () => setState("error"),
        "expired-callback": () => window.turnstile?.reset(widget),
      });
      setState("ready");
    };

    if (window.turnstile) render();
    else {
      const s = document.createElement("script");
      s.src = SCRIPT;
      s.async = true;
      s.onload = render;
      s.onerror = () => setState("error");
      document.head.appendChild(s);
    }
  }, []);

  return (
    <div className="mt-10">
      <div ref={box} className="min-h-[70px]" />
      <p className="mt-6 text-[16px] text-muted" aria-live="polite">
        {state === "loading" && "Loading the check…"}
        {state === "ready" && "Tick the box if it asks. When it is done, Levlofit opens again by itself."}
        {state === "done-web" && "Done. You can close this window and go back to Levlofit."}
        {state === "error" && "The check could not load. Check your connection, then reload this page."}
        {state === "off" && "The check is not switched on yet. Go back to Levlofit and try again later."}
      </p>
      {state === "done-app" && (
        <a href={link} className="mt-4 inline-block rounded-full bg-accent px-6 py-3 font-semibold text-on-accent">
          Back to Levlofit
        </a>
      )}
    </div>
  );
}

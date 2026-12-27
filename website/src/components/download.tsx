// Direct APK download. The link, version, size and checksum come from build-time settings, so a new release only
// changes the environment (NEXT_PUBLIC_APK_URL, NEXT_PUBLIC_APK_VERSION, NEXT_PUBLIC_APK_SIZE, NEXT_PUBLIC_APK_SHA256),
// never this file. Without a URL the button says the download is coming instead of linking nowhere.
export const apk = {
  url: process.env.NEXT_PUBLIC_APK_URL ?? "",
  version: process.env.NEXT_PUBLIC_APK_VERSION ?? "",
  size: process.env.NEXT_PUBLIC_APK_SIZE ?? "",
  sha256: process.env.NEXT_PUBLIC_APK_SHA256 ?? "",
};

// iPhone and iPad cannot install an APK, and an App Store build needs a paid Apple account, so iOS gets the same app
// built for the web (Flutter web, app/build/web), added to the Home Screen from Safari. Hidden until the URL is set.
// The iPhone web app. The release build sets it (tools/build_site.sh); previews fall back to the live address, so the
// iPhone option never disappears from a build that was made without the variable.
export const webAppUrl = process.env.NEXT_PUBLIC_WEBAPP_URL || "https://levlofit.pages.dev/app/";

const DownloadIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
    <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" />
  </svg>
);

/** The main download button: orange on the page, graphite on an orange scene. */
export function DownloadButton({ onOrange = false }: { onOrange?: boolean }) {
  const base = "press inline-flex h-14 items-center gap-3 rounded-full px-7 text-[17px] font-bold";
  if (!apk.url) {
    return (
      <span aria-disabled className={`${base} cursor-not-allowed border border-line text-muted`}>
        <DownloadIcon />
        Android download coming soon
      </span>
    );
  }
  return (
    <a href={apk.url} download className={`${base} ${onOrange ? "bg-ink text-on-ink" : "bg-accent text-on-accent"}`}>
      <DownloadIcon />
      Download for Android
    </a>
  );
}

/** The hero's iPhone way in (the web app), so iPhone visitors need not scroll to the download section. */
export function IPhoneButton() {
  if (!webAppUrl) return null;
  return (
    <a
      href={webAppUrl}
      className="press inline-flex h-14 items-center rounded-full border-2 border-ink px-7 text-[17px] font-bold hover:bg-ink hover:text-on-ink"
    >
      Open on iPhone
    </a>
  );
}

/** Scanned from a computer, it opens this page's download on the phone. The address is the site's, never one version's file. */
const ScanCode = () => (
  <div className="hidden items-center gap-6 lg:flex">
    <svg viewBox="-3 -3 35 35" width="168" height="168" shapeRendering="crispEdges" role="img" aria-label="Code that opens levlofit.pages.dev on your phone" className="shrink-0 rounded-2xl bg-[#f0eee9]">
      <path fill="#0e0e10" d="M0 0h7v1h-7zM8 0h2v1h-2zM11 0h2v1h-2zM14 0h1v1h-1zM17 0h2v1h-2zM20 0h1v1h-1zM22 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM9 1h1v1h-1zM17 1h1v1h-1zM19 1h1v1h-1zM22 1h1v1h-1zM28 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM9 2h1v1h-1zM13 2h1v1h-1zM15 2h1v1h-1zM17 2h1v1h-1zM19 2h1v1h-1zM22 2h1v1h-1zM24 2h3v1h-3zM28 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM8 3h1v1h-1zM11 3h1v1h-1zM14 3h3v1h-3zM18 3h1v1h-1zM20 3h1v1h-1zM22 3h1v1h-1zM24 3h3v1h-3zM28 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM8 4h1v1h-1zM13 4h4v1h-4zM18 4h1v1h-1zM22 4h1v1h-1zM24 4h3v1h-3zM28 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1zM13 5h2v1h-2zM16 5h1v1h-1zM19 5h1v1h-1zM22 5h1v1h-1zM28 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM22 6h7v1h-7zM8 7h1v1h-1zM11 7h2v1h-2zM14 7h4v1h-4zM20 7h1v1h-1zM0 8h1v1h-1zM4 8h1v1h-1zM6 8h3v1h-3zM11 8h1v1h-1zM13 8h2v1h-2zM17 8h1v1h-1zM19 8h7v1h-7zM28 8h1v1h-1zM0 9h2v1h-2zM4 9h2v1h-2zM8 9h2v1h-2zM15 9h2v1h-2zM18 9h1v1h-1zM22 9h7v1h-7zM0 10h1v1h-1zM2 10h1v1h-1zM5 10h3v1h-3zM13 10h3v1h-3zM17 10h2v1h-2zM20 10h1v1h-1zM23 10h1v1h-1zM28 10h1v1h-1zM5 11h1v1h-1zM8 11h1v1h-1zM10 11h4v1h-4zM17 11h4v1h-4zM24 11h2v1h-2zM27 11h2v1h-2zM1 12h1v1h-1zM3 12h2v1h-2zM6 12h4v1h-4zM11 12h1v1h-1zM13 12h1v1h-1zM15 12h1v1h-1zM17 12h1v1h-1zM19 12h3v1h-3zM27 12h1v1h-1zM3 13h1v1h-1zM5 13h1v1h-1zM8 13h2v1h-2zM13 13h4v1h-4zM22 13h7v1h-7zM1 14h2v1h-2zM5 14h4v1h-4zM10 14h1v1h-1zM12 14h1v1h-1zM15 14h2v1h-2zM18 14h1v1h-1zM20 14h1v1h-1zM22 14h5v1h-5zM28 14h1v1h-1zM1 15h1v1h-1zM4 15h2v1h-2zM7 15h1v1h-1zM10 15h2v1h-2zM14 15h2v1h-2zM17 15h1v1h-1zM21 15h1v1h-1zM27 15h2v1h-2zM0 16h2v1h-2zM6 16h1v1h-1zM10 16h6v1h-6zM17 16h5v1h-5zM23 16h1v1h-1zM27 16h1v1h-1zM0 17h1v1h-1zM2 17h2v1h-2zM5 17h1v1h-1zM7 17h2v1h-2zM11 17h1v1h-1zM15 17h4v1h-4zM22 17h4v1h-4zM27 17h2v1h-2zM5 18h4v1h-4zM12 18h5v1h-5zM18 18h1v1h-1zM21 18h1v1h-1zM26 18h1v1h-1zM28 18h1v1h-1zM3 19h2v1h-2zM12 19h2v1h-2zM17 19h2v1h-2zM22 19h1v1h-1zM27 19h2v1h-2zM0 20h3v1h-3zM6 20h2v1h-2zM9 20h1v1h-1zM11 20h1v1h-1zM13 20h1v1h-1zM15 20h1v1h-1zM17 20h9v1h-9zM28 20h1v1h-1zM8 21h2v1h-2zM11 21h1v1h-1zM13 21h4v1h-4zM18 21h1v1h-1zM20 21h1v1h-1zM24 21h1v1h-1zM28 21h1v1h-1zM0 22h7v1h-7zM8 22h1v1h-1zM11 22h1v1h-1zM15 22h1v1h-1zM19 22h2v1h-2zM22 22h1v1h-1zM24 22h3v1h-3zM28 22h1v1h-1zM0 23h1v1h-1zM6 23h1v1h-1zM14 23h1v1h-1zM17 23h4v1h-4zM24 23h1v1h-1zM27 23h2v1h-2zM0 24h1v1h-1zM2 24h3v1h-3zM6 24h1v1h-1zM8 24h2v1h-2zM13 24h2v1h-2zM16 24h2v1h-2zM19 24h7v1h-7zM27 24h1v1h-1zM0 25h1v1h-1zM2 25h3v1h-3zM6 25h1v1h-1zM9 25h1v1h-1zM11 25h3v1h-3zM15 25h2v1h-2zM18 25h2v1h-2zM21 25h1v1h-1zM28 25h1v1h-1zM0 26h1v1h-1zM2 26h3v1h-3zM6 26h1v1h-1zM9 26h2v1h-2zM12 26h1v1h-1zM14 26h2v1h-2zM17 26h4v1h-4zM25 26h4v1h-4zM0 27h1v1h-1zM6 27h1v1h-1zM9 27h1v1h-1zM11 27h1v1h-1zM14 27h1v1h-1zM17 27h1v1h-1zM20 27h1v1h-1zM22 27h2v1h-2zM25 27h1v1h-1zM27 27h2v1h-2zM0 28h7v1h-7zM8 28h2v1h-2zM12 28h2v1h-2zM15 28h1v1h-1zM17 28h1v1h-1zM19 28h2v1h-2zM23 28h1v1h-1zM25 28h1v1h-1zM27 28h1v1h-1z" />
    </svg>
    <p className="max-w-[20ch] text-[19px] leading-[1.35] font-bold">On a computer? Point your phone’s camera here.</p>
  </div>
);

export function DownloadSection() {
  return (
    <section id="download" className="scene-orange" data-tone="orange" aria-labelledby="download-title">
      <div className="mx-auto max-w-[1360px] px-5 py-24 sm:px-8 sm:py-36">
        <h2 id="download-title" className="font-display text-[clamp(44px,10.5vw,150px)] leading-[0.98] font-extrabold tracking-[-0.03em] text-balance">
          Start where you are
        </h2>
        <p className="mt-8 max-w-[44ch] text-[19px] leading-[1.45] font-medium">
          Tell the coach about your life, see your first week, and make it smaller if it looks like too much. You sign up with an email or Google.
        </p>
        <div className="mt-12"><ScanCode /></div>
        <div className="mt-14 grid gap-14 lg:mt-20 lg:grid-cols-2 lg:gap-20">
        <div>
        <h3 className="mb-6 text-[22px] font-bold">On Android</h3>
        <DownloadButton onOrange />
        <ol className="mt-7 max-w-md list-decimal space-y-1.5 pl-5 text-[17px] leading-relaxed">
          <li>Open the file when it has downloaded.</li>
          <li>Android asks if your browser may install apps, because Levlofit is not on the Play Store yet. Allow it.</li>
          <li>Open Levlofit and tell the coach about you.</li>
        </ol>
        {(apk.version || apk.size) && (
          <p className="mt-6 text-[15px] font-semibold">{[apk.version && `Version ${apk.version}`, apk.size].filter(Boolean).join(", ")}</p>
        )}
        {apk.url && (
          <p className="mt-3 max-w-md text-[15px] leading-relaxed">
            Needs a 64-bit phone with Android 8.0 or newer. Updates install over it and keep your data.{" "}
            <a href="/privacy" className="underline underline-offset-4">Privacy</a>,{" "}
            <a href="/delete-account" className="underline underline-offset-4">Delete your account</a>
          </p>
        )}
        </div>
        {webAppUrl && (
          <div>
            <h3 className="text-[22px] font-bold">On iPhone or iPad</h3>
            <ol className="mt-3 list-decimal max-w-md space-y-1.5 pl-5 text-[17px] leading-relaxed">
              <li>
                Open{" "}
                <a href={webAppUrl} className="font-semibold text-ink underline underline-offset-4">
                  {webAppUrl.replace(/^https:\/\//, "")}
                </a>{" "}
                in Safari.
              </li>
              <li>Tap Share, then Add to Home Screen.</li>
              <li>Open Levlofit from your Home Screen and sign in with the same account.</li>
            </ol>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed">
              Same plans, account and data as Android. Not on iPhone yet: the coach’s messages, other phone reminders, and step counts.
            </p>
          </div>
        )}
        </div>
      </div>
    </section>
  );
}

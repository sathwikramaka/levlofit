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

export function DownloadSection() {
  return (
    <section id="download" className="scene-orange" data-tone="orange" aria-labelledby="download-title">
      <div className="mx-auto max-w-[1360px] px-5 py-24 sm:px-8 sm:py-36">
        <h2 id="download-title" className="font-display text-[clamp(44px,10.5vw,150px)] leading-[0.98] font-extrabold tracking-[-0.03em] text-balance">
          Start where you are
        </h2>
        <p className="mt-8 max-w-[44ch] text-[19px] leading-[1.45] font-medium">
          About ten short pages of questions, then you see your first week and can make it smaller before you start. You sign up with an email or Google.
        </p>
        <div className="mt-14 grid gap-14 lg:mt-20 lg:grid-cols-2 lg:gap-20">
        <div>
        <h3 className="mb-6 text-[22px] font-bold">On Android</h3>
        <DownloadButton onOrange />
        {(apk.version || apk.size) && (
          <p className="mt-6 text-[15px] font-semibold">{[apk.version && `Version ${apk.version}`, apk.size].filter(Boolean).join(", ")}</p>
        )}
        {apk.url && (
          <p className="mt-3 max-w-md text-[15px] leading-relaxed">
            Needs Android 7.0 or newer. Open the file after it downloads and allow your browser to install apps when Android asks. Updates install over it
            and keep your data.{" "}
            <a href="/privacy" className="underline underline-offset-4">Privacy</a>,{" "}
            <a href="/delete-account" className="underline underline-offset-4">Delete your account</a>
          </p>
        )}
        {apk.sha256 && (
          <p className="mt-3 max-w-md text-[12px] leading-relaxed break-all">
            SHA-256: {apk.sha256}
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

import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Serif, Unbounded } from "next/font/google";
import Link from "next/link";
import { Contact, ContactLink } from "@/components/contact";
import { Credits } from "@/components/credits";
import { Search } from "@/components/search";
import { chapters } from "@/lib/handbook";
import { SiteChrome } from "@/components/site-chrome";
import { Wordmark } from "@/components/wordmark";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const notoSerif = Noto_Serif({ variable: "--font-noto-serif", subsets: ["latin"] });
const unbounded = Unbounded({ variable: "--font-unbounded", subsets: ["latin"], weight: ["700", "800"] });

export const metadata: Metadata = {
  // Absolute addresses for share pictures (Handbook chapter images); the same host as the sitemap.
  metadataBase: new URL("https://levlofit.pages.dev"),
  title: { default: "Levlofit: a coach for training and Indian food", template: "%s | Levlofit" },
  description: "A coach on your phone for training and Indian food. It asks about your life first, agrees a week you can keep, and helps you back in after a bad one.",
  // Google Search Console ownership (not a secret; removing it unverifies the property).
  verification: { google: "mNYHL42gAyyiz16vHkzh6sCTU7Veo6XpGa28k9r6aQM" },
};

// Runs before paint: a saved theme never flashes the wrong colours, and "js" lets the scroll scenes pin (globals.css).
const init = `document.documentElement.classList.add('js');try{var t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t;}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${geist.variable} ${geistMono.variable} ${unbounded.variable} ${notoSerif.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: init }} />
      </head>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[70] focus:rounded-xl focus:bg-accent focus:px-4 focus:py-3 focus:font-semibold focus:text-on-accent"
        >
          Skip to content
        </a>
        <SiteChrome />
        {children}
        <footer>
          <div className="mx-auto flex max-w-[1360px] flex-col gap-8 px-5 py-14 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <div>
              <Wordmark className="text-[24px]" />
              <p className="mt-3 max-w-[40ch] text-[14px] leading-relaxed text-muted">Levlofit explains training and food. It is not medical advice.</p>
            </div>
            <nav aria-label="Footer" className="flex flex-wrap gap-x-7 text-[16px] font-medium [&>*]:inline-flex [&>*]:min-h-11 [&>*]:items-center [&>*]:underline-offset-[6px] [&>*:hover]:underline">
              <Link href="/handbook">Handbook</Link>
              <ContactLink />
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
            </nav>
          </div>
          <Credits />
        </footer>
        <Search extra={chapters.map((c) => ({ title: c.title, hint: "Handbook", href: `/handbook/${c.slug}`, words: c.summary }))} />
        <Contact />
      </body>
    </html>
  );
}

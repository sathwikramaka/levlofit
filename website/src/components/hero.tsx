import { DownloadButton, IPhoneButton } from "@/components/download";
import { AppLoop } from "@/components/app-loop";

/** The brand idea, acted out once: the o of "your" is missing and the ground is tilted; the bubble drops into its place
 * and everything finds its level (hero-* in globals.css). The words are readable from the first frame. */
export function Hero() {
  return (
    <section id="top" className="hero scene-orange" data-tone="orange">
      <div className="hero-plane mx-auto grid max-w-[1360px] items-end gap-x-10 px-5 pt-24 sm:px-8 lg:grid-cols-[1fr_auto] lg:pt-24">
        <div className="lg:self-center lg:pb-12">
          <h1 aria-label="Find your level" className="font-display text-[clamp(72px,23.5vw,168px)] leading-[0.98] font-extrabold tracking-[-0.03em] lg:text-[min(13.4vw,21.5svh,208px)]">
            <span aria-hidden className="block">Find</span>
            <span aria-hidden className="block whitespace-nowrap">
              y<span className="hero-bubble" />ur
            </span>
            <span aria-hidden className="block">level</span>
          </h1>
          <p className="mt-7 max-w-[33ch] text-[19px] leading-[1.45] font-medium sm:text-[21px]">
            A coach on your phone for training and Indian food. It checks your answers, builds the week, and writes to you when it matters.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <DownloadButton onOrange />
            <IPhoneButton />
          </div>
        </div>
        <div className="hero-phone mx-auto mt-14 lg:mt-0">
          <AppLoop />
        </div>
      </div>
      <div aria-hidden className="hero-ground" />
    </section>
  );
}

import { DownloadButton, IPhoneButton } from "@/components/download";
import { HeroFilm } from "@/components/hero-film";

/** The brand idea, acted out twice: the bubble drops into the missing o of "your" and the words find their level once
 * (hero-* in globals.css), while the film behind keeps balancing. The words are readable from the first frame. */
export function Hero() {
  return (
    <section id="top" className="hero scene-orange" data-tone="orange">
      <HeroFilm />
      <div className="hero-plane mx-auto max-w-[1360px] px-5 pt-24 sm:px-8 min-[1200px]:flex min-[1200px]:items-center">
        <div>
          <h1 aria-label="Find your level" className="font-display text-[clamp(72px,23.5vw,168px)] leading-[0.98] font-extrabold tracking-[-0.03em] min-[1200px]:text-[min(12vw,17.5svh,190px)]">
            <span aria-hidden className="block">Find</span>
            <span aria-hidden className="block whitespace-nowrap">
              y<span className="hero-bubble" />ur
            </span>
            <span aria-hidden className="block">level</span>
          </h1>
          <p className="mt-7 max-w-[33ch] text-[19px] leading-[1.45] font-medium sm:text-[21px] min-[1200px]:max-w-[31ch] min-[1200px]:text-[19px] min-[1680px]:text-[21px]">
            A coach on your phone for training and Indian food. It checks your answers, builds the week, and writes to you when it matters.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <DownloadButton onOrange />
            <IPhoneButton />
          </div>
        </div>
      </div>
      <div aria-hidden className="hero-ground" />
    </section>
  );
}

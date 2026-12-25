"use client";

import { useEffect, useRef, useState } from "react";

/** The film behind the hero: three phones on a balance with the chalk ball rolling along it, a 3D scene made in Blender
 * (media/hero-film). Their screens are the app's own recordings with a sample account. Wide and tall versions; plays
 * only while on screen, can be paused, and the still underneath is the page with reduced motion or before it loads. */
export function HeroFilm() {
  const ref = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);

  // The same width as the picture and the layout (globals.css). Set here and not with <source media>: that is read once,
  // so a tablet turned around would keep the wrong film. A phone gets the small film (1080 px, 30 frames a second), which
  // a cheap one can play without dropping frames.
  useEffect(() => {
    const v = ref.current;
    if (!v || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wide = matchMedia("(min-width: 1200px)");
    const small = matchMedia("(max-width: 640px)");
    const pick = () => {
      const was = !v.paused;
      v.src = `/film/level-${wide.matches ? "wide" : small.matches ? "phone" : "tall"}.mp4`;
      if (was) v.play().catch(() => {});
    };
    pick();
    wide.addEventListener("change", pick);
    small.addEventListener("change", pick);
    return () => {
      wide.removeEventListener("change", pick);
      small.removeEventListener("change", pick);
    };
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting && !paused ? v.play().catch(() => {}) : v.pause()), { threshold: 0.1 });
    io.observe(v);
    return () => io.disconnect();
  }, [paused]);

  return (
    <>
      <div className="hero-film">
        <picture>
          <source media="(min-width: 1200px)" srcSet="/film/level-wide.webp" />
          <source media="(max-width: 640px)" srcSet="/film/level-phone.webp" />
          <img src="/film/level-tall.webp" alt="Levlofit on three phones: the day's three steps, a set of squats beside last time's, and the day's meals" fetchPriority="high" />
        </picture>
        <video ref={ref} className="motion-only" muted loop playsInline preload="none" aria-hidden tabIndex={-1} />
      </div>
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-label={paused ? "Play the background film" : "Pause the background film"}
        className="motion-only press absolute right-4 bottom-4 z-10 grid h-11 w-11 place-items-center rounded-full bg-ink text-accent sm:right-8 sm:bottom-6"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
          {paused ? <path d="M4 2.5v11l9-5.5z" /> : <path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z" />}
        </svg>
      </button>
    </>
  );
}

"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/** The app in use, recorded from its own web build with a sample account: Today, focus mode with the rest timer, the
 * session recap, the streak and a level-up. Plays only while it is on screen and can be paused; with reduced motion the
 * first frame stays. The still underneath is what shows before the film has loaded. */
export function AppLoop() {
  const ref = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting && !paused ? v.play().catch(() => {}) : v.pause()), { threshold: 0.2 });
    io.observe(v);
    return () => io.disconnect();
  }, [paused]);

  return (
    <figure className="relative w-[250px] sm:w-[290px] lg:w-[370px]">
      <div className="phone">
        <div className="relative aspect-[480/1040] overflow-hidden rounded-[inherit]">
          <Image src="/screens/app-loop-poster.webp" alt="" fill sizes="370px" unoptimized priority className="object-cover" />
          <video
            ref={ref}
            className="motion-only absolute inset-0 h-full w-full object-cover"
            src="/screens/app-loop.mp4"
            muted
            loop
            playsInline
            preload="none"
            aria-label="Levlofit in use with a sample account: today's session, focus mode with the rest timer, the session recap with the muscles it worked, a streak and a level-up"
          />
        </div>
      </div>
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-label={paused ? "Play the app film" : "Pause the app film"}
        className="motion-only absolute top-10 -left-13 grid h-11 w-11 place-items-center rounded-full bg-ink text-accent"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
          {paused ? <path d="M4 2.5v11l9-5.5z" /> : <path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z" />}
        </svg>
      </button>
    </figure>
  );
}

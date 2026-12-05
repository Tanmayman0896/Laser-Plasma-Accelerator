"use client";

import { useRef } from "react";
import { PULSE_EVENT } from "@/lib/site";
import { useWebGL } from "@/lib/useWebGL";
import type { HeroHandle } from "@/webgl/hero";

export function Hero() {
  const canvas = useRef<HTMLCanvasElement>(null);

  const scene = useWebGL<HeroHandle>(canvas, () =>
    import("@/webgl/hero").then(
      (m) => (c: HTMLCanvasElement) => m.mountHero(c, () => window.dispatchEvent(new Event(PULSE_EVENT))),
    ),
  );

  const fireAt = (e: React.PointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest("a, button")) return;
    const r = e.currentTarget.getBoundingClientRect();
    scene.current?.fire(1 - (e.clientY - r.top) / r.height);
  };

  return (
    <section
      id="home"
      data-theme="dark"
      data-nav="home"
      onPointerDown={fireAt}
      className="theme-dark relative flex min-h-[100svh] cursor-crosshair flex-col overflow-hidden bg-ink pt-24"
    >
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink/80 to-transparent"
      />

      <h1 className="wordmark pointer-events-none relative grid min-h-[30svh] flex-1 select-none place-items-center py-6 text-center">
        <span>
          Laser Plasma
          <br />
          Accelerator
        </span>
      </h1>

      {/* Bottom row is in normal flow so the copy and the wordmark can never overlap. */}
      <div className="relative px-5 pb-8 md:px-12 md:pb-12">
        <div className="max-w-[30rem] cursor-default">
          <p className="font-serif text-[clamp(1.9rem,3.4vw,3rem)] italic leading-none tracking-tight">
            light into beam,
            <br />
            beam into clean matter
          </p>
          <p className="mt-4 max-w-[27rem] text-[0.98rem] leading-relaxed text-white/75">
            Laser-plasma electron beams for treating biomedical waste: inactivating pathogens, and under study for
            breaking down the drug residues other methods leave behind.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a className="btn btn-solid" href="#contact">
              Collaborate with us
            </a>
            <a className="btn btn-ghost" href="#technology">
              See the technology <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

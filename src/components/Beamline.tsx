"use client";

import { useEffect, useRef, useState } from "react";
import { useWebGL } from "@/lib/useWebGL";
import type { BeamlineHandle } from "@/webgl/beamline";
import { Chip } from "./ui";

const STEPS = [
  {
    title: "Ultrafast laser",
    body: (
      <>
        A laser pulse lasting tens of femtoseconds is focused to relativistic intensity, above 10<sup>18</sup> W/cm².
      </>
    ),
    kind: "est" as const,
    tag: "Established physics",
  },
  {
    title: "Plasma target",
    body: "The leading edge of the pulse ionises a millimetre-scale gas jet almost instantly, turning it into plasma.",
    kind: "est" as const,
    tag: "Established physics",
  },
  {
    title: "Wakefield acceleration",
    body: "The pulse pushes plasma electrons aside and leaves a wake travelling near the speed of light. Electrons trapped in it gain energy over millimetres.",
    kind: "est" as const,
    tag: "Established physics",
  },
  {
    title: "Beam transport",
    body: "Compact magnets capture, focus and energy-select the electron bunch, while the spent laser light diverges and is dumped.",
    kind: "inv" as const,
    tag: "Engineering in progress",
  },
  {
    title: "Treatment chamber",
    body: "Inside a shielded chamber the beam is scanned across sealed waste containers, with dosimeters mapping the delivered dose.",
    kind: "vis" as const,
    tag: "Design concept",
  },
];

/** Scroll-pinned 3D walk along the beamline, from laser to treatment chamber. */
export function Beamline() {
  const pin = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const scene = useWebGL<BeamlineHandle>(canvas, () => import("@/webgl/beamline").then((m) => m.mountBeamline));

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = pin.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      const p = span > 0 ? Math.max(0, Math.min(1, -r.top / span)) : 0;
      scene.current?.setProgress(p);
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
      setStep(Math.min(STEPS.length - 1, Math.round(p * (STEPS.length - 1))));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [scene]);

  const jump = (i: number) => {
    const el = pin.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + (span * i) / (STEPS.length - 1) });
  };

  return (
    <div ref={pin} className="relative mt-14 h-[460vh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,var(--color-ink),transparent_16%,transparent_58%,var(--color-ink)_97%)]"
        />

        <div className="wrap pointer-events-none absolute inset-x-0 top-24 flex items-start justify-between">
          <p className="mono">Beamline · schematic, not to scale</p>
          <p className="font-mono text-sm tabular-nums text-white/80">
            0{step + 1} <span className="text-white/40">/ 0{STEPS.length}</span>
          </p>
        </div>

        <div className="wrap absolute inset-x-0 bottom-8 md:bottom-12">
          <ol className="relative h-[13.5rem] md:h-[12.5rem]">
            {STEPS.map((s, i) => (
              <li
                key={s.title}
                aria-hidden={i !== step}
                className={`absolute bottom-0 left-0 max-w-[34rem] transition-[opacity,transform] duration-700 ease-out-expo ${
                  i === step ? "opacity-100" : `pointer-events-none opacity-0 ${i < step ? "-translate-y-5" : "translate-y-5"}`
                }`}
              >
                <h3 className="font-serif text-[clamp(2.2rem,4.5vw,3.8rem)] italic leading-none">{s.title}</h3>
                <p className="mt-3 max-w-[30rem] leading-relaxed text-white/75">{s.body}</p>
                <div className="mt-4">
                  <Chip kind={s.kind}>{s.tag}</Chip>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-7 flex items-center gap-5">
            <div className="flex gap-1.5">
              {STEPS.map((s, i) => (
                <button
                  key={s.title}
                  type="button"
                  aria-label={`Go to step ${i + 1}: ${s.title}`}
                  aria-current={i === step ? "step" : undefined}
                  onClick={() => jump(i)}
                  className={`h-7 w-7 rounded-full font-mono text-[0.62rem] transition-colors ${
                    i === step ? "bg-white text-ink" : "border border-white/25 text-white/60 hover:border-white"
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <div aria-hidden="true" className="h-px flex-1 bg-white/15">
              <i ref={bar} className="block h-full origin-left bg-teal" style={{ transform: "scaleX(0)" }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

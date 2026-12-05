"use client";

import { useEffect, useRef, useState } from "react";
import { useWebGL } from "@/lib/useWebGL";
import type { MoleculeHandle } from "@/webgl/molecule";
import { SectionHead } from "./ui";

/** Seconds the automatic sweep stays paused after the visitor moves the slider. */
const HOLD_AFTER_INPUT = 4;

export function Applications() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [dose, setDose] = useState(0);
  const heldUntil = useRef(0);
  const scene = useWebGL<MoleculeHandle>(canvas, () => import("@/webgl/molecule").then((m) => m.mountMolecule));

  const apply = (v: number) => {
    setDose(v);
    scene.current?.setDose(v / 100);
  };
  const onDose = (v: number) => {
    heldUntil.current = performance.now() + HOLD_AFTER_INPUT * 1000;
    apply(v);
  };

  // The dose sweeps to full and back, one second each way, while the scene is on screen.
  useEffect(() => {
    const el = canvas.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let visible = false;
    let clock = 0;
    let last = 0;
    const tick = (now: number) => {
      raf = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (now >= heldUntil.current) {
        clock += dt;
        const v = Math.round(50 - 50 * Math.cos(Math.PI * clock));
        setDose(v);
        scene.current?.setDose(v / 100);
      } else {
        clock = 0;
      }
      if (visible) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      last = 0;
      if (visible && !raf) raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [scene]);

  return (
    <section id="applications" data-theme="light" data-nav="applications" className="sec theme-light !pb-10">
      <SectionHead
        index="02"
        label="Applications"
        sub="Our first target is inactivating bacteria and viruses in sealed biomedical waste. We are also investigating whether the same beam can degrade pharmaceutical residues, hormones and proteins. Neither has yet been validated with a laser-plasma beam."
      >
        From living contaminants to the <u>molecules</u> they leave behind.
      </SectionHead>

      <div className="relative mt-6 h-[78svh] min-h-[520px] overflow-hidden">
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
        <div aria-hidden="true" className="mol-blur pointer-events-none absolute inset-0" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_62%_at_50%_48%,transparent_50%,var(--color-paper)_100%)]"
        />

        <div className="wrap absolute inset-x-0 bottom-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-[26rem]">
            <p className="mono">Conceptual illustration</p>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-[var(--mut)]">
              The idea, not a measurement: energy deposited by the beam breaks bonds and fragments a molecular
              lattice. Drag the dose to set it yourself. Real degradation pathways and by-products must be measured
              compound by compound.
            </p>
          </div>
          <label className="block w-full md:w-[22rem]">
            <span className="mb-1 flex items-baseline justify-between">
              <span className="mono">Absorbed dose</span>
              <span className="font-serif text-3xl italic tabular-nums">
                {dose}
                <small className="ml-1.5 font-mono text-[0.62rem] not-italic text-[var(--mut)]">ARB. UNITS</small>
              </span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={dose}
              onChange={(e) => onDose(Number(e.target.value))}
              aria-label="Illustrative absorbed dose"
              className="dose"
              style={{ "--p": `${dose}%` } as React.CSSProperties}
            />
          </label>
        </div>
      </div>

    </section>
  );
}

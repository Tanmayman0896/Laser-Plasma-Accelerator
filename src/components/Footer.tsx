"use client";

import { useEffect, useRef } from "react";
import { PULSE_EVENT } from "@/lib/site";
import { useWebGL } from "@/lib/useWebGL";
import type { FooterHandle } from "@/webgl/footer";
import { Logo } from "./ui";

const COLUMNS = [
  {
    title: "Technology",
    links: [
      ["Beamline", "#technology"],
      ["Why plasma", "#technology"],
      ["Treatment process", "#technology"],
    ],
  },
  {
    title: "Science",
    links: [
      ["Applications", "#applications"],
      ["Impact", "#impact"],
    ],
  },
  {
    title: "Company",
    links: [
      ["Thesis", "#thesis"],
      ["Partnerships", "#contact"],
      ["Contact", "#contact"],
    ],
  },
];

const PILLS = [
  ["Source", "laser-plasma"],
  ["Beam", "electrons"],
  ["Stage", "research"],
  ["Open to", "partners"],
];

export function Footer() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ticker = useRef<HTMLSpanElement>(null);
  useWebGL<FooterHandle>(canvas, () => import("@/webgl/footer").then((m) => m.mountFooter));

  useEffect(() => {
    let last = performance.now();
    const onPulse = () => (last = performance.now());
    window.addEventListener(PULSE_EVENT, onPulse);
    const id = window.setInterval(() => {
      if (ticker.current) ticker.current.textContent = ((performance.now() - last) / 1000).toFixed(1);
    }, 100);
    return () => {
      window.removeEventListener(PULSE_EVENT, onPulse);
      window.clearInterval(id);
    };
  }, []);

  return (
    <footer data-theme="dark" data-nav="contact" className="theme-dark relative min-h-[100svh] overflow-hidden bg-ink">
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />

      <div className="wrap relative flex flex-col gap-12 pt-28 lg:flex-row lg:justify-between">
        <div className="max-w-[30rem]">
          <a href="#home" className="flex items-center gap-3">
            <Logo size={34} />
            <span className="font-serif text-3xl italic leading-none tracking-tight">Laser Plasma Accelerator</span>
          </a>
          <p className="mt-5 text-lg leading-relaxed text-white/75">
            Laser Plasma Accelerator develops plasma-driven electron beams for biomedical waste treatment, so that hazardous material
            can one day be made safe where it is generated.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {PILLS.map(([k, v], i) => (
              <span
                key={k}
                className="rounded-full border border-white/20 bg-white/[0.07] px-3.5 py-1.5 text-sm text-white/65 backdrop-blur-sm"
              >
                {k} <b className={`ml-1 font-medium ${i === 2 ? "text-teal" : "text-white"}`}>{v}</b>
              </span>
            ))}
          </div>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-14 gap-y-8 sm:grid-cols-3">
          {COLUMNS.map((c) => (
            <div key={c.title}>
              <h4 className="mb-4 font-medium">{c.title}</h4>
              {c.links.map(([label, href]) => (
                <a key={label} href={href} className="block py-1.5 text-white/65 transition-colors hover:text-white">
                  {label}
                </a>
              ))}
            </div>
          ))}
        </nav>
      </div>

      <div className="wrap relative mt-10 flex flex-col justify-between gap-2 border-t border-white/20 pt-5 text-sm text-white/65 md:flex-row">
        <span>
          Research-stage technology. Nothing here describes a commercially available product.
          <span className="ml-3 whitespace-nowrap text-white/45">
            Simulated pulse fired <span ref={ticker} className="tabular-nums">0.0</span> s ago
          </span>
        </span>
        <span className="whitespace-nowrap">Laser Plasma Accelerator © {new Date().getFullYear()}</span>
      </div>
    </footer>
  );
}

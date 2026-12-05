"use client";

import { useState } from "react";

type Tone = "good" | "bad" | "open";

interface Route {
  id: string;
  name: string;
  glow: string;
  summary: string;
  /** Combustion, added chemicals, pathogens, chemical residues. */
  cells: Array<[string, Tone]>;
}

const CRITERIA = ["Combustion", "Added chemicals", "Pathogens", "Chemical residues"];

const ROUTES: Route[] = [
  {
    id: "lpa",
    name: "LPA electron beam",
    glow: "#2ee6c8",
    summary: "Our target: electricity in, no flame, no additives, no isotope source. Efficacy is still being tested.",
    cells: [
      ["None", "good"],
      ["None", "good"],
      ["Under investigation", "open"],
      ["Under investigation", "open"],
    ],
  },
  {
    id: "incineration",
    name: "Incineration",
    glow: "#ff8a5c",
    summary: "Destroys everything, by burning it. Flue gas then has to be cleaned.",
    cells: [
      ["Yes", "bad"],
      ["None", "good"],
      ["Destroyed", "good"],
      ["Destroyed", "good"],
    ],
  },
  {
    id: "autoclave",
    name: "Autoclave",
    glow: "#8fa3b5",
    summary: "Steam sterilises the biology but leaves drug residues largely intact.",
    cells: [
      ["None", "good"],
      ["None", "good"],
      ["Inactivated", "good"],
      ["Largely unaffected", "bad"],
    ],
  },
  {
    id: "chemical",
    name: "Chemical disinfection",
    glow: "#a9a4d8",
    summary: "Disinfects with added reagents, which become part of the waste stream.",
    cells: [
      ["None", "good"],
      ["Yes", "bad"],
      ["Inactivated", "good"],
      ["Largely unaffected", "bad"],
    ],
  },
];

const TONE: Record<Tone, { box: string; text: string; label: string }> = {
  good: { box: "border-teal/45 bg-teal/10", text: "text-teal", label: "Favourable" },
  bad: { box: "border-[#ff8a5c]/45 bg-[#ff8a5c]/10", text: "text-[#ff8a5c]", label: "Drawback" },
  open: { box: "border-[#7fb2ff]/45 bg-[#7fb2ff]/10", text: "text-[#7fb2ff]", label: "Still being tested" },
};

export function Impact() {
  const [active, setActive] = useState(0);
  const route = ROUTES[active];

  return (
    <section id="impact" data-theme="dark" data-nav="impact" className="sec theme-dark overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-48 right-[-8rem] h-[38rem] w-[38rem] rounded-full opacity-25 blur-[140px] transition-colors duration-700"
        style={{ backgroundColor: route.glow }}
      />

      <div className="wrap relative">
        <p className="idx rv">( 03 ) &nbsp;Environmental impact</p>
        <h2 className="mega rv">
          Nothing burned. <u>Nothing added.</u>
        </h2>

        <div role="group" aria-label="Treatment route" className="rv mt-12 flex flex-wrap gap-2">
          {ROUTES.map((r, i) => (
            <button
              key={r.id}
              type="button"
              aria-pressed={i === active}
              onClick={() => setActive(i)}
              className={`rounded-full border px-5 py-2.5 text-[0.95rem] font-medium transition-colors duration-300 ${
                i === active
                  ? "border-white bg-white text-ink"
                  : "border-white/25 text-white/75 hover:border-white hover:text-white"
              }`}
            >
              {r.name}
            </button>
          ))}
        </div>

        <p aria-live="polite" className="rv mt-6 min-h-[3.5rem] max-w-[46ch] text-lg leading-relaxed text-white/75">
          {route.summary}
        </p>

        <div className="rv mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {CRITERIA.map((c, i) => {
            const [value, tone] = route.cells[i];
            const t = TONE[tone];
            return (
              <div
                key={c}
                className={`flex min-h-[11rem] flex-col justify-between rounded-3xl border p-6 transition-colors duration-500 ${t.box}`}
              >
                <span className="mono !text-white/70">{c}</span>
                <span>
                  <b className={`block font-serif text-4xl font-normal italic leading-none transition-colors duration-500 ${t.text}`}>
                    {value}
                  </b>
                  <span className="mt-2 block text-sm text-white/55">{t.label}</span>
                </span>
              </div>
            );
          })}
        </div>

        <p className="rv mt-6 text-sm text-white/50">
          Qualitative comparison. The LPA values are design goals, not measured outcomes.
        </p>
      </div>
    </section>
  );
}

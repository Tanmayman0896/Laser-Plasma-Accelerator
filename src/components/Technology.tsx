import { Beamline } from "./Beamline";
import { Chip, SectionHead } from "./ui";

const CELLS = Array.from({ length: 12 }, (_, i) => 20 + i * 40);

const PROCESS = [
  {
    title: "Sealed intake",
    note: "Waste stays in closed containers",
    icon: (
      <>
        <rect x="9" y="12" width="22" height="20" rx="2" />
        <path d="M9 18h22M16 8h8v4h-8z" />
      </>
    ),
  },
  {
    title: "Presentation",
    note: "Conveyor sets geometry and speed",
    icon: (
      <>
        <path d="M4 28h32M8 28v4M32 28v4M4 22h5m22 0h5" />
        <rect x="13" y="16" width="14" height="12" rx="1.5" />
      </>
    ),
  },
  {
    title: "Beam scan",
    note: "Electrons deposit dose in the volume",
    icon: <path d="M20 4v8M20 12L8 30M20 12l12 18M20 12v18M6 34h28" />,
    hot: true,
  },
  {
    title: "Dosimetry",
    note: "Delivered dose is mapped and logged",
    icon: <path d="M6 32h28M6 32V8M8 28l7-8 6 4 11-14" />,
  },
  {
    title: "Assay",
    note: "Microbial and chemical analysis",
    icon: (
      <>
        <circle cx="20" cy="20" r="12" />
        <circle cx="16" cy="17" r="2" />
        <circle cx="24" cy="22" r="2.5" />
        <circle cx="18" cy="25" r="1.3" />
      </>
    ),
  },
  {
    title: "Release",
    note: "Only against validated criteria",
    icon: <path d="M6 20h24M24 13l7 7-7 7M34 8v24" />,
  },
];

function Figure({ n, title, children, caption }: { n: number; title: string; children: React.ReactNode; caption: string }) {
  return (
    <figure className="rv rounded-3xl border border-[var(--line)] p-6 md:p-8">
      <figcaption className="mb-6 flex items-baseline gap-3 text-lg">
        <span className="mono">Fig. {n}</span>
        {title}
      </figcaption>
      {children}
      <p className="mt-6 text-[0.95rem] leading-relaxed text-[var(--mut)]">{caption}</p>
    </figure>
  );
}

export function Technology() {
  return (
    <section id="technology" data-theme="dark" data-nav="technology" className="sec theme-dark">
      <SectionHead
        index="01"
        label="Our technology"
        sub="In a laser-plasma accelerator, an ultrashort laser pulse drives a plasma wave whose electric field can be roughly a thousand times stronger than that of a conventional radio-frequency cavity. Scroll through the beamline."
      >
        A laser pulse, a puff of gas, and a wave that electrons can <u>surf</u>.
      </SectionHead>

      <Beamline />

      <div className="wrap mt-20">
        <div className="grid gap-6 lg:grid-cols-2">
          <Figure
            n={1}
            title="Why plasma: accelerating gradient"
            caption="Plasma is already ionised, so it sustains fields that would break down a metal cavity. That lets the accelerating structure shrink by orders of magnitude. The laser that drives it does not shrink the same way."
          >
            <svg
              viewBox="0 0 560 250"
              role="img"
              aria-label="Diagram comparing the length needed for a comparable energy gain: about one metre of radio-frequency cavity versus about one millimetre of plasma."
              className="w-full"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            >
              <text x="0" y="22" className="fig-t">
                RF cavity · tens of MV/m
              </text>
              <g opacity=".8">
                <path d="M0 70h520M0 110h520" />
                {CELLS.map((x) => (
                  <path key={x} d={`M${x} 70q20-26 40 0M${x} 110q20 26 40 0`} />
                ))}
              </g>
              <path className="flow" d="M0 90h520" stroke="var(--color-blue)" strokeWidth="1.5" strokeDasharray="3 9" />
              <path d="M0 132v8h520v-8" opacity=".5" />
              <text x="260" y="158" textAnchor="middle" className="fig-t dim">
                ≈ 1 m
              </text>
              <text x="0" y="198" className="fig-t">
                Plasma wake · tens of GV/m
              </text>
              <ellipse cx="12" cy="225" rx="10" ry="7" stroke="var(--color-teal)" strokeWidth="1.5" />
              <circle cx="5" cy="225" r="2" fill="var(--color-teal)" stroke="none" />
              <path d="M34 225h60" opacity=".5" strokeDasharray="2 4" />
              <text x="102" y="229" className="fig-t dim">
                ≈ 1 mm for a comparable energy gain
              </text>
            </svg>
          </Figure>

          <Figure
            n={2}
            title="How an electron beam treats matter"
            caption="These mechanisms are textbook radiation chemistry and the basis of electron-beam sterilisation with conventional accelerators. How they play out with ultrashort, high-peak-dose-rate bunches from a plasma source is an open research question."
          >
            <svg
              viewBox="0 0 560 250"
              role="img"
              aria-label="Diagram of an electron beam entering a waste volume: direct damage to nucleic acids, and indirect action through water radiolysis producing hydroxyl radicals and hydrated electrons."
              className="w-full"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            >
              <rect x="210" y="30" width="330" height="190" rx="14" opacity=".55" />
              <text x="222" y="50" className="fig-t dim">
                sealed waste volume
              </text>
              <path className="flow" d="M0 90h300" stroke="var(--color-blue)" strokeWidth="1.5" strokeDasharray="3 9" />
              <path className="flow" d="M0 160h300" stroke="var(--color-blue)" strokeWidth="1.5" strokeDasharray="3 9" />
              <text x="0" y="78" className="fig-t">
                e⁻ beam
              </text>
              <path
                d="M310 70c14 12 14 28 0 40M330 70c-14 12-14 28 0 40M313 80h14M312 90h16M313 100h14"
                stroke="var(--color-teal)"
                strokeWidth="1.4"
              />
              <text x="346" y="86" className="fig-t">
                direct
              </text>
              <text x="346" y="103" className="fig-t dim">
                strand breaks in DNA / RNA
              </text>
              <circle cx="320" cy="160" r="9" stroke="var(--color-teal)" strokeWidth="1.4" />
              <circle cx="309" cy="170" r="4.5" />
              <circle cx="331" cy="170" r="4.5" />
              <text x="346" y="156" className="fig-t">
                indirect
              </text>
              <text x="346" y="173" className="fig-t dim">
                H₂O → •OH, e⁻aq, H•
              </text>
              <text x="346" y="190" className="fig-t dim">
                radicals attack organics
              </text>
            </svg>
          </Figure>
        </div>

        <div className="rv mt-6 rounded-3xl border border-[var(--line)] p-6 md:p-8">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-baseline gap-3 text-lg">
              <span className="mono">Fig. 3</span>
              Proposed treatment process
            </p>
            <Chip kind="vis">Design concept, not an operating facility</Chip>
          </div>
          <ol className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 xl:grid-cols-6">
            {PROCESS.map((p, i) => (
              <li key={p.title} className="relative">
                <svg
                  viewBox="0 0 40 40"
                  aria-hidden="true"
                  className={`h-11 w-11 ${p.hot ? "text-teal" : ""}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {p.icon}
                </svg>
                <span className="mono mt-4 block">0{i + 1}</span>
                <b className="mt-1 block text-lg font-medium">{p.title}</b>
                <span className="mt-1 block text-sm text-[var(--mut)]">{p.note}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

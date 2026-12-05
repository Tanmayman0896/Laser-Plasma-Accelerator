import { Chip } from "./ui";

const POINTS = [
  {
    title: "The problem",
    body: "Biomedical waste carries infectious agents alongside pharmaceutically active compounds. Incineration destroys both but burns the waste; autoclaving sterilises it but leaves chemical residues intact.",
  },
  {
    title: "The approach",
    body: "High-energy electrons deposit dose directly inside sealed waste. They damage nucleic acids and, through water radiolysis, generate reactive species that attack organic molecules, with no combustion and no added chemicals.",
  },
  {
    title: "Where we are",
    body: "We are a research-stage company. Laser-plasma acceleration and electron-beam irradiation are each established science. Combining them for waste treatment is what we are working to validate.",
  },
];

export function Thesis() {
  return (
    <section id="thesis" data-theme="light" data-nav="home" className="sec theme-light">
      <div className="wrap">
        <p className="idx rv">( 00 ) &nbsp;Thesis</p>
        <h2 className="mega rv !max-w-[24ch]">
          We shrink the accelerator from metres of copper to <u>millimetres of plasma</u>, and aim its electron beam at
          one of healthcare&apos;s hardest waste problems.
        </h2>

        <div className="mt-16 grid gap-10 border-t border-[var(--line)] pt-10 md:mt-24 md:grid-cols-3 md:gap-12">
          {POINTS.map((p) => (
            <article key={p.title} className="rv">
              <h3 className="font-serif text-3xl italic">{p.title}</h3>
              <p className="mt-4 leading-relaxed text-[var(--mut)]">{p.body}</p>
            </article>
          ))}
        </div>

        <div
          aria-label="How claims are labelled on this site"
          className="rv mt-16 flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--line)] p-5"
        >
          <span className="mono mr-2">How to read this site</span>
          <Chip kind="est">Established in the field</Chip>
          <Chip kind="inv">Under investigation by us</Chip>
          <Chip kind="vis">Technology vision</Chip>
        </div>
      </div>
    </section>
  );
}

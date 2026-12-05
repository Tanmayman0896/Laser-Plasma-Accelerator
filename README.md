# Laser Plasma Accelerator

Website for a research-stage deep-tech startup developing **laser-plasma accelerator (LPA) electron-beam technology for biomedical waste treatment and environmental remediation**.

The site is a single scrolling page with five WebGL scenes: an interactive plasma wakefield hero, a scroll-driven 3D beamline, a molecular lattice that breaks apart under dose, a crystal garden behind the contact form, and an animated footer horizon.

> **Status of the technology.** Laser-plasma acceleration and electron-beam irradiation are each established science. Combining them to treat biomedical waste is under investigation. Nothing on the site describes a commercially available or validated product, and the copy is written to keep that distinction visible.

## Contents

- [The topic](#the-topic)
- [What is established and what is not](#what-is-established-and-what-is-not)
- [The website](#the-website)
- [Getting started](#getting-started)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [How the WebGL layer works](#how-the-webgl-layer-works)
- [Editing content](#editing-content)
- [Before going live](#before-going-live)
- [Design references](#design-references)

## The topic

### The problem

Biomedical waste carries two kinds of hazard: infectious agents (bacteria, viruses and other biological contaminants) and pharmaceutically active compounds (drug residues, hormones, proteins). Current treatment routes each deal with only part of this, or do so at a cost:

| Route | Combustion | Added chemicals | Pathogens | Chemical residues |
| --- | --- | --- | --- | --- |
| Incineration | Yes | No | Destroyed | Destroyed thermally |
| Autoclave | No | No | Inactivated | Largely unaffected |
| Chemical disinfection | No | Yes | Inactivated | Largely unaffected |
| LPA electron beam (target) | No | No | Under investigation | Under investigation |

This comparison is qualitative and simplified.

### How a laser-plasma accelerator works

1. **Ultrafast laser.** A pulse lasting tens of femtoseconds is focused to relativistic intensity, above 10¹⁸ W/cm².
2. **Plasma target.** The leading edge of the pulse ionises a millimetre-scale gas jet, turning it into plasma.
3. **Wakefield acceleration.** The pulse pushes plasma electrons aside and leaves a wake travelling near the speed of light. Electrons trapped in the wake gain energy over millimetres.
4. **Beam transport.** Compact magnets capture, focus and energy-select the electron bunch.
5. **Treatment chamber.** The beam is scanned across sealed waste containers inside a shielded chamber, with dosimetry mapping the delivered dose.

The reason to use plasma is the accelerating gradient. A conventional radio-frequency cavity sustains tens of MV/m before the metal breaks down. Plasma is already ionised and can sustain tens of GV/m, roughly a thousand times more, so the accelerating structure shrinks from metres to millimetres. The laser that drives it does not shrink in the same way.

### How an electron beam treats matter

- **Direct action.** Electrons break strands in DNA and RNA, which inactivates microorganisms.
- **Indirect action.** Electrons split water already present in the waste (radiolysis), producing short-lived reactive species such as hydroxyl radicals and hydrated electrons that attack organic molecules.

No combustion, no added chemicals and no radioactive source are involved: an accelerator produces radiation only while it is switched on. Beam energy is intended to stay within the range used in industrial irradiation so that treated material is not made radioactive.

## What is established and what is not

| Claim | Status |
| --- | --- |
| Laser-plasma acceleration of electrons | Established physics, published by many laboratories |
| Electron beams inactivate microorganisms | Established; standard industrial sterilisation with conventional accelerators |
| Ionising radiation degrades organic micropollutants in water | Established in the radiation-chemistry literature, with conventional sources |
| Pathogen inactivation in biomedical waste with an LPA beam | Under investigation; no validated results claimed |
| Degradation of pharmaceutical residues, hormones and proteins with an LPA beam | Under investigation; no validated results claimed |
| Enough average beam power for practical throughput | Open challenge; LPA sources deliver far less average power than industrial linacs |
| Compact on-site treatment units | Vision; not demonstrated |

The site labels claims with three chips: **Established in the field**, **Under investigation by us** and **Technology vision**. All on-site animations are illustrations, not measured data.

## The website

| Section | What it contains |
| --- | --- |
| Home | Full-screen WebGL plasma. Click anywhere to fire a laser pulse and watch its wake; moving the pointer displaces the plasma. |
| Thesis | The problem, the approach, the company's stage, and the legend for the evidence chips. |
| Our technology | Scroll-pinned 3D beamline walking through the five steps above, followed by three diagrams: accelerating gradient, beam-matter interaction, and the proposed treatment process. |
| Applications | A molecular lattice that fragments as the illustrative dose rises. The dose sweeps automatically and pauses when the visitor drags the slider. |
| Environmental impact | Interactive comparison: choose a treatment route and four result tiles change value and colour. |
| Contact | Call to action for research collaborations and industry partnerships, with a form that opens the visitor's email app. |
| Footer | Animated horizon with an electron bunch skimming the water, plus site links. |

## Getting started

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev        # development server at http://localhost:3000
```

```bash
npm run build      # production build
npm start          # serve the production build
npm run typecheck  # TypeScript only
```

## Tech stack

- **Next.js 16** (App Router, Turbopack) with **React 19**. The page is prerendered as static content.
- **TypeScript** in strict mode.
- **Tailwind CSS 4**, configured in CSS through `@theme` in `globals.css`.
- **three.js** for WebGL, with custom GLSL shaders.
- Self-hosted fonts through Fontsource: Instrument Serif, Inter Tight and JetBrains Mono.

## Project structure

```text
src/
  app/
    layout.tsx        Metadata, fonts, root HTML
    page.tsx          Section order
    globals.css       Tailwind theme, section themes, shared component classes
    icon.svg          Favicon
  components/
    Nav.tsx           Fixed header; follows the theme of the section beneath it
    Hero.tsx          Home section and click-to-fire handling
    Thesis.tsx
    Technology.tsx    Section heading, diagrams and process figure
    Beamline.tsx      Scroll-pinned 3D beamline and step text
    Applications.tsx  Molecule scene and dose slider
    Impact.tsx        Interactive route comparison
    Contact.tsx       Call to action and mailto form
    Footer.tsx
    Effects.tsx       Scroll reveal and reading-progress bar
    ui.tsx            Chip, Logo, SectionHead
  lib/
    site.ts           Contact email, navigation items
    useWebGL.ts       Hook that lazy-loads and mounts a scene
  webgl/
    stage.ts          Shared renderer setup, resize, pointer and frame loop
    hero.ts           Plasma wakefield shader
    beamline.ts       3D beamline scene
    molecule.ts       Instanced lattice with dose-driven break-up
    crystal.ts        Crystal garden
    footer.ts         Horizon shader
```

## How the WebGL layer works

- **One scene per canvas.** Each file in `src/webgl` exports a `mount…(canvas)` function that returns a handle with `dispose()` and any controls, for example `setProgress` on the beamline or `setDose` on the molecule.
- **Lazy loading.** `useWebGL` imports a scene, and three.js with it, only when its canvas comes within 800px of the viewport, so none of it is in the initial bundle.
- **Rendering only when visible.** `createStage` in `stage.ts` runs the frame loop only while the canvas is on screen and the tab is visible.
- **Capped resolution.** Device pixel ratio is limited to 1.5 or 1.75 depending on the scene.
- **Reduced motion.** With `prefers-reduced-motion`, scenes render a still frame, scroll reveals are disabled and the dose sweep does not run.
- **Fallback.** If WebGL is unavailable the canvas is left empty and all text content remains readable.

## Editing content

| To change | Edit |
| --- | --- |
| Contact email | `CONTACT_EMAIL` in `src/lib/site.ts` |
| Navigation items | `NAV` in `src/lib/site.ts` |
| Page title and description | `src/app/layout.tsx` |
| Section order | `src/app/page.tsx` |
| Colours and fonts | `@theme` block in `src/app/globals.css` |
| Beamline steps | `STEPS` in `src/components/Beamline.tsx` |
| Treatment routes and their colours | `ROUTES` in `src/components/Impact.tsx` |

A section's background is set by the `theme-dark` or `theme-light` class together with a matching `data-theme` attribute, which the header reads to switch its own colour.

## Before going live

- **Contact address.** `partnerships@laserplasmaaccelerator.example` is a placeholder and will not receive mail.
- **Contact form.** It opens the visitor's email app through a `mailto:` link. There is no backend, so nothing is stored or sent by the site itself.
- **Scientific copy.** The physics and radiation-chemistry statements are general and carry no citations. Have them reviewed by the technical team, and add references, before publishing.
- **Claims.** Keep "under investigation" wording on any capability that has not been experimentally validated with an LPA beam.

## Design references

The visual direction draws on five references supplied for the project, reinterpreted for the subject rather than copied:

- Header and hero: an immersive, interactive full-screen scene with a large serif wordmark.
- Footer: a wide animated horizon with a moving subject and its reflection.
- Applications: a soft-focus molecular structure.
- Contact: a crystal and botanical still life on a deep teal field, rebuilt here from crystals, orbital rings and particle sprays.
- Overall layout: an editorial biotech style with large type and alternating light and dark sections.

The palette is black and white with electric blue (`#3d8bff`) and plasma teal (`#2ee6c8`) accents.

import { Applications } from "@/components/Applications";
import { Contact } from "@/components/Contact";
import { Effects } from "@/components/Effects";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { Impact } from "@/components/Impact";
import { Nav } from "@/components/Nav";
import { Technology } from "@/components/Technology";
import { Thesis } from "@/components/Thesis";

export default function Page() {
  return (
    <>
      <a
        href="#technology"
        className="fixed left-4 top-4 z-[70] -translate-y-20 rounded-full bg-white px-4 py-2 text-sm text-ink focus:translate-y-0"
      >
        Skip to content
      </a>
      <Effects />
      <Nav />
      <main>
        <Hero />
        <Thesis />
        <Technology />
        <Applications />
        <Impact />
        <Contact />
      </main>
      <Footer />
    </>
  );
}

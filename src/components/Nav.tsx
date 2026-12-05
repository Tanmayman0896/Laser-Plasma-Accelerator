"use client";

import { useEffect, useState } from "react";
import { NAV } from "@/lib/site";
import { Logo } from "./ui";

export function Nav() {
  const [active, setActive] = useState<string>("home");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const themed = Array.from(document.querySelectorAll<HTMLElement>("[data-theme]"));
    let raf = 0;
    const update = () => {
      raf = 0;
      const probe = 36;
      for (const el of themed) {
        const r = el.getBoundingClientRect();
        if (r.top <= probe && r.bottom > probe) {
          setTheme(el.dataset.theme === "light" ? "light" : "dark");
          break;
        }
      }
      const mid = window.innerHeight * 0.4;
      for (const el of themed) {
        const r = el.getBoundingClientRect();
        if (r.top <= mid && r.bottom > mid && el.dataset.nav) {
          setActive(el.dataset.nav);
          break;
        }
      }
      setScrolled(window.scrollY > 40);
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
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const shown = open ? "dark" : theme;

  return (
    <header className={`nav theme-${shown} fixed inset-x-0 top-0 z-50`}>
      <div
        className={`flex items-center justify-between px-5 md:px-12 transition-[padding,backdrop-filter,background] duration-500 ${
          scrolled && !open ? "py-3 backdrop-blur-md" : "py-5 md:py-7"
        } ${scrolled && !open ? (shown === "light" ? "bg-paper/70" : "bg-ink/45") : ""}`}
      >
        <a href="#home" aria-label="Laser Plasma Accelerator home" className="relative z-10 flex items-center gap-2.5">
          <Logo />
          <span className="font-serif text-[1.3rem] italic leading-none tracking-tight sm:text-[1.45rem]">Laser Plasma Accelerator</span>
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-7 text-[0.95rem] font-medium lg:flex">
          {NAV.map((n) => (
            <a key={n.id} href={`#${n.id}`} className={`nav-link ${active === n.id ? "on" : ""}`}>
              {n.label}
            </a>
          ))}
        </nav>

        <div className="relative z-10 flex items-center gap-3">
          <a
            href="#contact"
            className="hidden rounded-full border border-[var(--line)] px-4 py-2 text-sm font-medium transition-colors hover:border-[var(--fg)] sm:block"
          >
            Partner with us
          </a>
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
            className="grid h-10 w-10 place-items-center lg:hidden"
          >
            <span className="relative block h-3 w-6">
              <i
                className={`absolute left-0 top-0 h-px w-full bg-current transition-transform duration-300 ${
                  open ? "translate-y-[6px] rotate-45" : ""
                }`}
              />
              <i
                className={`absolute bottom-0 left-0 h-px w-full bg-current transition-transform duration-300 ${
                  open ? "-translate-y-[5px] -rotate-45" : ""
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      <div
        id="mobile-menu"
        hidden={!open}
        className="fixed inset-0 flex flex-col justify-center gap-2 bg-ink/95 px-8 backdrop-blur-xl lg:hidden"
      >
        {NAV.map((n) => (
          <a
            key={n.id}
            href={`#${n.id}`}
            onClick={() => setOpen(false)}
            className="font-serif text-5xl leading-tight text-white"
          >
            {n.label}
          </a>
        ))}
      </div>
    </header>
  );
}

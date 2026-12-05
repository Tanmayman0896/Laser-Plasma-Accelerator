"use client";

import { useEffect, useRef } from "react";

/** Page-wide behaviour: scroll-reveal for `.rv` elements and the reading progress bar. */
export function Effects() {
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    const items = Array.from(document.querySelectorAll<HTMLElement>(".rv"));
    const io = new IntersectionObserver(
      (entries) => {
        let n = 0;
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          el.style.setProperty("--d", `${Math.min(n++, 5) * 70}ms`);
          el.classList.add("in");
          io.unobserve(el);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    items.forEach((el) => io.observe(el));
    // Pick up elements that are added or re-created after mount, so they never stay hidden.
    const mo = new MutationObserver(() =>
      document.querySelectorAll<HTMLElement>(".rv:not(.in)").forEach((el) => io.observe(el)),
    );
    mo.observe(document.body, { childList: true, subtree: true });

    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px]">
      <i ref={bar} className="block h-full origin-left bg-teal" style={{ transform: "scaleX(0)" }} />
    </div>
  );
}

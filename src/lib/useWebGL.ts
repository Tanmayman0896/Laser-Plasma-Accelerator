"use client";

import { useEffect, useRef, type RefObject } from "react";

interface Disposable {
  dispose(): void;
}

/**
 * Mounts a WebGL scene on a canvas once it approaches the viewport, loading the
 * scene module (and three.js) on demand so it stays out of the initial bundle.
 */
export function useWebGL<H extends Disposable>(
  canvas: RefObject<HTMLCanvasElement | null>,
  load: () => Promise<(canvas: HTMLCanvasElement) => H | null>,
): RefObject<H | null> {
  const handle = useRef<H | null>(null);
  const loader = useRef(load);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let dead = false;

    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        loader.current().then((mount) => {
          if (dead) return;
          handle.current = mount(el);
          if (!handle.current) el.dataset.webgl = "unavailable";
        });
      },
      { rootMargin: "800px" },
    );
    io.observe(el);

    return () => {
      dead = true;
      io.disconnect();
      handle.current?.dispose();
      handle.current = null;
    };
  }, [canvas]);

  return handle;
}

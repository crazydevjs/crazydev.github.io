"use client";

import { useEffect } from "react";

/**
 * One light for the whole page: the visitor's pointer. Every element marked
 * `data-light` gets --mx / --my in its own coordinates, which the .spotlight
 * rims and the hero grid read. Touch screens get no pointer light.
 */
export function LightTracker() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let x = 0;
    let y = 0;
    let hasPointer = false;
    let frame = 0;

    const paint = () => {
      frame = 0;
      if (!hasPointer) return;
      const h = window.innerHeight;
      document.querySelectorAll<HTMLElement>("[data-light]").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -300 || r.top > h + 300) return;
        el.style.setProperty("--mx", `${Math.round(x - r.left)}px`);
        el.style.setProperty("--my", `${Math.round(y - r.top)}px`);
      });
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      hasPointer = true;
      schedule();
    };

    const onLeave = (e: PointerEvent) => {
      if (e.relatedTarget) return;
      hasPointer = false;
      document.querySelectorAll<HTMLElement>("[data-light]").forEach((el) => {
        el.style.removeProperty("--mx");
        el.style.removeProperty("--my");
      });
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", schedule, { passive: true });
    document.documentElement.addEventListener("pointerout", onLeave);

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", schedule);
      document.documentElement.removeEventListener("pointerout", onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}

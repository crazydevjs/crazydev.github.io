"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";

/**
 * Tilts its children toward a mouse pointer and moves the glare with it.
 * Writes CSS variables only (see .holo in globals.css); touch and reduced motion stay still.
 */
export function TiltCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const px = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1);
    const py = Math.min(Math.max((e.clientY - r.top) / r.height, 0), 1);
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.dataset.tilting = "";
      el.style.setProperty("--rx", `${((0.5 - py) * 9).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${((px - 0.5) * 11).toFixed(2)}deg`);
      el.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
      el.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
      el.style.setProperty("--go", "1");
    });
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    delete el.dataset.tilting;
    for (const p of ["--rx", "--ry", "--gx", "--gy", "--go"]) el.style.removeProperty(p);
  };

  return (
    <div ref={ref} className={`holo ${className}`} onPointerMove={onMove} onPointerLeave={onLeave}>
      {children}
    </div>
  );
}

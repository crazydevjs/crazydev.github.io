"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Download, Menu, Search, X } from "lucide-react";
import { profile } from "@/content/profile";
import { openCommandMenu, useShortcutLabel } from "./command-menu";
import { Monogram } from "./icons";

const links = [
  { id: "work", label: "Experience" },
  { id: "ai", label: "AI" },
  { id: "projects", label: "Projects" },
  { id: "stack", label: "Stack" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
];

export function SiteHeader() {
  const [active, setActive] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const shortcut = useShortcutLabel();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Highlight the section in the middle of the viewport; the hero clears it.
  useEffect(() => {
    const targets = ["top", ...links.map((l) => l.id)]
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id === "top" ? null : entry.target.id);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <MotionConfig reducedMotion="user">
      <header className="fixed inset-x-0 top-0 z-50">
        <div className="container-page pt-3">
          <div className="header-bar" data-scrolled={scrolled || menuOpen}>
            <a href="#top" className="flex items-center gap-2.5 rounded-xl pr-2" aria-label={`${profile.shortName}, back to top`}>
              <Monogram size={34} id="hdr" />
              <span className="hidden font-semibold tracking-tight text-fg min-[400px]:block">{profile.shortName}</span>
            </a>

            <nav aria-label="Sections" className="hidden lg:block">
              <ul className="flex items-center gap-0.5">
                {links.map((link) => {
                  const on = active === link.id;
                  return (
                    <li key={link.id}>
                      <a
                        href={`#${link.id}`}
                        aria-current={on ? "true" : undefined}
                        className={`relative block rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${on ? "text-fg" : "text-soft hover:text-fg"}`}
                      >
                        {on && (
                          <motion.span
                            layoutId="nav-active"
                            className="absolute inset-0 rounded-full bg-white/[0.07] shadow-[inset_0_0_0_1px_rgb(176_196_255/0.14)]"
                            transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                          />
                        )}
                        <span className="relative">{link.label}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="flex items-center gap-2">
              <button type="button" onClick={openCommandMenu} className="search-btn hidden md:inline-flex" aria-label={`Search, ${shortcut}`}>
                <Search size={15} aria-hidden="true" />
                <span className="pr-3">Search</span>
                <kbd className="kbd">{shortcut}</kbd>
              </button>
              <button type="button" onClick={openCommandMenu} className="btn btn-glass btn-sm btn-icon md:hidden" aria-label="Search">
                <Search size={16} aria-hidden="true" />
              </button>
              <a href={profile.resumeHref} download className="btn btn-primary btn-sm hidden sm:inline-flex">
                <Download size={15} strokeWidth={2.2} aria-hidden="true" />
                Résumé
              </a>
              <button
                type="button"
                className="btn btn-glass btn-sm btn-icon lg:hidden"
                aria-expanded={menuOpen}
                aria-controls="mobile-menu"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                onClick={() => setMenuOpen((o) => !o)}
              >
                {menuOpen ? <X size={17} aria-hidden="true" /> : <Menu size={17} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {menuOpen && (
              <motion.nav
                id="mobile-menu"
                aria-label="Sections"
                initial={{ opacity: 0, y: -8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.98 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="cmdk-panel mt-2 p-2 lg:hidden"
              >
                <ul>
                  {links.map((link) => (
                    <li key={link.id}>
                      <a
                        href={`#${link.id}`}
                        onClick={() => setMenuOpen(false)}
                        aria-current={active === link.id ? "true" : undefined}
                        className="flex items-center justify-between rounded-xl px-4 py-3 text-lg font-medium text-soft transition-colors hover:bg-white/[0.05] hover:text-fg aria-[current=true]:text-fg"
                      >
                        {link.label}
                        {active === link.id && <span className="h-1.5 w-1.5 rounded-full bg-azure" aria-hidden="true" />}
                      </a>
                    </li>
                  ))}
                </ul>
                <a href={profile.resumeHref} download className="btn btn-primary mt-2 w-full sm:hidden">
                  <Download size={16} strokeWidth={2.2} aria-hidden="true" />
                  Download résumé
                </a>
              </motion.nav>
            )}
          </AnimatePresence>
        </div>
      </header>
    </MotionConfig>
  );
}

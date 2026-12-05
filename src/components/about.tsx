import type { ComponentType } from "react";
import Image from "next/image";
import { ArrowUpRight, Award, FileText, GraduationCap, Medal, Trophy, type LucideProps } from "lucide-react";
import hoodie from "@/assets/hoodie.png";
import { about, achievements, certificates, education, profile } from "@/content/profile";
import { SectionHeader } from "./section-header";

const achievementIcons: Record<string, ComponentType<LucideProps>> = {
  hackerrank: Trophy,
  club: Award,
  powerlifting: Medal,
};

export function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="section">
      <div className="container-page">
        <SectionHeader id="about-title" title="About" />

        <div className="mt-12 grid gap-4 lg:grid-cols-12">
          <figure className="surface reveal relative min-h-[24rem] overflow-hidden rounded-[1.75rem] lg:col-span-5">
            <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_30%,#22397a_0%,#111d47_45%,#080e26_100%)]" />
            <div aria-hidden="true" className="holo-rings" />
            <Image
              src={hoodie}
              alt="Deepak in a navy hoodie that reads “I write Code”"
              sizes="(min-width: 1024px) 24rem, 90vw"
              className="absolute bottom-0 left-1/2 h-auto w-[86%] max-w-[27rem] -translate-x-1/2 [mask-image:linear-gradient(to_bottom,#000_78%,transparent)]"
            />
            <figcaption className="holo-chip absolute top-4 left-4">{profile.city}, India</figcaption>
          </figure>

          <div className="surface reveal flex items-center rounded-[1.75rem] p-6 sm:p-8 lg:col-span-7 lg:p-10">
            <div className="max-w-[40rem] space-y-4 text-[1.0625rem] leading-relaxed">
              {about.map((paragraph, i) => (
                <p key={paragraph} className={i === 0 ? "text-fg" : undefined}>
                  {paragraph}
                </p>
              ))}
            </div>
          </div>

          <div className="surface spotlight reveal rounded-[1.5rem] p-6 lg:col-span-6" data-light>
            <span className="node">
              <GraduationCap size={18} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <h3 className="mt-5 font-semibold tracking-tight text-fg">Education</h3>
            <p className="mt-2 text-[0.9375rem] font-medium text-fg">{education.degree}</p>
            <p className="mt-1 text-sm leading-relaxed">{education.school}</p>
            <p className="mt-2 text-sm tabular-nums text-dim">{education.period}</p>
          </div>

          <div className="surface spotlight reveal rounded-[1.5rem] p-6 lg:col-span-6" data-light>
            <span className="node">
              <FileText size={18} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <h3 className="mt-5 font-semibold tracking-tight text-fg">Certificates</h3>
            <ul className="mt-3 space-y-1">
              {certificates.map((c) => (
                <li key={c.href}>
                  <a
                    href={c.href}
                    target="_blank"
                    rel="noreferrer"
                    className="group -mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-[0.9375rem] transition-colors hover:bg-white/[0.04] hover:text-fg"
                  >
                    {c.label}
                    <ArrowUpRight size={15} className="shrink-0 text-dim transition-colors group-hover:text-fg" aria-hidden="true" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <ul className="grid gap-4 sm:grid-cols-3 lg:col-span-12">
            {achievements.map((a) => {
              const Icon = achievementIcons[a.id] ?? Award;
              return (
                <li key={a.id} className="surface spotlight reveal rounded-[1.5rem] p-6" data-light>
                  <span className="node">
                    <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 font-semibold tracking-tight text-fg">{a.title}</h3>
                  <p className="mt-1.5 text-[0.9375rem] leading-relaxed">{a.text}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

import type { CSSProperties } from "react";
import Image from "next/image";
import { Clock, Download, MapPin } from "lucide-react";
import portrait from "@/assets/portrait.png";
import { cardStack, heroStats, profile } from "@/content/profile";
import { AskAgentButton } from "./agent/ask-agent-button";
import { GitHubIcon, LinkedInIcon } from "./icons";
import { LocalTime } from "./local-time";
import { Marquee } from "./marquee";
import { TechLogo } from "./tech-logo";
import { TiltCard } from "./tilt-card";

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

/** Keeps hyphenated words like "AI-powered" on one line. */
function KeepHyphens({ text }: { text: string }) {
  return text.split(/(\S+-\S+)/g).map((part, i) =>
    part.includes("-") ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

function StatValue({ value }: { value: string }) {
  if (!value.endsWith("★")) return value;
  return (
    <>
      {value.slice(0, -1)}
      <svg viewBox="0 0 24 24" className="ml-0.5 inline-block size-[0.78em] -translate-y-[0.06em] align-baseline" aria-label="star">
        <path
          fill="#d6dfff"
          d="m12 2.6 2.83 6.04 6.62.78-4.9 4.53 1.3 6.54L12 17.2l-5.85 3.29 1.3-6.54-4.9-4.53 6.62-.78z"
        />
      </svg>
    </>
  );
}

export function Hero({ agent = false }: { agent?: boolean }) {
  return (
    <section id="top" aria-labelledby="hero-title" className="relative isolate overflow-hidden">
      <div aria-hidden="true" className="hero-aurora" />
      <div aria-hidden="true" className="hero-grid" data-light />

      <div className="container-page grid items-center gap-14 pt-28 pb-16 sm:pt-32 lg:min-h-[min(100svh,56rem)] lg:grid-cols-12 lg:gap-8 lg:pt-28 lg:pb-14">
        <div className="lg:col-span-7">
          <a href="#work" className="pill intro" style={delay(0)}>
            <span className="live-dot" aria-hidden="true" />
            {profile.status}
          </a>

          <h1 id="hero-title" className="headline mt-7">
            {profile.headline.map((line) => (
              <span key={line} className="lg:block">
                <KeepHyphens text={line} />{" "}
              </span>
            ))}
          </h1>

          <p className="intro mt-6 max-w-[34rem] text-lg leading-relaxed text-soft" style={delay(180)}>
            {profile.lede}
          </p>

          <div className="intro mt-9 flex flex-wrap items-center gap-3" style={delay(260)}>
            <a href="#projects" className="btn btn-primary">
              View my work
            </a>
            {agent && (
              <AskAgentButton id="agent-cta" className="btn btn-glass">
                <span className="live-dot" aria-hidden="true" />
                Ask my AI agent
              </AskAgentButton>
            )}
            <a href={profile.resumeHref} download className="btn btn-glass" aria-label={agent ? "Download résumé (PDF)" : undefined}>
              <Download size={16} aria-hidden="true" />
              {agent ? "Résumé" : "Download résumé"}
            </a>
            <span className="mx-1 hidden h-6 w-px bg-white/10 sm:block" aria-hidden="true" />
            <a
              href={profile.github.href}
              target="_blank"
              rel="noreferrer"
              className="btn btn-glass btn-icon"
              aria-label="GitHub profile (opens in a new tab)"
            >
              <GitHubIcon size={18} />
            </a>
            <a
              href={profile.linkedin.href}
              target="_blank"
              rel="noreferrer"
              className="btn btn-glass btn-icon"
              aria-label="LinkedIn profile (opens in a new tab)"
            >
              <LinkedInIcon size={17} />
            </a>
          </div>

          <dl className="intro mt-12 grid max-w-[36rem] grid-cols-3 gap-5 border-t border-white/[0.08] pt-6 sm:gap-8" style={delay(340)}>
            {heroStats.map((s) => (
              <div key={s.value} className="flex flex-col-reverse justify-end gap-1.5">
                <dt className="text-[0.8125rem] leading-snug text-dim">{s.label}</dt>
                <dd className="text-gloss text-[1.75rem] font-semibold tracking-tight [font-stretch:106%] sm:text-[2rem]">
                  <StatValue value={s.value} />
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="intro lg:col-span-5" style={delay(200)}>
          <TiltCard className="mx-auto w-full max-w-[26rem] lg:mr-0">
            <div className="holo-shell">
              <div aria-hidden="true" className="holo-rings" />
              <Image
                src={portrait}
                alt="Portrait of Deepak Mishra"
                preload
                fetchPriority="high"
                sizes="(min-width: 1024px) 26rem, 90vw"
                className="holo-portrait absolute bottom-0 left-1/2 h-[93%] w-auto max-w-none -translate-x-1/2"
              />
              <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
                <span className="holo-chip">
                  <MapPin size={13} aria-hidden="true" />
                  {profile.city}, India
                </span>
                <span className="holo-chip">
                  <Clock size={13} aria-hidden="true" />
                  <LocalTime />
                </span>
              </div>
              <div className="holo-panel absolute inset-x-3 bottom-3 rounded-[1.15rem] p-4">
                <p className="text-[1.0625rem] font-semibold tracking-tight text-fg">{profile.name}</p>
                <p className="text-sm text-soft">{profile.title}</p>
                <ul className="mt-3.5 flex flex-wrap gap-2" aria-label="Core stack">
                  {cardStack.map((name) => (
                    <li key={name} className="logo-dot" title={name}>
                      <TechLogo name={name} size={17} />
                      <span className="sr-only">{name}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div aria-hidden="true" className="holo-foil" />
              <div aria-hidden="true" className="holo-glare" />
            </div>
          </TiltCard>
        </div>
      </div>

      <Marquee />
    </section>
  );
}

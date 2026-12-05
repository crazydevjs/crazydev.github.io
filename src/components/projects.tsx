import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { moreBuilds, projects, type Project } from "@/content/profile";
import { FaceFinderArt } from "./face-finder-art";
import { SectionHeader } from "./section-header";
import { TechChip } from "./tech-logo";

function Screen({ project, sizes }: { project: Project; sizes: string }) {
  return (
    <figure className="browser">
      <div className="browser-bar" aria-hidden="true">
        <span className="dots">
          <span />
          <span />
          <span />
        </span>
        <span className="browser-url">{project.host}</span>
        <span className="w-[2.35rem]" />
      </div>
      <div className="relative aspect-[16/10] overflow-hidden">
        {project.image ? (
          <Image src={project.image} alt={`${project.title} screenshot`} fill sizes={sizes} className="shot object-cover object-top" />
        ) : (
          <>
            <FaceFinderArt />
            <figcaption className="holo-chip absolute right-3 bottom-3">Illustration of the face-scan flow</figcaption>
          </>
        )}
      </div>
    </figure>
  );
}

function Links({ project }: { project: Project }) {
  return (
    <div className="flex flex-wrap gap-3">
      {project.links.map((link, i) => (
        <a
          key={link.href}
          href={link.href}
          target="_blank"
          rel="noreferrer"
          className={`btn btn-sm ${i === 0 ? "btn-primary" : "btn-glass"}`}
        >
          {link.label}
          <ArrowUpRight size={15} aria-hidden="true" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      ))}
    </div>
  );
}

function Stack({ project }: { project: Project }) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label={`${project.title} tech stack`}>
      {project.stack.map((name) => (
        <li key={name}>
          <TechChip name={name} />
        </li>
      ))}
    </ul>
  );
}

export function Projects() {
  const [featured, ...rest] = projects;

  return (
    <section id="projects" aria-labelledby="projects-title" className="section">
      <div className="container-page">
        <SectionHeader
          id="projects-title"
          title="Projects"
          text="Things I built outside client work, from in-browser pose detection to a MERN hiring platform."
        />

        <article
          className="group surface spotlight reveal mt-12 grid items-center gap-8 overflow-hidden rounded-[1.75rem] p-5 sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-10"
          data-light
          aria-labelledby={`p-${featured.slug}`}
        >
          <div className="lg:col-span-5">
            <h3 id={`p-${featured.slug}`} className="text-[1.75rem] font-semibold tracking-tight text-fg [font-stretch:106%]">
              {featured.title}
            </h3>
            <p className="mt-1 text-soft">{featured.kind}</p>
            <p className="mt-5 leading-relaxed">{featured.text}</p>
            <div className="mt-6">
              <Stack project={featured} />
            </div>
            <div className="mt-8">
              <Links project={featured} />
            </div>
          </div>
          <div className="lg:col-span-7">
            <Screen project={featured} sizes="(min-width: 1024px) 40rem, 100vw" />
          </div>
        </article>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          {rest.map((project) => (
            <article
              key={project.slug}
              className="group surface spotlight reveal flex flex-col overflow-hidden rounded-[1.75rem] p-3"
              data-light
              aria-labelledby={`p-${project.slug}`}
            >
              <Screen project={project} sizes="(min-width: 768px) 36rem, 100vw" />
              <div className="flex flex-1 flex-col p-4 pt-6 sm:p-5 sm:pt-6">
                <h3 id={`p-${project.slug}`} className="text-xl font-semibold tracking-tight text-fg">
                  {project.title}
                </h3>
                <p className="mt-0.5 text-sm text-soft">{project.kind}</p>
                <p className="mt-4 text-[0.9375rem] leading-relaxed">{project.text}</p>
                <div className="mt-5">
                  <Stack project={project} />
                </div>
                <div className="mt-auto pt-7">
                  <Links project={project} />
                </div>
              </div>
            </article>
          ))}
        </div>

        <h3 className="reveal mt-16 text-lg font-semibold tracking-tight text-fg">More builds</h3>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {moreBuilds.map((build) => (
            <li key={build.href} className="reveal">
              <a
                href={build.href}
                target="_blank"
                rel="noreferrer"
                className="group surface spotlight flex h-full flex-col overflow-hidden rounded-[1.25rem] p-2.5"
                data-light
              >
                <span className="browser relative block aspect-[16/10] rounded-[0.8rem]">
                  <Image src={build.image} alt="" fill sizes="(min-width: 1024px) 17rem, (min-width: 640px) 50vw, 100vw" className="shot object-cover object-top" />
                </span>
                <span className="flex flex-1 flex-col p-3 pt-4">
                  <span className="flex items-center justify-between gap-2 font-semibold text-fg">
                    {build.label}
                    <ArrowUpRight size={16} className="shrink-0 text-dim transition-colors group-hover:text-fg" aria-hidden="true" />
                  </span>
                  <span className="mt-1.5 text-sm leading-relaxed">{build.text}</span>
                  <span className="mt-auto truncate pt-3 text-xs text-dim">{build.host}</span>
                  <span className="sr-only">(opens in a new tab)</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

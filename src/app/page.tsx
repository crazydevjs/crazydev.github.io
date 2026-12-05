import { About } from "@/components/about";
import { AgentRoot } from "@/components/agent/agent-root";
import { AiSection } from "@/components/ai-section";
import { CommandMenu } from "@/components/command-menu";
import { Contact } from "@/components/contact";
import { Experience } from "@/components/experience";
import { Hero } from "@/components/hero";
import { LightTracker } from "@/components/light-tracker";
import { Projects } from "@/components/projects";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Stack } from "@/components/stack";
import { ai, education, profile, skills } from "@/content/profile";

export default function Home() {
  // The AI agent appears only when the server can answer: ANTHROPIC_API_KEY is set at build time.
  const agent = Boolean(process.env.ANTHROPIC_API_KEY);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name,
    alternateName: profile.shortName,
    jobTitle: profile.title,
    url: profile.siteUrl,
    email: `mailto:${profile.email}`,
    telephone: profile.phone,
    image: `${profile.siteUrl}/opengraph-image`,
    worksFor: { "@type": "Organization", name: profile.company },
    address: { "@type": "PostalAddress", addressLocality: profile.city, addressRegion: "Karnataka", addressCountry: "IN" },
    alumniOf: { "@type": "CollegeOrUniversity", name: education.school },
    sameAs: [profile.github.href, profile.linkedin.href],
    knowsAbout: [
      ...new Set([
        ...skills.flatMap((g) => g.items),
        ...ai.capabilities.map((c) => c.title),
        "Generative AI",
        "AI agents",
      ]),
    ],
  };

  return (
    <>
      <LightTracker />
      <SiteHeader />
      <CommandMenu agent={agent} />
      <main id="main">
        <Hero agent={agent} />
        <Experience />
        <AiSection agent={agent} />
        <Projects />
        <Stack />
        <About />
        <Contact />
      </main>
      <SiteFooter />
      {agent && <AgentRoot />}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </>
  );
}

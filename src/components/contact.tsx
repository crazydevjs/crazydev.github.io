import { MapPin, Phone } from "lucide-react";
import { profile } from "@/content/profile";
import { ContactForm } from "./contact-form";
import { CopyEmail } from "./copy-email";
import { GitHubIcon, LinkedInIcon } from "./icons";

const rows = [
  { icon: Phone, label: profile.phone, href: profile.phoneHref, external: false },
  { icon: LinkedInIcon, label: profile.linkedin.label, href: profile.linkedin.href, external: true },
  { icon: GitHubIcon, label: profile.github.label, href: profile.github.href, external: true },
];

export function Contact() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="section">
      <div className="container-page">
        <div className="surface reveal overflow-hidden rounded-[2rem] p-6 sm:p-10 lg:p-14">
          <div aria-hidden="true" className="contact-glow" />
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-5">
              <h2 id="contact-title" className="h2">
                <span className="text-gloss">Have a role or a project in mind?</span>
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-soft">
                Email works best. You can also call, or message me on LinkedIn.
              </p>

              <div className="mt-9">
                <CopyEmail email={profile.email} />
              </div>

              <ul className="mt-8 space-y-1">
                {rows.map(({ icon: Icon, label, href, external }) => (
                  <li key={href}>
                    <a
                      href={href}
                      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
                      className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-white/[0.04] hover:text-fg"
                    >
                      <span className="logo-dot h-9 w-9 text-soft">
                        <Icon size={16} aria-hidden="true" />
                      </span>
                      <span className="truncate">{label}</span>
                      {external && <span className="sr-only">(opens in a new tab)</span>}
                    </a>
                  </li>
                ))}
                <li className="flex items-center gap-3 py-2">
                  <span className="logo-dot h-9 w-9 text-soft">
                    <MapPin size={16} aria-hidden="true" />
                  </span>
                  {profile.location}
                </li>
              </ul>
            </div>

            <div className="lg:col-span-7">
              <div className="inset p-5 sm:p-8">
                <ContactForm email={profile.email} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import { ArrowUp } from "lucide-react";
import { profile } from "@/content/profile";
import { CommandHint } from "./command-menu";
import { GitHubIcon, LinkedInIcon, Monogram } from "./icons";

export function SiteFooter() {
  return (
    <footer className="border-t border-white/[0.06]">
      <div className="container-page flex flex-col gap-8 py-10 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <Monogram size={40} id="ftr" />
          <div>
            <p className="font-semibold tracking-tight text-fg">{profile.name}</p>
            <p className="text-sm text-dim">
              {profile.title}, {profile.city}
            </p>
          </div>
        </div>

        <CommandHint className="hidden md:inline-flex" />

        <div className="flex items-center gap-2">
          <a
            href={profile.github.href}
            target="_blank"
            rel="noreferrer"
            className="btn btn-glass btn-sm btn-icon"
            aria-label="GitHub profile (opens in a new tab)"
          >
            <GitHubIcon size={16} />
          </a>
          <a
            href={profile.linkedin.href}
            target="_blank"
            rel="noreferrer"
            className="btn btn-glass btn-sm btn-icon"
            aria-label="LinkedIn profile (opens in a new tab)"
          >
            <LinkedInIcon size={15} />
          </a>
          <a href="#top" className="btn btn-glass btn-sm">
            <ArrowUp size={15} aria-hidden="true" />
            Back to top
          </a>
        </div>
      </div>
      <div className="border-t border-white/[0.06]">
        <div className="container-page flex flex-col gap-1 py-6 text-sm text-dim sm:flex-row sm:justify-between">
          <p>
            © {profile.copyrightYear} {profile.name}
          </p>
          <p>Built with Next.js, Tailwind CSS and Motion.</p>
        </div>
      </div>
    </footer>
  );
}

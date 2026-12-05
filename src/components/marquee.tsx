import { marquee } from "@/content/profile";
import { TechLogo } from "./tech-logo";

export function Marquee() {
  return (
    <div className="marquee border-y border-white/[0.06] bg-white/[0.012] py-5">
      <p className="sr-only">Technologies I work with: {marquee.join(", ")}.</p>
      <div className="marquee-track" aria-hidden="true">
        {[0, 1].map((copy) => (
          <ul key={copy} className="marquee-group">
            {marquee.map((name) => (
              <li key={name} className="flex items-center gap-2.5 text-[0.9375rem] font-medium text-soft">
                <TechLogo name={name} size={20} />
                {name}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

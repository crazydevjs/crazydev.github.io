import { dailyStack, skills } from "@/content/profile";
import { SectionHeader } from "./section-header";
import { TechLogo } from "./tech-logo";

export function Stack() {
  return (
    <section id="stack" aria-labelledby="stack-title" className="section">
      <div className="container-page">
        <SectionHeader
          id="stack-title"
          title="Stack"
          text="What I reach for, front to back. The highlighted ones I use every day."
        />

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((group) => (
            <div key={group.group} className="surface spotlight reveal rounded-[1.25rem] p-6" data-light>
              <h3 className="font-semibold tracking-tight text-fg">{group.group}</h3>
              <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3.5">
                {group.items.map((name) => {
                  const daily = dailyStack.has(name);
                  return (
                    <li key={name} className="flex items-center gap-2.5 text-sm leading-snug">
                      <span className="logo-dot h-8 w-8 rounded-[0.6rem]" data-daily={daily}>
                        <TechLogo name={name} size={16} />
                      </span>
                      <span className={daily ? "font-medium text-fg" : ""}>
                        {name}
                        {daily && <span className="sr-only"> (daily)</span>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

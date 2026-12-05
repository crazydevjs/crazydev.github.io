import type { JSX } from "react";
import { ArrowUpRight } from "lucide-react";
import { currentRole, earlierRoles, type Product } from "@/content/profile";
import { AyurlokaVisual, InternalVisual, MenotiVisual } from "./experience-visuals";
import { ProductTabs } from "./product-tabs";
import { Rich } from "./rich";
import { SectionHeader } from "./section-header";
import { TechChip } from "./tech-logo";

const visuals: Record<Product["id"], () => JSX.Element> = {
  ayurloka: AyurlokaVisual,
  menoti: MenotiVisual,
  internal: InternalVisual,
};

function ProductPanel({ product }: { product: Product }) {
  const Visual = visuals[product.id];
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-10">
      <div>
        <h4 className="text-lg font-semibold tracking-tight text-fg">{product.name}</h4>
        <p className="text-sm text-dim">{product.kind}</p>
        <ul className="ticks mt-5 space-y-3.5 text-[0.9375rem] leading-relaxed">
          {product.points.map((point) => (
            <li key={point}>
              <Rich text={point} />
            </li>
          ))}
        </ul>
        <ul className="mt-7 flex flex-wrap gap-2" aria-label={`${product.name} tech stack`}>
          {product.stack.map((name) => (
            <li key={name}>
              <TechChip name={name} />
            </li>
          ))}
        </ul>
      </div>
      <div className="inset self-start p-5 sm:p-6">
        <Visual />
      </div>
    </div>
  );
}

export function Experience() {
  return (
    <section id="work" aria-labelledby="work-title" className="section">
      <div className="container-page">
        <SectionHeader
          id="work-title"
          title="Experience"
          text="Full time at CXO Enterprises since July 2026, owning features across two client products. Before that, freelance builds and an EdTech startup."
        />

        <article className="surface spotlight reveal mt-12 rounded-[1.75rem] p-5 sm:p-8 lg:p-10" data-light aria-labelledby="role-title">
          <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
            <div className="flex items-center gap-4">
              <span className="company-mark" aria-hidden="true">
                CX
              </span>
              <div>
                <h3 id="role-title" className="h3">
                  {currentRole.title}
                </h3>
                <p className="text-soft">
                  {currentRole.company}, {currentRole.place}
                </p>
              </div>
            </div>
            <p className="flex items-center gap-3 text-sm">
              <span className="status-badge">
                <span className="live-dot" aria-hidden="true" />
                Current
              </span>
              <span className="tabular-nums text-dim">{currentRole.period}</span>
            </p>
          </header>

          <p className="mt-5 max-w-3xl">{currentRole.intro}</p>

          <div className="mt-8">
            <ProductTabs
              label={`Products at ${currentRole.company}`}
              tabs={currentRole.products.map((product) => ({
                id: product.id,
                label: product.name,
                panel: <ProductPanel product={product} />,
              }))}
            />
          </div>
        </article>

        <ol className="mt-5 grid gap-5 md:grid-cols-2" aria-label="Earlier roles">
          {earlierRoles.map((role) => (
            <li key={role.title} className="surface spotlight reveal flex flex-col rounded-[1.5rem] p-6 sm:p-7" data-light>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h3 className="h3 text-[1.0625rem]">{role.title}</h3>
                <span className="text-sm tabular-nums text-dim">{role.period}</span>
              </div>
              <p className="text-sm text-soft">{role.org}</p>
              <p className="mt-3 text-[0.9375rem] leading-relaxed">{role.text}</p>
              {role.links.length > 0 && (
                <ul className="mt-5 flex flex-wrap gap-2">
                  {role.links.map((link) => (
                    <li key={link.href}>
                      <a href={link.href} target="_blank" rel="noreferrer" className="chip">
                        {link.label}
                        <ArrowUpRight size={13} aria-hidden="true" />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

import type { ReactNode } from "react";

export function SectionHeader({
  id,
  title,
  text,
  aside,
}: {
  id: string;
  title: string;
  text?: string;
  aside?: ReactNode;
}) {
  return (
    <div className="reveal flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
      <div className="max-w-2xl">
        <h2 id={id} className="h2">
          <span className="text-gloss">{title}</span>
        </h2>
        {text && <p className="mt-4 text-lg leading-relaxed text-soft">{text}</p>}
      </div>
      {aside}
    </div>
  );
}

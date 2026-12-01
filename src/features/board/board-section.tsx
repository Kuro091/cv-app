import type { ReactNode } from "react";
import { site } from "@/content/site";
import type { Section } from "@/features/navigation/sections";
import { cn } from "@/lib/cn";

type Props = {
  section: Section;
  className?: string;
  children: ReactNode;
};

export function BoardSection({ section, className, children }: Props) {
  const headingId = `${section.id}-heading`;

  return (
    <section
      id={section.id}
      aria-labelledby={headingId}
      className={cn("border-t-2 border-flap-edge py-16 md:py-20", className)}
    >
      <h2
        id={headingId}
        className="mb-8 flex items-center gap-4 font-sign text-3xl tracking-[0.08em] uppercase md:mb-10 md:text-4xl"
      >
        <span
          aria-hidden="true"
          className="inline-flex h-12 min-w-10 items-center justify-center rounded-sm bg-flap text-dim tabular-nums"
        >
          {section.number}
        </span>
        {site.labels[section.label]}
      </h2>
      {children}
    </section>
  );
}

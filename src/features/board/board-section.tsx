import type { ReactNode } from "react";
import type { TablerIcon } from "@tabler/icons-react";
import { site } from "@/content/site";
import { CorgiDock } from "@/features/corgi/corgi";
import type { Section } from "@/features/navigation/sections";
import { cn } from "@/lib/cn";
import { flapIn, useFlapIn } from "./flap-in";

type Props = {
  section: Section;
  icon: TablerIcon;
  className?: string;
  children: ReactNode;
};

export function BoardSection({ section, icon: Icon, className, children }: Props) {
  const headingId = `${section.id}-heading`;
  const flap = useFlapIn<HTMLHeadingElement>();

  return (
    <section
      id={section.id}
      aria-labelledby={headingId}
      className={cn("border-t-2 border-flap-edge py-16 md:py-20", className)}
    >
      <div className="relative mb-8 md:mb-10">
        <h2
          {...flap}
          id={headingId}
          className={cn(
            "flex items-center gap-4 font-sign text-3xl tracking-[0.08em] uppercase md:text-4xl",
            flapIn,
          )}
        >
          <span
            aria-hidden="true"
            className="inline-flex h-12 min-w-10 items-center justify-center rounded-sm bg-flap text-dim tabular-nums"
          >
            {section.number}
          </span>
          <Icon aria-hidden="true" stroke={1.5} className="size-7 shrink-0 text-dim md:size-8" />
          {site.labels[section.label]}
        </h2>
        <CorgiDock section={section.id} className="absolute right-0 bottom-0" />
      </div>
      {children}
    </section>
  );
}

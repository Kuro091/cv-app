import type { ReactNode } from "react";
import type { TablerIcon } from "@tabler/icons-react";
import { site } from "@/content/site";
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
      {/* The row keeps the corgi's width free at its end, so a seated corgi never covers the heading;
          the phone sizes let the longest one-word heading fit beside it down to 360 wide. */}
      <div
        data-corgi-seat
        data-corgi-perch={section.id}
        className="relative mb-8 pr-corgi md:mb-10"
      >
        <h2
          {...flap}
          id={headingId}
          className={cn(
            "flex items-center gap-3 font-sign text-[1.75rem] tracking-[0.08em] uppercase md:gap-4 md:text-4xl",
            flapIn,
          )}
        >
          <span
            aria-hidden="true"
            className="inline-flex h-12 min-w-10 items-center justify-center rounded-sm bg-flap text-dim tabular-nums"
          >
            {section.number}
          </span>
          <Icon aria-hidden="true" stroke={1.5} className="size-6 shrink-0 text-dim md:size-8" />
          {site.labels[section.label]}
        </h2>
      </div>
      {children}
    </section>
  );
}

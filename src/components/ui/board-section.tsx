import { type ReactNode, useId } from "react";
import type { TablerIcon } from "@tabler/icons-react";
import type { LabelKey } from "@/content/schema";
import { site } from "@/content/site";
import { cn } from "@/lib/cn";
import { flapIn, useFlapIn } from "./board-motion";

// The home board marks a section with a pictogram; a platform marks it with its own line's colour.
type Marker = TablerIcon | "line";

function SectionMarker({ marker: Icon }: { marker: Marker }) {
  if (Icon === "line") {
    return (
      <span aria-hidden="true" className="size-4 shrink-0 rounded-full border-4 border-(--line)" />
    );
  }
  return <Icon aria-hidden="true" stroke={1.5} className="size-6 shrink-0 text-dim md:size-8" />;
}

type Props = {
  label: LabelKey;
  marker: Marker;
  id?: string;
  // A heading already in view when the page opens shows at once instead of waiting for scripts.
  flaps?: boolean;
  className?: string;
  children: ReactNode;
};

export function BoardSection({ label, marker, id, flaps = true, className, children }: Props) {
  const headingId = useId();
  const flap = useFlapIn<HTMLHeadingElement>();

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn("border-t-2 border-flap-edge py-16 md:py-20", className)}
    >
      <h2
        {...(flaps ? flap : {})}
        id={headingId}
        className={cn(
          "mb-8 flex items-center gap-3 font-sign text-[1.75rem] tracking-[0.08em] uppercase md:mb-10 md:gap-4 md:text-4xl",
          flaps && flapIn,
        )}
      >
        <SectionMarker marker={marker} />
        {site.labels[label]}
      </h2>
      {children}
    </section>
  );
}

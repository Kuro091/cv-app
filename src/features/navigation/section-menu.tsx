import { useEffect, useState } from "react";
import { inView } from "motion/react";
import { site } from "@/content/site";
import { cn } from "@/lib/cn";
import type { Section } from "./sections";

type Jump = (sectionId: string) => void;

// Pages with the menu keep their content and station bar clear of its column on the right;
// --gutter lets a full-bleed backdrop reach back to the window's left edge.
export const besideSectionMenu =
  "pr-4 pl-(--gutter) [--gutter:--spacing(4)] md:pr-28 md:[--gutter:--spacing(10)] lg:pr-36 lg:[--gutter:--spacing(16)]";

// The section crossing the middle of the screen is current; when two sit side by side, the later one wins.
function useCurrentSection(sections: readonly Section[]): string | undefined {
  const [crossing, setCrossing] = useState<string[]>([]);

  useEffect(() => {
    const stops = sections.map(({ id }) =>
      inView(
        `#${id}`,
        () => {
          setCrossing((ids) => [...ids, id]);
          return () => setCrossing((ids) => ids.filter((other) => other !== id));
        },
        { margin: "-50% 0px -50% 0px" },
      ),
    );
    return () => stops.forEach((stop) => stop());
  }, [sections]);

  return sections.findLast((section) => crossing.includes(section.id))?.id;
}

type MenuSignProps = { section: Section; isCurrent: boolean; onJump?: Jump };

function MenuSign({ section, isCurrent, onJump }: MenuSignProps) {
  return (
    <li>
      <a
        href={`#${section.id}`}
        aria-current={isCurrent ? "location" : undefined}
        onClick={() => onJump?.(section.id)}
        className={cn(
          "group relative flex h-10 w-10 items-center justify-center rounded-sm font-sign text-xl tabular-nums transition-colors duration-(--motion-quick) ease-out md:w-14",
          isCurrent ? "bg-amber text-board" : "bg-flap text-dim hover:text-ink",
        )}
      >
        <span aria-hidden="true">{section.number}</span>
        <span className="tracking-[0.08em] whitespace-nowrap uppercase max-md:sr-only md:pointer-events-none md:absolute md:right-full md:mr-3 md:rounded-sm md:bg-flap-edge md:px-3 md:py-1.5 md:text-lg md:text-ink md:opacity-0 md:transition-opacity md:group-hover:opacity-100 md:group-focus-visible:opacity-100">
          {site.labels[section.label]}
        </span>
      </a>
    </li>
  );
}

type Props = { sections: readonly Section[]; onJump?: Jump };

export function SectionMenu({ sections, onJump }: Props) {
  const current = useCurrentSection(sections);

  return (
    <nav
      aria-label={site.labels.sectionMenu}
      className="fixed inset-x-0 bottom-0 z-10 border-t-2 border-flap-edge bg-board px-4 py-2 md:inset-x-auto md:top-1/2 md:right-6 md:bottom-auto md:-translate-y-1/2 md:border-0 md:bg-transparent md:p-0 lg:right-12"
    >
      <ol className="flex justify-between gap-1 md:flex-col md:gap-2.5">
        {sections.map((section) => (
          <MenuSign
            key={section.id}
            section={section}
            isCurrent={section.id === current}
            onJump={onJump}
          />
        ))}
      </ol>
    </nav>
  );
}

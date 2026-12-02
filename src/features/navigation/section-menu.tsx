import { useEffect, useState } from "react";
import { inView } from "motion/react";
import { site } from "@/content/site";
import type { Section } from "@/content/sections";

// Content and the station bar keep clear of the menu's column; --gutter lets a full-bleed backdrop reach the window's left edge.
export const besideSectionMenu =
  "pr-4 pl-(--gutter) [--gutter:--spacing(4)] md:pr-section-menu md:[--gutter:--spacing(10)] lg:[--gutter:--spacing(16)]";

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

type MenuWordProps = { section: Section; isCurrent: boolean };

function MenuWord({ section, isCurrent }: MenuWordProps) {
  return (
    <li>
      <a
        href={`#${section.id}`}
        aria-current={isCurrent ? "location" : undefined}
        className="group flex items-center gap-2.5 py-1.5 font-sign text-sm tracking-[0.1em] whitespace-nowrap text-dim uppercase transition-colors duration-(--motion-quick) ease-out hover:text-ink aria-[current]:text-ink lg:text-base"
      >
        <span
          aria-hidden="true"
          className="h-0.5 w-3 shrink-0 bg-ink opacity-0 transition-opacity duration-(--motion-quick) ease-out group-aria-[current]:opacity-100"
        />
        {site.labels[section.label]}
      </a>
    </li>
  );
}

type Props = { sections: readonly Section[] };

// Phones go without it; the station bar and the corgi's ticket carry navigation there.
export function SectionMenu({ sections }: Props) {
  const current = useCurrentSection(sections);

  return (
    <nav
      data-corgi-avoid="always"
      aria-label={site.labels.sectionMenu}
      className="fixed top-1/2 right-4 z-10 -translate-y-1/2 max-md:hidden lg:right-6"
    >
      <ol>
        {sections.map((section) => (
          <MenuWord key={section.id} section={section} isCurrent={section.id === current} />
        ))}
      </ol>
    </nav>
  );
}

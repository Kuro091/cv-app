import { useEffect, useRef } from "react";
import { useInView } from "motion/react";
import { site } from "@/content/site";
import { cn } from "@/lib/cn";
import type { Section } from "./sections";

function MenuSign({ section, onJump }: { section: Section; onJump: (sectionId: string) => void }) {
  const target = useRef<HTMLElement | null>(null);
  // Assigned before useInView's own effect runs, so the observer starts on the section at once.
  useEffect(() => {
    target.current = document.getElementById(section.id);
  }, [section.id]);
  const isCurrent = useInView(target, { margin: "-50% 0px -50% 0px" });

  return (
    <li>
      <a
        href={`#${section.id}`}
        aria-current={isCurrent ? "location" : undefined}
        onClick={() => onJump(section.id)}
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

type Props = { sections: readonly Section[]; onJump: (sectionId: string) => void };

export function SectionMenu({ sections, onJump }: Props) {
  return (
    <nav
      aria-label={site.labels.sectionMenu}
      className="fixed inset-x-0 bottom-0 z-10 border-t-2 border-flap-edge bg-board px-4 py-2 md:inset-x-auto md:top-1/2 md:right-6 md:bottom-auto md:-translate-y-1/2 md:border-0 md:bg-transparent md:p-0 lg:right-12"
    >
      <ol className="flex justify-between gap-1 md:flex-col md:gap-2.5">
        {sections.map((section) => (
          <MenuSign key={section.id} section={section} onJump={onJump} />
        ))}
      </ol>
    </nav>
  );
}

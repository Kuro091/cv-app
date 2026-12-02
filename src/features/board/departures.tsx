import { IconTrain } from "@tabler/icons-react";
import { BoardSection } from "@/components/ui/board-section";
import { caseStudies } from "@/content/case-studies";
import type { Section } from "@/content/sections";
import { DepartureRow } from "./board-row";

export function Departures({ section }: { section: Section }) {
  return (
    <BoardSection id={section.id} label={section.label} marker={IconTrain}>
      <ol className="border-t border-flap-edge">
        {caseStudies.map((study) => (
          <li key={study.slug}>
            <DepartureRow study={study} />
          </li>
        ))}
      </ol>
    </BoardSection>
  );
}

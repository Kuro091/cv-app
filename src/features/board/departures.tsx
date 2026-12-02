import { IconTrain } from "@tabler/icons-react";
import { caseStudies } from "@/content/case-studies";
import type { Section } from "@/features/navigation/sections";
import { BoardSection } from "./board-section";
import { DepartureRow } from "./departure-row";

export function Departures({ section }: { section: Section }) {
  return (
    <BoardSection section={section} icon={IconTrain}>
      <ol data-corgi-perch={section.id} className="border-t border-flap-edge">
        {caseStudies.map((study) => (
          <li key={study.slug}>
            <DepartureRow study={study} />
          </li>
        ))}
      </ol>
    </BoardSection>
  );
}

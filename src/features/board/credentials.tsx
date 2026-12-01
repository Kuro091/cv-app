import { IconCertificate } from "@tabler/icons-react";
import { certifications, education } from "@/content/credentials";
import { site } from "@/content/site";
import type { Section } from "@/features/navigation/sections";
import { yearSpan } from "@/lib/year-span";
import { BoardSection } from "./board-section";
import { BoardRow, BoardRowLink } from "./departure-row";

export function Credentials({ section }: { section: Section }) {
  return (
    <BoardSection section={section} icon={IconCertificate}>
      <ol className="border-t border-flap-edge">
        {certifications.map((certification) => (
          <li key={certification.name}>
            <BoardRowLink
              href={certification.url}
              period={String(certification.year)}
              title={certification.name}
              detail={certification.issuer}
              tone="live"
            />
          </li>
        ))}
        {education.map((school) => (
          <li key={school.degree}>
            <BoardRow
              period={yearSpan(String(school.start), String(school.end), site.labels.present)}
              title={school.degree}
              detail={school.school}
              tone="live"
            />
          </li>
        ))}
      </ol>
    </BoardSection>
  );
}

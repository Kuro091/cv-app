import { IconHistory } from "@tabler/icons-react";
import { Sign } from "@/components/ui/sign";
import { roles } from "@/content/experience";
import { site } from "@/content/site";
import type { Section } from "@/content/sections";
import { yearSpan } from "@/lib/year-span";
import { BoardSection } from "@/components/ui/board-section";
import { BoardRow } from "./board-row";

export function Experience({ section }: { section: Section }) {
  return (
    <BoardSection id={section.id} label={section.label} marker={IconHistory}>
      <ol className="border-t border-flap-edge">
        {roles.map((role) => {
          const isCurrent = role.end === null;
          return (
            <li key={role.id}>
              <BoardRow
                kind="role"
                period={yearSpan(role.start, role.end, site.labels.present)}
                title={role.employer}
                detail={role.title}
                stack={role.stack}
                tone={isCurrent ? "now" : "archived"}
                status={isCurrent ? <Sign tone="now">{site.labels.now}</Sign> : null}
              />
            </li>
          );
        })}
      </ol>
    </BoardSection>
  );
}

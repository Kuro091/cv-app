import { Sign } from "@/components/ui/sign";
import { roles } from "@/content/experience";
import { site } from "@/content/site";
import type { Section } from "@/features/navigation/sections";
import { BoardSection } from "./board-section";
import { BoardRow, yearSpan } from "./departure-row";

export function EarlierBoards({ section }: { section: Section }) {
  return (
    <BoardSection section={section}>
      <ol className="border-t border-flap-edge">
        {roles.map((role) => {
          const isCurrent = role.end === null;
          return (
            <li key={role.id}>
              <BoardRow
                period={yearSpan(role.start, role.end)}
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

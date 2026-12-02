import { IconCertificate, IconSchool } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { OutboundArrow } from "@/components/ui/outbound-arrow";
import { certifications, education } from "@/content/credentials";
import { site } from "@/content/site";
import type { Section } from "@/content/sections";
import { yearSpan } from "@/lib/year-span";
import { BoardSection } from "@/components/ui/board-section";

// Each badge hangs on a charcoal plate with the board's hinge line behind it.
const plate =
  "relative grid size-24 shrink-0 place-items-center rounded-sm bg-flap shadow-flap before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-board md:size-28";

function Credential({
  badge,
  title,
  detail,
  period,
}: {
  badge: ReactNode;
  title: string;
  detail: string;
  period: string;
}) {
  return (
    <>
      <span className={plate}>{badge}</span>
      <span className="flex min-w-0 flex-col gap-1">
        <span className="font-sign text-xl leading-tight tracking-[0.04em] text-balance uppercase md:text-2xl">
          {title}
        </span>
        <span className="text-sm text-dim">{detail}</span>
        <span className="font-sign text-lg tracking-[0.06em] text-dim tabular-nums">{period}</span>
      </span>
    </>
  );
}

const cell = "flex items-center gap-5 border-b border-flap-edge px-3 py-5";

export function Credentials({ section }: { section: Section }) {
  return (
    <BoardSection id={section.id} label={section.label} marker={IconCertificate}>
      <ul className="grid border-t border-flap-edge lg:grid-cols-2 lg:gap-x-8">
        {certifications.map((certification) => (
          <li key={certification.name}>
            {/* The badge sits beside its own name, so it adds nothing for a screen reader. */}
            <a
              href={certification.url}
              className={`group ${cell} rounded-sm transition-colors duration-(--motion-quick) ease-out hover:bg-flap focus-visible:bg-flap`}
            >
              <Credential
                badge={
                  <img
                    src={certification.badge.src}
                    width={certification.badge.width}
                    height={certification.badge.height}
                    alt=""
                    loading="lazy"
                    className="relative size-20 object-contain md:size-24"
                  />
                }
                title={certification.name}
                detail={certification.issuer}
                period={String(certification.year)}
              />
              <OutboundArrow className="self-start" />
            </a>
          </li>
        ))}
        {education.map((school) => (
          <li key={school.degree} className={cell}>
            <Credential
              badge={
                <IconSchool aria-hidden="true" stroke={1.5} className="relative size-12 text-dim" />
              }
              title={school.degree}
              detail={school.school}
              period={yearSpan(String(school.start), String(school.end), site.labels.present)}
            />
          </li>
        ))}
      </ul>
    </BoardSection>
  );
}

import { IconBrandGithub, IconBrandLinkedin, IconInfoCircle, IconMail } from "@tabler/icons-react";
import { StationButton } from "@/components/ui/station-button";
import { profile } from "@/content/profile";
import { site } from "@/content/site";
import type { Section } from "@/features/navigation/sections";
import { BoardSection } from "./board-section";
import { iconNudge } from "./flap-in";

const linkStyle =
  "group flex items-center gap-3 underline decoration-dim underline-offset-4 hover:decoration-ink";
const linkLabel = "font-sign text-xl tracking-[0.08em] text-dim uppercase";
const linkIcon = {
  "aria-hidden": true,
  stroke: 1.5,
  className: `size-6 shrink-0 text-ink ${iconNudge}`,
};

export function Contact({ section }: { section: Section }) {
  return (
    // The menu marks the section crossing mid-screen, so the last one needs the height to reach that line.
    <BoardSection section={section} icon={IconInfoCircle} className="min-h-[60svh]">
      <p className="mb-8 max-w-[60ch] text-lg text-ink">{profile.availability}</p>
      <div className="flex flex-col items-start gap-8 md:flex-row md:items-center md:gap-12">
        <StationButton variant="primary" href={site.bookingUrl}>
          {site.labels.bookCall}
        </StationButton>
        <ul className="flex flex-col gap-4 md:flex-row md:gap-10">
          <li>
            <a href={`mailto:${site.email}`} className={linkStyle}>
              <IconMail {...linkIcon} />
              <span className={linkLabel}>{site.labels.email}</span>
              {site.email}
            </a>
          </li>
          <li>
            <a href={site.linkedin} className={linkStyle}>
              <IconBrandLinkedin {...linkIcon} />
              <span className={linkLabel}>{site.labels.linkedin}</span>
            </a>
          </li>
          <li>
            <a href={site.github} className={linkStyle}>
              <IconBrandGithub {...linkIcon} />
              <span className={linkLabel}>{site.labels.github}</span>
            </a>
          </li>
        </ul>
      </div>
    </BoardSection>
  );
}

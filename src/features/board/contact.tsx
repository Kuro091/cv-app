import {
  IconBrandGithub,
  IconBrandLinkedin,
  IconInfoCircle,
  IconMail,
  type TablerIcon,
} from "@tabler/icons-react";
import { OutboundArrow } from "@/components/ui/outbound-arrow";
import { StationButton } from "@/components/ui/station-button";
import { profile } from "@/content/profile";
import type { LabelKey } from "@/content/schema";
import { emailLink, site } from "@/content/site";
import { useFeature } from "@/features/flags/feature-flags";
import { DeskButton } from "@/features/information-desk/desk-panel";
import type { Section } from "@/features/navigation/sections";
import { BoardSection } from "./board-section";
import { FlapText } from "./flap-text";
import { iconNudge } from "./flap-in";

const bareAddress = (url: string) => {
  const { host, pathname } = new URL(url);
  return `${host.replace(/^www\./, "")}${pathname}`;
};

const connections: { label: LabelKey; icon: TablerIcon; href: string; shown: string }[] = [
  { label: "email", icon: IconMail, href: emailLink, shown: site.email },
  {
    label: "linkedin",
    icon: IconBrandLinkedin,
    href: site.linkedin,
    shown: bareAddress(site.linkedin),
  },
  { label: "github", icon: IconBrandGithub, href: site.github, shown: bareAddress(site.github) },
];

// The track runs out into a buffer stop: the last station on the board.
function BufferStop() {
  return (
    <div aria-hidden="true" className="flex items-center">
      <span className="h-1 flex-1 rounded-full bg-flap-edge" />
      <span className="size-4 shrink-0 rounded-full border-4 border-dim bg-board" />
      <span className="h-1 w-6 bg-flap-edge" />
      <span className="h-7 w-2 shrink-0 rounded-sm bg-ink" />
    </div>
  );
}

export function Contact({ section }: { section: Section }) {
  const deskOn = useFeature("informationDesk");

  return (
    // The menu marks the section crossing mid-screen, so the last one needs the height to reach that line.
    <BoardSection section={section} icon={IconInfoCircle} className="min-h-[60svh]">
      <div
        data-corgi-wave
        className="flex flex-col gap-8 rounded-md border-2 border-flap-edge p-5 md:gap-10 md:p-10"
      >
        <BufferStop />
        <h3>
          <FlapText
            lines={[site.labels.endOfTheLine]}
            columns={15}
            size="large"
            tone="ink"
            animate={false}
          />
        </h3>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
          <div className="flex flex-col items-start gap-6">
            <p className="flex max-w-[45ch] items-baseline gap-3 text-lg text-ink">
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 translate-y-[-0.1em] rounded-full bg-amber"
              />
              {profile.availability}
            </p>
            <div className="flex flex-wrap gap-4">
              <StationButton variant="primary" href={emailLink}>
                <IconMail aria-hidden="true" stroke={1.75} className={`size-6 ${iconNudge}`} />
                {site.labels.emailMe}
              </StationButton>
              {deskOn ? (
                <DeskButton>
                  <IconInfoCircle
                    aria-hidden="true"
                    stroke={1.75}
                    className={`size-6 ${iconNudge}`}
                  />
                  {site.labels.informationDesk}
                </DeskButton>
              ) : null}
            </div>
          </div>
          <ul className="border-t border-flap-edge">
            {connections.map(({ label, icon: Icon, href, shown }) => (
              <li key={label}>
                <a
                  href={href}
                  className="group flex items-center gap-4 border-b border-flap-edge px-2 py-4 transition-colors duration-(--motion-quick) ease-out hover:bg-flap focus-visible:bg-flap"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-sm bg-flap shadow-flap">
                    <Icon
                      aria-hidden="true"
                      stroke={1.5}
                      className={`size-6 text-ink ${iconNudge}`}
                    />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="font-sign text-lg tracking-[0.12em] text-dim uppercase">
                      {site.labels[label]}
                    </span>
                    <span className="truncate text-base text-ink">{shown}</span>
                  </span>
                  <OutboundArrow />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </BoardSection>
  );
}

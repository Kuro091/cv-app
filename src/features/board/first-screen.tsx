import { Link } from "@tanstack/react-router";
import { StationButton } from "@/components/ui/station-button";
import { caseStudies } from "@/content/case-studies";
import { profile } from "@/content/profile";
import { emailLink, site } from "@/content/site";
import type { Section } from "@/features/navigation/sections";
import { mainStack } from "./departure-row";
import { FlapText } from "./flap-text";

const [boarding] = caseStudies.filter((study) => study.status === "now");

const PHOTO_SIZE = 440;
const statementColumns = Math.max(...profile.statement.map((line) => line.length));

export function FirstScreen({ section }: { section: Section }) {
  return (
    <section
      id={section.id}
      aria-label={site.labels[section.label]}
      className="flex min-h-[calc(100svh-var(--spacing-station-bar)-var(--spacing-corgi-room))] flex-col md:min-h-[calc(100svh-var(--spacing-station-bar))]"
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] content-start items-start gap-x-4 gap-y-2 pt-4 md:grid-rows-[auto_1fr] md:gap-x-6 md:gap-y-3 md:pt-5">
        <h1>
          <FlapText lines={[profile.name]} columns={13} size="small" tone="ink" animate={false} />
        </h1>
        <p className="col-span-2 row-start-2 text-base text-dim md:col-span-1 md:text-lg">
          {profile.role}
        </p>
        <img
          src={profile.portrait}
          alt={profile.name}
          width={PHOTO_SIZE}
          height={PHOTO_SIZE}
          className="col-start-2 row-start-1 aspect-square w-16 rounded-sm object-cover md:row-span-2 md:w-44 lg:w-[min(220px,22svh)] short:lg:w-[18svh]"
        />
      </div>

      <div className="flex flex-1 flex-col justify-center gap-6 py-4 md:gap-7 md:py-7 short:gap-5 short:py-3">
        {/* On short laptop windows the tiles size to the window's height, so the board still ends on the now boarding row. */}
        <p className="short:max-w-[140svh]">
          <FlapText
            lines={profile.statement}
            columns={statementColumns}
            size="large"
            tone="ink"
            animate
          />
        </p>
        <div className="mt-2 flex flex-wrap items-end gap-4 short:mt-0">
          <StationButton variant="primary" href={emailLink}>
            {site.labels.emailMe}
          </StationButton>
          <StationButton variant="outline" href="/resume.pdf" download>
            {site.labels.downloadResume}
          </StationButton>
        </div>
      </div>

      <Link
        to="/work/$slug"
        params={{ slug: boarding.slug }}
        className="grid gap-x-8 gap-y-1 border-t-2 border-flap-edge py-5 font-sign text-xl tracking-[0.06em] text-dim uppercase transition-colors duration-(--motion-quick) ease-out hover:text-ink lg:grid-cols-[11rem_minmax(0,1fr)_auto] lg:items-center md:py-7 md:text-[1.75rem] short:py-4"
      >
        <span className="text-amber">{site.labels.nowBoarding}</span>
        <span className="text-ink">{boarding.title}</span>
        <span>{mainStack(boarding.stack)}</span>
      </Link>
    </section>
  );
}

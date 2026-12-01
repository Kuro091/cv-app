import { Link } from "@tanstack/react-router";
import { StationButton } from "@/components/ui/station-button";
import { caseStudies } from "@/content/case-studies";
import { profile } from "@/content/profile";
import type { Line } from "@/content/schema";
import { site } from "@/content/site";
import { CorgiDock } from "@/features/corgi/corgi";
import type { Section } from "@/features/navigation/sections";
import { mainStack } from "./departure-row";
import { FlapText } from "./flap-text";
import { LineMap, type Route } from "./line-map";
import { Portrait } from "./portrait";

const [boarding] = caseStudies.filter((study) => study.status === "now");

// Drawn on a 1440 by 900 board; lines run off its edges, and the middle band is what a phone shows.
const network: Record<Line, Omit<Route, "line">> = {
  green: {
    points: [
      [-40, 150],
      [1060, 150],
      [1250, -40],
    ],
    stations: [
      [300, 150],
      [600, 150],
    ],
  },
  blue: {
    points: [
      [600, -40],
      [600, 300],
      [860, 560],
      [860, 940],
    ],
    stations: [
      [600, 150],
      [860, 700],
    ],
  },
  red: {
    points: [
      [1480, 440],
      [1120, 440],
      [860, 700],
      [-40, 700],
    ],
    stations: [
      [860, 700],
      [420, 700],
    ],
  },
  violet: {
    points: [
      [1480, 780],
      [1100, 780],
      [960, 640],
      [960, 380],
      [700, 120],
      [700, -40],
    ],
    stations: [[1040, 780]],
  },
  teal: {
    points: [
      [-40, 520],
      [200, 520],
      [480, 240],
      [480, -40],
    ],
    stations: [[200, 520]],
  },
};

const routes = caseStudies.map((study) => ({ line: study.line, ...network[study.line] }));

export function FirstScreen({ section }: { section: Section }) {
  return (
    <section
      id={section.id}
      aria-label={site.labels[section.label]}
      className="relative isolate flex min-h-[calc(100svh-4rem)] flex-col md:min-h-svh"
    >
      {/* Wider than the board so its lines run under the page gutters; the page clips it at the window's edges. */}
      <LineMap
        routes={routes}
        width={1440}
        height={900}
        className="absolute top-0 -left-40 -z-10 h-full w-[calc(100%+20rem)]"
      />

      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-5 pt-6 md:gap-x-6 md:gap-y-6 md:pt-9">
        <div className="col-span-2 flex items-baseline justify-between gap-4 font-sign text-base tracking-[0.14em] text-dim uppercase md:col-span-1 md:text-lg">
          <span className="map-label">{profile.location}</span>
          <a
            href="#contact"
            className="map-label underline decoration-flap-edge underline-offset-4 hover:text-ink hover:decoration-ink"
          >
            {site.labels.informationDesk}
          </a>
        </div>
        {/* Short laptop screens shrink the portrait so the now boarding row stays in the first view. */}
        <Portrait className="col-start-2 row-start-2 w-16 self-end md:row-span-2 md:row-start-1 md:self-start md:w-44 lg:w-[min(220px,22svh)]" />
        <h1 className="col-start-1 row-start-2 self-end">
          <FlapText text={profile.name} columns={13} size="small" tone="amber" animate={false} />
        </h1>
      </div>

      <div className="flex flex-1 flex-col justify-center gap-7 py-6 md:py-8">
        <p>
          <FlapText text={profile.statement} columns={17} size="large" tone="ink" animate />
        </p>
        <div className="mt-2 flex flex-wrap items-end gap-4">
          <StationButton variant="primary" href={site.bookingUrl}>
            {site.labels.bookCall}
          </StationButton>
          <StationButton variant="outline" href="/resume.pdf" download>
            {site.labels.downloadResume}
          </StationButton>
          <CorgiDock section={section.id} className="ml-auto" />
        </div>
      </div>

      <Link
        to="/work/$slug"
        params={{ slug: boarding.slug }}
        className="grid gap-x-8 gap-y-1 border-t-2 border-flap-edge bg-board py-5 font-sign text-xl tracking-[0.06em] text-dim uppercase transition-colors duration-(--motion-quick) ease-out hover:text-ink md:grid-cols-[11rem_minmax(0,1fr)_auto] md:items-center md:py-7 md:text-[1.75rem]"
      >
        <span className="text-amber">{site.labels.nowBoarding}</span>
        <span className="text-ink">{boarding.title}</span>
        <span>{mainStack(boarding.stack)}</span>
      </Link>
    </section>
  );
}

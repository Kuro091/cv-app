import { lazy, Suspense, useId, useRef, useState, type ReactNode } from "react";
import { useInView, useScroll } from "motion/react";
import { Link } from "@tanstack/react-router";
import { IconArrowLeft, IconArrowRight } from "@tabler/icons-react";
import { Sign } from "@/components/ui/sign";
import { StackTags } from "@/components/ui/stack-tags";
import { caseStudies, platformNumber } from "@/content/case-studies";
import type { CaseStudy, LabelKey } from "@/content/schema";
import { site } from "@/content/site";
import { DomainLabel } from "@/features/board/domain-label";
import { FlapText } from "@/features/board/flap-text";
import { flapIn, useFlapIn } from "@/features/board/flap-in";
import { LineMap, type Route } from "@/features/board/line-map";
import { SectionMenu, besideSectionMenu } from "@/features/navigation/section-menu";
import { platformSections } from "@/features/navigation/sections";
import { cn } from "@/lib/cn";
import { yearSpan } from "@/lib/year-span";
import { ArchitectureDrawing, crossFade } from "./architecture-drawing";
import { DecisionSignals } from "./decision-signals";
import { interfaces } from "./interfaces/registry";
import { useWebGL } from "./use-webgl";

const ArchitectureScene = lazy(() =>
  import("./architecture-scene").then((module) => ({ default: module.ArchitectureScene })),
);

type PlatformSectionProps = {
  label: LabelKey;
  id?: string;
  // A heading already in view when the page opens shows at once instead of waiting for scripts.
  flaps?: boolean;
  children: ReactNode;
};

function PlatformSection({ label, id, flaps = true, children }: PlatformSectionProps) {
  const headingId = useId();
  const flap = useFlapIn<HTMLHeadingElement>();

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="border-t-2 border-flap-edge py-12 md:py-16"
    >
      {/* Sections without an address are told apart by their heading. */}
      <div
        data-corgi-seat
        data-corgi-perch={id ?? label}
        className="relative mb-6 pr-corgi md:mb-8"
      >
        <h2
          {...(flaps ? flap : {})}
          id={headingId}
          className={cn(
            "flex items-center gap-4 font-sign text-3xl tracking-[0.08em] uppercase md:text-4xl",
            flaps && flapIn,
          )}
        >
          <span
            aria-hidden="true"
            className="size-4 shrink-0 rounded-full border-4 border-(--line)"
          />
          {site.labels[label]}
        </h2>
      </div>
      {children}
    </section>
  );
}

// The drawing is prerendered and stays as the fallback; the scene loads only on a client with WebGL,
// once the section comes within half a screen of view. Until the scene has drawn, the drawing holds
// the frame, then the two cross-fade.
function ArchitectureView({ study, highlighted }: { study: CaseStudy; highlighted: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const nearby = useInView(ref, { once: true, margin: "50% 0px" });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const webGL = useWebGL(nearby);
  const [drawn, setDrawn] = useState(false);

  return (
    <div ref={ref} className="grid grid-cols-1 *:col-start-1 *:row-start-1 lg:sticky lg:top-8">
      {webGL ? (
        <Suspense fallback={null}>
          <ArchitectureScene
            architecture={study.architecture}
            title={study.title}
            progress={scrollYProgress}
            highlighted={highlighted}
            drawn={drawn}
            onDrawn={() => setDrawn(true)}
          />
        </Suspense>
      ) : null}
      <div
        inert={drawn}
        aria-hidden={drawn || undefined}
        className={cn(crossFade, drawn && "invisible opacity-0")}
      >
        <ArchitectureDrawing
          architecture={study.architecture}
          title={study.title}
          highlighted={highlighted}
        />
      </div>
    </div>
  );
}

// Drawn on a 1440 by 260 strip behind the header; its low run stays in the header's bottom padding, clear of the details row.
const platformRoute: Omit<Route, "line"> = {
  points: [
    [-40, 230],
    [600, 230],
    [770, 60],
    [1480, 60],
  ],
  stations: [
    [300, 230],
    [920, 60],
    [1200, 60],
  ],
};

function neighboursOf(study: CaseStudy) {
  const index = caseStudies.findIndex((candidate) => candidate.slug === study.slug);
  const count = caseStudies.length;
  return {
    previous: caseStudies[(index - 1 + count) % count],
    next: caseStudies[(index + 1) % count],
  };
}

// The arrow nudges the way the departure leaves.
const departureArrows = {
  previousDeparture: {
    Arrow: IconArrowLeft,
    nudge: "motion-safe:group-hover:-translate-x-1 motion-safe:group-focus-visible:-translate-x-1",
  },
  nextDeparture: {
    Arrow: IconArrowRight,
    nudge: "motion-safe:group-hover:translate-x-1 motion-safe:group-focus-visible:translate-x-1",
  },
} as const;

function DepartureLink({ study, way }: { study: CaseStudy; way: keyof typeof departureArrows }) {
  const { Arrow, nudge } = departureArrows[way];

  return (
    <Link
      to="/work/$slug"
      params={{ slug: study.slug }}
      className={cn(
        "group flex flex-col items-start gap-4 py-6 md:py-10",
        way === "nextDeparture" && "md:items-end md:text-right",
      )}
    >
      <span
        className={cn(
          "flex items-center gap-2 font-sign text-lg tracking-[0.14em] text-dim uppercase transition-colors duration-(--motion-quick) ease-out group-hover:text-ink group-focus-visible:text-ink",
          way === "nextDeparture" && "flex-row-reverse",
        )}
      >
        <Arrow
          aria-hidden="true"
          stroke={1.75}
          className={cn(
            "size-5 shrink-0 transition-transform duration-(--motion-quick) ease-out",
            nudge,
          )}
        />
        {site.labels[way]}
      </span>
      <span className="font-sign text-2xl leading-tight tracking-[0.04em] text-balance uppercase md:text-3xl">
        {study.title}
      </span>
      <Sign platform={{ number: platformNumber(study), line: study.line }} tone={study.status}>
        {site.labels[study.status]}
      </Sign>
    </Link>
  );
}

export function PlatformPage({ study }: { study: CaseStudy }) {
  const Interface = interfaces[study.slug];
  const [highlighted, setHighlighted] = useState<string[]>([]);
  const [whatItDoes, architecture, decisions] = platformSections;
  const { previous, next } = neighboursOf(study);

  return (
    <>
      <SectionMenu sections={platformSections} />
      {/* The header's line runs the full window width; the page clips it at the window's edges. */}
      <main
        data-line={study.line}
        className={cn("overflow-x-clip pb-16 md:pb-0", besideSectionMenu)}
      >
        <header className="relative isolate flex flex-col gap-6 py-12 md:py-20">
          <LineMap
            routes={[{ line: study.line, ...platformRoute }]}
            width={1440}
            height={260}
            className="absolute top-0 -left-(--gutter) -z-10 h-full w-screen"
          />
          <h1>
            <FlapText
              text={study.title}
              columns={28}
              size="small"
              tone={study.status === "now" ? "amber" : "ink"}
              animate={false}
            />
          </h1>
          <div className="map-label flex w-fit flex-wrap items-center gap-x-6 gap-y-3 font-sign text-lg tracking-[0.06em] text-dim uppercase md:text-xl">
            <DomainLabel study={study} />
            <span className="tabular-nums">
              {yearSpan(study.period.start, study.period.end, site.labels.present)}
            </span>
            <span className="inline-block origin-top motion-safe:animate-flap-in motion-safe:[animation-delay:150ms]">
              <Sign
                platform={{ number: platformNumber(study), line: study.line }}
                tone={study.status}
              >
                {site.labels[study.status]}
              </Sign>
            </span>
          </div>
        </header>

        <PlatformSection label={whatItDoes.label} id={whatItDoes.id} flaps={false}>
          <p className="mb-10 max-w-[65ch] text-lg leading-relaxed md:mb-12">{study.summary}</p>
          <Interface />
        </PlatformSection>

        {/* From lg the decisions run beside the architecture, which stays in view while they scroll. */}
        <div className="lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-12">
          <PlatformSection label={architecture.label} id={architecture.id}>
            <ArchitectureView study={study} highlighted={highlighted} />
          </PlatformSection>
          <PlatformSection label={decisions.label} id={decisions.id}>
            <DecisionSignals study={study} onHighlight={setHighlighted} />
          </PlatformSection>
        </div>

        <div className="grid md:grid-cols-2 md:gap-12">
          <PlatformSection label="share">
            <p className="max-w-[65ch] text-lg leading-relaxed">{study.share}</p>
          </PlatformSection>
          <PlatformSection label="stack">
            <StackTags items={study.stack} />
          </PlatformSection>
        </div>

        <nav
          aria-label={site.labels.departures}
          className="grid border-t-2 border-flap-edge md:grid-cols-2 md:gap-12"
        >
          <DepartureLink study={previous} way="previousDeparture" />
          <DepartureLink study={next} way="nextDeparture" />
        </nav>

        <Link
          to="/"
          hash="departures"
          className="block border-t-2 border-flap-edge py-8 font-sign text-2xl tracking-[0.08em] text-dim uppercase transition-colors duration-(--motion-quick) ease-out hover:text-ink md:py-10 md:text-3xl"
        >
          {site.labels.backToDepartures}
        </Link>
      </main>
    </>
  );
}

import { lazy, Suspense, useRef, useState } from "react";
import { useInView, useScroll } from "motion/react";
import { Link } from "@tanstack/react-router";
import { IconArrowLeft, IconArrowRight, IconArrowUpRight } from "@tabler/icons-react";
import { BoardSection } from "@/components/ui/board-section";
import { FlapText } from "@/components/ui/flap-text";
import { StackTags } from "@/components/ui/stack-tags";
import { neighboursOf } from "@/content/case-studies";
import { periodOf } from "@/content/periods";
import type { CaseStudy, Decision } from "@/content/schema";
import { departuresId, mainContentId, platformSections } from "@/content/sections";
import { site } from "@/content/site";
import { SectionMenu, besideSectionMenu } from "@/features/navigation/section-menu";
import { cn } from "@/lib/cn";
import { ArchitectureDrawing, crossFade } from "./architecture-drawing";
import { Decisions } from "./decisions";
import { DomainLabel } from "./domain-label";
import { galleries, interfaces } from "./interfaces/registry";
import { PlatformSign } from "./platform-sign";
import { useWebGL } from "./use-webgl";

const ArchitectureScene = lazy(() =>
  import("./architecture-scene").then((module) => ({ default: module.ArchitectureScene })),
);

// The prerendered drawing holds the frame until the scene, loaded near the view on a WebGL client, has drawn.
function ArchitectureView({ study, highlighted }: { study: CaseStudy; highlighted: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const nearby = useInView(ref, { once: true, margin: "50% 0px" });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const webGL = useWebGL(nearby);
  const [drawn, setDrawn] = useState(false);

  return (
    <div ref={ref} className="flex flex-col gap-4 lg:sticky lg:top-8">
      <p className="hidden text-sm text-dim lg:block">{site.labels.routeHint}</p>
      <div className="grid grid-cols-1 *:col-start-1 *:row-start-1">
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
    </div>
  );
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
      <PlatformSign study={study} />
    </Link>
  );
}

function ProductLink({ url }: { url: string }) {
  const host = new URL(url).hostname.replace(/^www\./, "");

  return (
    <a
      href={url}
      className="inline-flex items-center gap-1 underline decoration-dim underline-offset-4 transition-colors duration-(--motion-quick) ease-out hover:text-ink hover:decoration-ink"
    >
      {host}
      <IconArrowUpRight aria-hidden="true" stroke={1.75} className="size-5" />
    </a>
  );
}

export function PlatformPage({ study }: { study: CaseStudy }) {
  const Interface = interfaces[study.slug];
  const Gallery = galleries[study.slug];
  const [lit, setLit] = useState<Decision>();
  const highlighted = lit ? lit.nodes : [];
  const [whatItDoes, architecture, decisions] = platformSections;
  const { previous, next } = neighboursOf(study);

  return (
    <>
      <SectionMenu sections={platformSections} />
      <main id={mainContentId} data-line={study.line} className={besideSectionMenu}>
        <header className="flex flex-col gap-6 py-12 md:py-20">
          <h1>
            <FlapText
              lines={[study.title]}
              columns={28}
              size="small"
              tone={study.status === "now" ? "amber" : "ink"}
            />
          </h1>
          <div className="flex w-fit flex-wrap items-center gap-x-6 gap-y-3 font-sign text-lg tracking-[0.06em] text-dim uppercase md:text-xl">
            <DomainLabel study={study} />
            <span className="tabular-nums">{periodOf(study.period)}</span>
            {study.url ? <ProductLink url={study.url} /> : null}
            <span className="inline-block origin-top motion-safe:animate-flap-in motion-safe:[animation-delay:150ms]">
              <PlatformSign study={study} />
            </span>
          </div>
        </header>

        <BoardSection label={whatItDoes.label} id={whatItDoes.id} marker="line" flaps={false}>
          <p className="mb-10 max-w-[65ch] text-lg leading-relaxed md:mb-12">{study.summary}</p>
          <div className="flex flex-col gap-12">
            <Interface />
            {Gallery ? <Gallery /> : null}
          </div>
        </BoardSection>

        {/* From lg the decisions run beside the architecture, which stays in view while they scroll. */}
        <div className="lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-12">
          <BoardSection label={architecture.label} id={architecture.id} marker="line">
            <ArchitectureView study={study} highlighted={highlighted} />
          </BoardSection>
          <BoardSection label={decisions.label} id={decisions.id} marker="line">
            <Decisions study={study} lit={lit} onLight={setLit} />
          </BoardSection>
        </div>

        <div className="grid md:grid-cols-2 md:gap-12">
          <BoardSection label="share" marker="line">
            <p className="max-w-[65ch] text-lg leading-relaxed">{study.share}</p>
          </BoardSection>
          <BoardSection label="stack" marker="line">
            <StackTags items={study.stack} />
          </BoardSection>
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
          hash={departuresId}
          className="block border-t-2 border-flap-edge py-8 font-sign text-2xl tracking-[0.08em] text-dim uppercase transition-colors duration-(--motion-quick) ease-out hover:text-ink md:py-10 md:text-3xl"
        >
          {site.labels.backToDepartures}
        </Link>
      </main>
    </>
  );
}

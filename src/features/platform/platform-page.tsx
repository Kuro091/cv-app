import { lazy, Suspense, useId, useRef, type ReactNode } from "react";
import { useInView, useScroll } from "motion/react";
import { Link } from "@tanstack/react-router";
import { Sign } from "@/components/ui/sign";
import { StackTags } from "@/components/ui/stack-tags";
import { platformNumber } from "@/content/case-studies";
import type { CaseStudy, LabelKey } from "@/content/schema";
import { site } from "@/content/site";
import { DomainLabel } from "@/features/board/domain-label";
import { FlapText } from "@/features/board/flap-text";
import { LineMap, type Route } from "@/features/board/line-map";
import { yearSpan } from "@/lib/year-span";
import { ArchitectureDrawing } from "./architecture-drawing";
import { interfaces } from "./interfaces/registry";
import { useWebGL } from "./use-webgl";

const ArchitectureScene = lazy(() =>
  import("./architecture-scene").then((module) => ({ default: module.ArchitectureScene })),
);

function PlatformSection({ label, children }: { label: LabelKey; children: ReactNode }) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="border-t-2 border-flap-edge py-12 md:py-16">
      <h2
        id={headingId}
        className="mb-6 flex items-center gap-4 font-sign text-3xl tracking-[0.08em] uppercase md:mb-8 md:text-4xl"
      >
        <span
          aria-hidden="true"
          className="size-4 shrink-0 rounded-full border-4 border-(--line)"
        />
        {site.labels[label]}
      </h2>
      {children}
    </section>
  );
}

// The drawing is prerendered and stays as the fallback; the scene loads only on a client with WebGL,
// once the section comes within half a screen of view.
function ArchitectureView({ study }: { study: CaseStudy }) {
  const ref = useRef<HTMLDivElement>(null);
  const nearby = useInView(ref, { once: true, margin: "50% 0px" });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const webGL = useWebGL(nearby);
  const drawing = <ArchitectureDrawing architecture={study.architecture} title={study.title} />;

  return (
    <div ref={ref}>
      {webGL ? (
        <Suspense fallback={drawing}>
          <ArchitectureScene
            architecture={study.architecture}
            title={study.title}
            progress={scrollYProgress}
          />
        </Suspense>
      ) : (
        drawing
      )}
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

export function PlatformPage({ study }: { study: CaseStudy }) {
  const Interface = interfaces[study.slug];

  return (
    // The header's line runs the full window width; the page clips it at the window's edges.
    <main data-line={study.line} className="overflow-x-clip">
      <div className="mx-auto max-w-7xl px-4 md:px-10">
        <div className="pt-6 md:pt-9">
          <Link
            to="/"
            className="font-sign text-lg tracking-[0.14em] text-dim uppercase underline decoration-flap-edge underline-offset-4 hover:text-ink hover:decoration-ink"
          >
            {site.labels.home}
          </Link>
        </div>

        <header className="relative isolate flex flex-col gap-6 py-12 md:py-20">
          <LineMap
            routes={[{ line: study.line, ...platformRoute }]}
            width={1440}
            height={260}
            className="absolute top-0 left-1/2 -z-10 h-full w-screen -translate-x-1/2"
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
            <Sign
              platform={{ number: platformNumber(study), line: study.line }}
              tone={study.status}
            >
              {site.labels[study.status]}
            </Sign>
          </div>
        </header>

        <PlatformSection label="whatItDoes">
          <p className="mb-10 max-w-[65ch] text-lg leading-relaxed md:mb-12">{study.summary}</p>
          <Interface />
        </PlatformSection>

        <PlatformSection label="architecture">
          <ArchitectureView study={study} />
        </PlatformSection>

        <PlatformSection label="decisions">
          <ol>
            {study.decisions.map((decision) => (
              <li
                key={decision.title}
                className="grid gap-2 border-b border-flap-edge py-6 first:pt-0 last:border-b-0 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] md:gap-10"
              >
                <h3 className="font-sign text-2xl leading-tight tracking-[0.04em] uppercase">
                  {decision.title}
                </h3>
                <p className="max-w-[65ch] leading-relaxed text-dim">{decision.why}</p>
              </li>
            ))}
          </ol>
        </PlatformSection>

        <div className="grid md:grid-cols-2 md:gap-12">
          <PlatformSection label="share">
            <p className="max-w-[65ch] text-lg leading-relaxed">{study.share}</p>
          </PlatformSection>
          <PlatformSection label="stack">
            <StackTags items={study.stack} />
          </PlatformSection>
        </div>

        <Link
          to="/"
          hash="departures"
          className="block border-t-2 border-flap-edge py-8 font-sign text-2xl tracking-[0.08em] text-dim uppercase transition-colors duration-(--motion-quick) ease-out hover:text-ink md:py-10 md:text-3xl"
        >
          {site.labels.backToDepartures}
        </Link>
      </div>
    </main>
  );
}

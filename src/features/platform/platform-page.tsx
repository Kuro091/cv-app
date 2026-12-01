import { lazy, Suspense, useId, useRef, type ReactNode } from "react";
import { useInView, useScroll } from "motion/react";
import { Link } from "@tanstack/react-router";
import { Sign } from "@/components/ui/sign";
import { StackTags } from "@/components/ui/stack-tags";
import { platformNumber } from "@/content/case-studies";
import type { CaseStudy, LabelKey } from "@/content/schema";
import { site } from "@/content/site";
import { FlapText } from "@/features/board/flap-text";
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
        className="mb-6 font-sign text-3xl tracking-[0.08em] uppercase md:mb-8 md:text-4xl"
      >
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

export function PlatformPage({ study }: { study: CaseStudy }) {
  const Interface = interfaces[study.slug];

  return (
    <main className="mx-auto max-w-7xl px-4 md:px-10">
      <div className="pt-6 md:pt-9">
        <Link
          to="/"
          className="font-sign text-lg tracking-[0.14em] text-dim uppercase underline decoration-flap-edge underline-offset-4 hover:text-ink hover:decoration-ink"
        >
          {site.labels.home}
        </Link>
      </div>

      <header className="flex flex-col gap-6 py-12 md:py-20">
        <h1>
          <FlapText
            text={study.title}
            columns={28}
            size="small"
            tone={study.status === "now" ? "amber" : "ink"}
            animate={false}
          />
        </h1>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 font-sign text-lg tracking-[0.06em] text-dim uppercase md:text-xl">
          <span>{study.domain}</span>
          <span className="tabular-nums">
            {yearSpan(study.period.start, study.period.end, site.labels.present)}
          </span>
          <Sign number={platformNumber(study)} tone={study.status}>
            {site.labels[study.status]}
          </Sign>
        </div>
      </header>

      <PlatformSection label="whatItDoes">
        <p className="max-w-[65ch] text-lg leading-relaxed">{study.summary}</p>
      </PlatformSection>

      {Interface ? (
        <div className="pb-12 md:pb-16">
          <Interface />
        </div>
      ) : null}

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
    </main>
  );
}

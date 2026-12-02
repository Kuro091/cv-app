import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Sign } from "@/components/ui/sign";
import { platformNumber } from "@/content/case-studies";
import type { CaseStudy } from "@/content/schema";
import { site } from "@/content/site";
import { cn } from "@/lib/cn";
import { yearSpan } from "@/lib/year-span";
import { interfaces } from "@/features/platform/interfaces/registry";
import { DomainLabel } from "./domain-label";
import { lift } from "./flap-in";

type Tone = CaseStudy["status"];

export function mainStack(stack: string[]): string {
  return stack.slice(0, 3).join(" · ");
}

// Departures lead to a platform; roles are only listed, so their titles stand smaller.
const titleSizes = {
  departure: "text-2xl",
  role: "text-xl",
};

type BoardRowProps = {
  kind: keyof typeof titleSizes;
  period: string;
  title: string;
  detail: ReactNode;
  stack?: string[];
  tone: Tone;
  status?: ReactNode;
  preview?: ReactNode;
};

export function BoardRow({
  kind,
  period,
  title,
  detail,
  stack,
  tone,
  status,
  preview,
}: BoardRowProps) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 border-b border-flap-edge px-3 py-4 md:grid-cols-[10rem_minmax(0,1fr)_minmax(0,20rem)_7.5rem] md:py-5">
      <span className="font-sign text-lg tracking-[0.06em] text-dim tabular-nums uppercase md:text-xl">
        {period}
      </span>
      <span className="col-span-2 flex flex-col gap-1 md:col-span-1">
        <span
          className={cn(
            "font-sign leading-tight tracking-[0.04em] uppercase",
            titleSizes[kind],
            tone === "archived" ? "text-dim" : "text-ink",
          )}
        >
          {title}
        </span>
        <span className="text-sm text-dim">{detail}</span>
      </span>
      <span className="col-span-2 text-sm text-dim md:col-span-1">
        {stack ? mainStack(stack) : null}
      </span>
      <span className="col-start-2 row-start-1 origin-center justify-self-end motion-safe:group-hover/row:animate-flap-tick motion-safe:group-focus-visible/row:animate-flap-tick md:col-start-4">
        {status}
      </span>
      {preview}
    </div>
  );
}

// A row lifts off the board under the pointer or focus while its sign ticks over.
const rowLink = cn(
  "group/row relative block rounded-sm transition-[background-color,transform] duration-(--motion-quick) ease-out hover:bg-flap focus-visible:bg-flap",
  lift,
);

// The platform's recreated interface at desktop width, zoomed down into a card over the row on hover or focus.
function InterfacePreview({ study }: { study: CaseStudy }) {
  const Interface = interfaces[study.slug];

  return (
    <div
      data-preview
      data-line={study.line}
      aria-hidden="true"
      inert
      className="pointer-events-none invisible absolute right-3 bottom-[calc(100%-0.75rem)] z-20 w-[22rem] overflow-hidden border-2 border-t-4 border-flap-edge border-t-(--line) bg-board opacity-0 shadow-[0_18px_32px_-12px_rgb(0_0_0/0.8)] transition-[opacity,visibility,transform] duration-(--motion-quick) ease-out group-hover/row:visible group-hover/row:opacity-100 group-focus-visible/row:visible group-focus-visible/row:opacity-100 max-md:hidden motion-safe:translate-y-1 motion-safe:group-hover/row:translate-y-0 motion-safe:group-focus-visible/row:translate-y-0"
    >
      {/* The picture is cut short so the caption below it shows, zoomed back up to a readable line. */}
      <div className="w-[60rem] [zoom:0.36] [&_[role=img]]:max-h-[36rem] [&_[role=img]]:overflow-hidden [&_figcaption]:px-3 [&_figcaption]:pb-2 [&_figcaption]:[zoom:2.4] [&_figure]:gap-2">
        <Interface />
      </div>
    </div>
  );
}

export function DepartureRow({ study }: { study: CaseStudy }) {
  return (
    <Link to="/work/$slug" params={{ slug: study.slug }} className={rowLink}>
      <BoardRow
        kind="departure"
        period={yearSpan(study.period.start, study.period.end, site.labels.present)}
        title={study.title}
        detail={<DomainLabel study={study} />}
        stack={study.stack}
        tone={study.status}
        status={
          <Sign platform={{ number: platformNumber(study), line: study.line }} tone={study.status}>
            {site.labels[study.status]}
          </Sign>
        }
        preview={<InterfacePreview study={study} />}
      />
    </Link>
  );
}

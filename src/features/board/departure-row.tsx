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

type Tone = CaseStudy["status"];

export function mainStack(stack: string[]): string {
  return stack.slice(0, 3).join(" · ");
}

type BoardRowProps = {
  period: string;
  title: string;
  detail: ReactNode;
  stack?: string[];
  tone: Tone;
  status?: ReactNode;
  preview?: ReactNode;
};

export function BoardRow({ period, title, detail, stack, tone, status, preview }: BoardRowProps) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 border-b border-flap-edge px-3 py-4 md:grid-cols-[10rem_minmax(0,1fr)_minmax(0,20rem)_7.5rem] md:py-5">
      <span className="font-sign text-lg tracking-[0.06em] text-dim tabular-nums uppercase md:text-xl">
        {period}
      </span>
      <span className="col-span-2 flex flex-col gap-1 md:col-span-1">
        <span
          className={cn(
            "font-sign text-2xl leading-tight tracking-[0.04em] uppercase",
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
const rowLink =
  "group/row relative block rounded-sm transition-[background-color,transform] duration-(--motion-quick) ease-out hover:bg-flap focus-visible:bg-flap motion-safe:hover:-translate-y-0.5 motion-safe:focus-visible:-translate-y-0.5";

// The platform's own recreated interface, laid out at desktop width and zoomed down: a strip under
// the row on a phone, a card lifted above the row on hover or focus from md up.
function InterfacePreview({ study }: { study: CaseStudy }) {
  const Interface = interfaces[study.slug];

  return (
    <div
      data-preview
      data-line={study.line}
      aria-hidden="true"
      inert
      className="pointer-events-none col-span-2 mt-2 h-28 overflow-hidden border-2 border-flap-edge bg-board md:invisible md:absolute md:right-3 md:bottom-[calc(100%-0.75rem)] md:z-20 md:mt-0 md:h-auto md:max-h-60 md:w-[22rem] border-t-4 border-t-(--line) md:origin-bottom md:opacity-0 md:shadow-[0_18px_32px_-12px_rgb(0_0_0/0.8)] md:transition-[opacity,visibility,transform] md:duration-(--motion-quick) md:ease-out md:group-hover/row:visible md:group-hover/row:opacity-100 md:group-focus-visible/row:visible md:group-focus-visible/row:opacity-100 motion-safe:md:translate-y-1 motion-safe:md:group-hover/row:translate-y-0 motion-safe:md:group-focus-visible/row:translate-y-0"
    >
      <div className="w-[60rem] [zoom:0.36] [&_figcaption]:hidden">
        <Interface />
      </div>
    </div>
  );
}

export function DepartureRow({ study }: { study: CaseStudy }) {
  return (
    <Link to="/work/$slug" params={{ slug: study.slug }} className={rowLink}>
      <BoardRow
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

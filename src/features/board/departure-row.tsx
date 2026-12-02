import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Sign } from "@/components/ui/sign";
import { platformNumber } from "@/content/case-studies";
import type { CaseStudy } from "@/content/schema";
import { site } from "@/content/site";
import { cn } from "@/lib/cn";
import { yearSpan } from "@/lib/year-span";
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
};

export function BoardRow({ period, title, detail, stack, tone, status }: BoardRowProps) {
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
    </div>
  );
}

// A row lifts off the board under the pointer or focus while its sign ticks over.
const rowLink =
  "group/row block rounded-sm transition-[background-color,transform] duration-(--motion-quick) ease-out hover:bg-flap focus-visible:bg-flap motion-safe:hover:-translate-y-0.5 motion-safe:focus-visible:-translate-y-0.5";

export function BoardRowLink({ href, ...row }: BoardRowProps & { href: string }) {
  return (
    <a href={href} className={rowLink}>
      <BoardRow {...row} />
    </a>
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
      />
    </Link>
  );
}

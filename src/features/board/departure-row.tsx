import type { ReactNode } from "react";
import { Sign } from "@/components/ui/sign";
import type { CaseStudy } from "@/content/schema";
import { site } from "@/content/site";
import { cn } from "@/lib/cn";

type Tone = CaseStudy["status"];

export function yearSpan(start: string, end: string | null): string {
  const startYear = start.slice(0, 4);
  const endYear = end === null ? site.labels.present : end.slice(0, 4);
  return startYear === endYear ? startYear : `${startYear} – ${endYear}`;
}

export function mainStack(stack: string[]): string {
  return stack.slice(0, 3).join(" · ");
}

type BoardRowProps = {
  period: string;
  title: string;
  detail: string;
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
      <span className="col-start-2 row-start-1 justify-self-end md:col-start-4">{status}</span>
    </div>
  );
}

export function BoardRowLink({ href, ...row }: BoardRowProps & { href: string }) {
  return (
    <a
      href={href}
      className="block rounded-sm transition-colors duration-(--motion-quick) ease-out hover:bg-flap"
    >
      <BoardRow {...row} />
    </a>
  );
}

export function DepartureRow({ study }: { study: CaseStudy }) {
  return (
    <BoardRowLink
      href={`/work/${study.slug}`}
      period={yearSpan(study.period.start, study.period.end)}
      title={study.title}
      detail={study.domain}
      stack={study.stack}
      tone={study.status}
      status={<Sign tone={study.status}>{site.labels[study.status]}</Sign>}
    />
  );
}

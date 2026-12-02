import { useId, useState, type PointerEvent } from "react";
import type { CaseStudy, Decision } from "@/content/schema";
import { site } from "@/content/site";
import { cn } from "@/lib/cn";

type Light = (decision: Decision | undefined) => void;

type DecisionItemProps = {
  decision: Decision;
  number: number;
  stops: string;
  lit: boolean;
  onPoint: Light;
  onFocusChange: Light;
};

function DecisionItem({ decision, number, stops, lit, onPoint, onFocusChange }: DecisionItemProps) {
  const titleId = useId();
  // A tap already focuses the decision, which lights it; touch pointers would clear it again as they lift.
  const point = (next: Decision | undefined) => (event: PointerEvent) => {
    if (event.pointerType !== "touch") onPoint(next);
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- hover and focus only mirror the decision onto the architecture; they act on nothing
    <article
      aria-labelledby={titleId}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- focus lights the decision's route in the architecture
      tabIndex={0}
      onPointerEnter={point(decision)}
      onPointerLeave={point(undefined)}
      onFocus={() => onFocusChange(decision)}
      onBlur={() => onFocusChange(undefined)}
      className="grid grid-cols-[2rem_minmax(0,1fr)] gap-y-3 py-6 md:py-7"
    >
      <h3
        id={titleId}
        className="col-span-2 grid grid-cols-subgrid font-sign text-2xl leading-tight tracking-[0.04em] text-balance uppercase"
      >
        <span
          aria-hidden="true"
          data-lit={lit || undefined}
          className={cn(
            "tabular-nums transition-colors duration-(--motion-quick) ease-out",
            lit ? "text-(--line)" : "text-dim",
          )}
        >
          {number}
        </span>
        {decision.title}
      </h3>
      <p className="col-start-2 max-w-[65ch] leading-relaxed text-dim">{decision.why}</p>
      <p className="col-start-2 text-sm leading-relaxed text-dim">
        <span className="mr-2 font-sign text-base tracking-[0.1em] text-ink uppercase">
          {site.labels.callsAt}
        </span>
        {stops}
      </p>
    </article>
  );
}

type Props = { study: CaseStudy; lit: Decision | undefined; onLight: Light };

export function Decisions({ study, lit, onLight }: Props) {
  // The pointer previews a decision; when it leaves, the keyboard-focused one, if any, lights again.
  const [focused, setFocused] = useState<Decision>();
  const stopsOf = (decision: Decision) =>
    study.architecture.nodes
      .filter((node) => decision.nodes.includes(node.id))
      .map((node) => node.label)
      .join(" · ");

  function point(decision: Decision | undefined) {
    onLight(decision ?? focused);
  }

  function focusChange(decision: Decision | undefined) {
    setFocused(decision);
    onLight(decision);
  }

  return (
    <>
      <ol className="divide-y divide-flap-edge">
        {study.decisions.map((decision, index) => (
          <li key={decision.title}>
            <DecisionItem
              decision={decision}
              number={index + 1}
              stops={stopsOf(decision)}
              lit={decision === lit}
              onPoint={point}
              onFocusChange={focusChange}
            />
          </li>
        ))}
      </ol>
      {/* The scene is hidden from assistive technology, so the route a focused decision lights is read out here. */}
      <p aria-live="polite" className="sr-only">
        {focused && `${site.labels.routeLit}: ${stopsOf(focused)}`}
      </p>
    </>
  );
}

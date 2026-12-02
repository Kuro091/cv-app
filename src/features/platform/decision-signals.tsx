import { useId, useRef, type PointerEvent } from "react";
import {
  IconArchive,
  IconArrowsLeftRight,
  IconBraces,
  IconBroadcast,
  IconChecklist,
  IconCloudUpload,
  IconCoin,
  IconDatabaseOff,
  IconFileCode,
  IconGitCompare,
  IconHandStop,
  IconLayoutDashboard,
  IconLink,
  IconPlayerRecord,
  IconPuzzle,
  IconRefresh,
  IconRepeat,
  IconReportAnalytics,
  IconSchema,
  IconStack2,
  IconTag,
  IconUserCheck,
  type TablerIcon,
} from "@tabler/icons-react";
import { numberPlate } from "@/components/ui/sign";
import type { CaseStudy, Decision } from "@/content/schema";
import { site } from "@/content/site";
import { iconNudge } from "@/features/board/flap-in";
import { cn } from "@/lib/cn";

const pictograms = {
  queue: IconStack2,
  replay: IconRepeat,
  cache: IconArchive,
  component: IconPuzzle,
  socket: IconBroadcast,
  contract: IconFileCode,
  compare: IconGitCompare,
  address: IconLink,
  shape: IconBraces,
  marker: IconTag,
  pointer: IconArrowsLeftRight,
  stop: IconHandStop,
  check: IconChecklist,
  schema: IconSchema,
  query: IconReportAnalytics,
  admin: IconLayoutDashboard,
  offload: IconCloudUpload,
  update: IconRefresh,
  approval: IconUserCheck,
  budget: IconCoin,
  worker: IconDatabaseOff,
  recording: IconPlayerRecord,
} satisfies Record<Decision["pictogram"], TablerIcon>;

type Highlight = (nodes: string[]) => void;

type SignalProps = {
  decision: Decision;
  number: number;
  stops: string;
  onPoint: (nodes: string[]) => void;
  onFocusChange: (nodes: string[]) => void;
};

function Signal({ decision, number, stops, onPoint, onFocusChange }: SignalProps) {
  const titleId = useId();
  const Pictogram = pictograms[decision.pictogram];
  // A tap already focuses the card, which lights it; touch pointers would clear it again as they lift.
  const point = (nodes: string[]) => (event: PointerEvent) => {
    if (event.pointerType !== "touch") onPoint(nodes);
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- hover and focus only mirror the card onto the architecture; they act on nothing
    <article
      aria-labelledby={titleId}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- focus lights the decision's nodes in the architecture
      tabIndex={0}
      onPointerEnter={point(decision.nodes)}
      onPointerLeave={point([])}
      onFocus={() => onFocusChange(decision.nodes)}
      onBlur={() => onFocusChange([])}
      className="group relative flex h-full flex-col gap-4 overflow-hidden rounded-md border-2 border-flap-edge bg-flap px-5 pt-7 pb-5 transition-[border-color,transform] duration-(--motion-quick) ease-out hover:border-(--line) focus-visible:border-(--line) motion-safe:hover:-translate-y-0.5 motion-safe:focus-visible:-translate-y-0.5 md:px-7 md:pt-8 md:pb-6"
    >
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-(--line)" />
      <div className="flex items-center gap-3 font-sign text-lg tracking-[0.1em] uppercase">
        <span className={cn(numberPlate({ tone: "live" }), "py-0.5")}>
          <span className="sr-only">{site.labels.signal} </span>
          {number}
        </span>
        <Pictogram
          aria-hidden="true"
          stroke={1.5}
          className={cn("size-7 shrink-0 text-(--line)", iconNudge)}
        />
      </div>
      <h3
        id={titleId}
        className="font-sign text-2xl leading-tight tracking-[0.04em] text-balance uppercase md:text-[1.75rem]"
      >
        {decision.title}
      </h3>
      <p className="max-w-[65ch] leading-relaxed text-dim">{decision.why}</p>
      <p className="mt-auto border-t border-flap-edge pt-4 text-sm leading-relaxed text-dim">
        <span className="mr-2 font-sign text-base tracking-[0.1em] text-ink uppercase">
          {site.labels.callsAt}
        </span>
        {stops}
      </p>
    </article>
  );
}

type Props = { study: CaseStudy; onHighlight: Highlight };

export function DecisionSignals({ study, onHighlight }: Props) {
  // The pointer previews a card; when it leaves, the keyboard-focused card, if any, lights again.
  const focused = useRef<string[]>([]);
  const stopsOf = (decision: Decision) =>
    study.architecture.nodes
      .filter((node) => decision.nodes.includes(node.id))
      .map((node) => node.label)
      .join(" · ");

  function point(nodes: string[]) {
    onHighlight(nodes.length > 0 ? nodes : focused.current);
  }

  function focusChange(nodes: string[]) {
    focused.current = nodes;
    onHighlight(nodes);
  }

  return (
    <ol className="grid gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-1">
      {study.decisions.map((decision, index) => (
        <li key={decision.title} className="md:max-lg:odd:last:col-span-2">
          <Signal
            decision={decision}
            number={index + 1}
            stops={stopsOf(decision)}
            onPoint={point}
            onFocusChange={focusChange}
          />
        </li>
      ))}
    </ol>
  );
}

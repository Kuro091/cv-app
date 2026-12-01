import { driverTablet } from "@/content/interface-samples";
import { cn } from "@/lib/cn";
import { RecreatedFigure } from "./recreated-figure";

type Stop = (typeof driverTablet.stops)[number];
type SyncAction = (typeof driverTablet.sync.actions)[number];
type Point = Stop["at"];

const stopBadges = {
  done: "bg-app-done text-app",
  skipped: "border border-app-dim text-app-dim",
  current: "bg-amber text-app-ink",
  next: "border border-app-ink text-app-ink",
} satisfies Record<Stop["state"], string>;

const mapMarkers = {
  done: { circle: "fill-app-done stroke-app-done", number: "fill-app" },
  skipped: { circle: "fill-app stroke-app-dim", number: "fill-app-dim" },
  current: { circle: "fill-amber stroke-app-ink", number: "fill-app-ink" },
  next: { circle: "fill-app stroke-app-ink", number: "fill-app-ink" },
} satisfies Record<Stop["state"], { circle: string; number: string }>;

const syncChips = {
  sent: "border border-app/50",
  sending: "bg-amber text-app-ink",
  waiting: "border border-dashed border-app/50",
} satisfies Record<SyncAction["state"], string>;

const streets = [
  "M0 52 H356",
  "M0 132 H356",
  "M0 214 H356",
  "M176 172 H356",
  "M56 0 V266",
  "M176 0 V266",
  "M300 0 V266",
];

const polyline = (points: Point[]) => points.map(([x, y]) => `${x},${y}`).join(" ");

function TabletHeader() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-app-line px-4 py-3">
      <div>
        <p className="text-base font-semibold">{driverTablet.title}</p>
        <p className="text-app-dim">{driverTablet.round}</p>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-app-dim">{driverTablet.vehicle}</span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-app-line px-2.5 py-0.5 text-xs font-semibold">
          <span className="size-2 rounded-full bg-app-done" />
          {driverTablet.connection}
        </span>
      </div>
    </div>
  );
}

function SyncBanner() {
  return (
    <div className="bg-app-ink px-4 py-3 text-app">
      <p className="font-semibold">{driverTablet.sync.title}</p>
      <ul className="mt-2 flex flex-col gap-2 @xl:flex-row @xl:flex-wrap @xl:gap-x-6">
        {driverTablet.sync.actions.map((action) => (
          <li key={action.label} className="flex items-center gap-2">
            <span
              className={cn(
                "rounded-sm px-1.5 py-0.5 text-xs font-semibold",
                syncChips[action.state],
              )}
            >
              {driverTablet.syncStates[action.state]}
            </span>
            {action.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

function StopRow({ stop, number }: { stop: Stop; number: number }) {
  return (
    <li
      className={cn("flex items-start gap-3 px-4 py-3", stop.state === "current" && "bg-app-panel")}
    >
      <span
        className={cn(
          "grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums",
          stopBadges[stop.state],
        )}
      >
        {number}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block font-semibold", stop.state === "skipped" && "text-app-dim")}>
          {stop.street}
        </span>
        <span className="block text-app-dim">{stop.bin}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <span className="text-app-dim tabular-nums">{stop.window}</span>
        <span className="text-xs font-semibold tracking-wide uppercase">
          {driverTablet.stopStates[stop.state]}
        </span>
      </span>
    </li>
  );
}

function RouteMap() {
  const points = driverTablet.stops.map((stop) => stop.at);
  const current = driverTablet.stops.findIndex((stop) => stop.state === "current");

  return (
    <div className="border-t border-app-line bg-app-panel p-3 @2xl:border-t-0 @2xl:border-l">
      <p className="mb-2 text-xs font-semibold tracking-wide text-app-dim uppercase">
        {driverTablet.map}
      </p>
      <svg viewBox="0 0 356 266" className="block h-auto w-full rounded-sm bg-app-line/40">
        {streets.map((street) => (
          <path key={street} d={street} strokeWidth={14} className="stroke-app" />
        ))}
        <polyline
          points={polyline(points.slice(current))}
          fill="none"
          strokeWidth={4}
          strokeDasharray="1 8"
          strokeLinecap="round"
          className="stroke-app-ink"
        />
        <polyline
          points={polyline(points.slice(0, current + 1))}
          fill="none"
          strokeWidth={4}
          strokeLinejoin="round"
          className="stroke-app-ink"
        />
        {driverTablet.stops.map((stop, index) => (
          <g key={stop.street}>
            <circle
              cx={stop.at[0]}
              cy={stop.at[1]}
              r={stop.state === "current" ? 15 : 11}
              strokeWidth={2}
              className={mapMarkers[stop.state].circle}
            />
            <text
              x={stop.at[0]}
              y={stop.at[1]}
              textAnchor="middle"
              dominantBaseline="central"
              className={cn("text-xs font-semibold", mapMarkers[stop.state].number)}
            >
              {index + 1}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function DriverTablet() {
  return (
    <RecreatedFigure summary={driverTablet.summary}>
      <div className="@container max-w-4xl rounded-[1.75rem] border-2 border-flap-edge bg-flap p-2.5 md:p-4">
        <div className="overflow-hidden rounded-xl bg-app text-sm text-app-ink">
          <TabletHeader />
          <SyncBanner />
          <div className="grid @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <ol className="divide-y divide-app-line">
              {driverTablet.stops.map((stop, index) => (
                <StopRow key={stop.street} stop={stop} number={index + 1} />
              ))}
            </ol>
            <RouteMap />
          </div>
        </div>
      </div>
    </RecreatedFigure>
  );
}

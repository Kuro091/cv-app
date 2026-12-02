import type { ReactNode } from "react";
import { RecreatedFigure } from "@/components/ui/recreated-figure";
import { medicalSalesApp } from "@/content/interface-samples";
import { cn } from "@/lib/cn";
import { FieldList } from "./field-list";
import { StatusChip } from "./status-chip";

const { plan, scan } = medicalSalesApp;

type Call = (typeof plan.calls)[number];
type Tab = (typeof medicalSalesApp.tabs)[number];

const callChips = {
  completed: "bg-app-done text-app",
  inProgress: "bg-amber text-app-ink",
  planned: "border border-app-ink",
  cancelled: "border border-app-dim text-app-dim",
} satisfies Record<Call["state"], string>;

const barWidths = [
  2, 1, 1, 2, 3, 1, 1, 1, 2, 2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 1, 1, 3, 2, 1, 1, 2, 1,
];

function barcodeBars(widths: number[]) {
  let x = 0;
  return widths.flatMap((width, index) => {
    const bar = { x, width };
    x += width;
    return index % 2 === 0 ? [bar] : [];
  });
}

const bars = barcodeBars(barWidths);

function Phone({ tab, children }: { tab: Tab; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[21rem] rounded-[2.25rem] border-2 border-flap-edge bg-flap p-2">
      <div className="flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-app text-sm text-app-ink">
        <div className="flex flex-1 flex-col">{children}</div>
        <ul className="grid grid-cols-4 border-t border-app-line text-center text-xs">
          {medicalSalesApp.tabs.map((item) => (
            <li
              key={item}
              className={cn(
                "border-t-2 py-3",
                item === tab ? "border-app-ink font-semibold" : "border-transparent text-app-dim",
              )}
            >
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function CallRow({ call }: { call: Call }) {
  return (
    <li className={cn("flex gap-3 px-4 py-3", call.state === "inProgress" && "bg-app-panel")}>
      <span className="w-11 shrink-0 font-semibold tabular-nums">{call.time}</span>
      <span className="flex min-w-0 flex-col items-start gap-0.5">
        <span className={cn("font-semibold", call.state === "cancelled" && "text-app-dim")}>
          {call.kind}
        </span>
        <span>{call.contact}</span>
        <span className="text-app-dim">{call.place}</span>
        <StatusChip className={cn("mt-1", callChips[call.state])}>
          {medicalSalesApp.callStates[call.state]}
        </StatusChip>
      </span>
    </li>
  );
}

function PlanScreen() {
  return (
    <Phone tab={plan.tab}>
      <div className="flex items-baseline justify-between px-4 pt-5 pb-3">
        <p className="text-base font-semibold">{plan.title}</p>
        <p className="text-app-dim">{plan.month}</p>
      </div>
      <ol className="grid grid-cols-7 px-2 text-center tabular-nums">
        {plan.week.map((date) => (
          <li key={date} className="grid place-items-center py-1">
            <span
              className={cn(
                "grid size-8 place-items-center rounded-full",
                date === plan.today ? "bg-app-ink font-semibold text-app" : "text-app-dim",
              )}
            >
              {date}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 border-b border-app-line px-4 pb-2 font-semibold">{plan.day}</p>
      <ol className="divide-y divide-app-line">
        {plan.calls.map((call) => (
          <CallRow key={call.time} call={call} />
        ))}
      </ol>
      <p className="mt-auto flex justify-end p-4">
        <span className="rounded-full bg-amber px-4 py-2 font-semibold text-app-ink">
          {plan.newActivity}
        </span>
      </p>
    </Phone>
  );
}

function Viewfinder() {
  return (
    <div className="bg-app-ink px-4 pt-4 pb-3 text-app">
      <svg viewBox="0 0 240 150" className="block h-auto w-full">
        <rect x={30} y={22} width={180} height={106} rx={6} className="fill-app" />
        <rect x={46} y={36} width={92} height={7} rx={2} className="fill-app-line" />
        <rect x={46} y={49} width={60} height={7} rx={2} className="fill-app-line" />
        <g transform="translate(61 68) scale(2.5 1)">
          {bars.map((bar) => (
            <rect key={bar.x} x={bar.x} width={bar.width} height={44} className="fill-app-ink" />
          ))}
        </g>
        <path
          d="M48 72 V60 H60 M180 60 H192 V72 M192 106 V118 H180 M60 118 H48 V106"
          fill="none"
          strokeWidth={3}
          strokeLinecap="round"
          className="stroke-amber"
        />
      </svg>
      <p className="mt-2 text-center">{scan.hint}</p>
    </div>
  );
}

function ScanScreen() {
  return (
    <Phone tab={scan.tab}>
      <p className="px-4 pt-5 pb-3 text-base font-semibold">{scan.title}</p>
      <Viewfinder />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <p className="font-semibold text-app-done">{scan.read}</p>
        <FieldList fields={scan.fields} />
        <p className="text-app-dim">{scan.caseLog}</p>
        <p className="mt-auto flex flex-col gap-2 text-center font-semibold">
          <span className="rounded-full bg-amber px-4 py-2 text-app-ink">{scan.add}</span>
          <span className="rounded-full border border-app-ink px-4 py-2">{scan.again}</span>
        </p>
      </div>
    </Phone>
  );
}

export function MedicalSalesApp() {
  return (
    <RecreatedFigure summary={medicalSalesApp.summary}>
      <div className="@container">
        <div className="grid max-w-3xl gap-6 @2xl:grid-cols-2">
          <PlanScreen />
          <ScanScreen />
        </div>
      </div>
    </RecreatedFigure>
  );
}

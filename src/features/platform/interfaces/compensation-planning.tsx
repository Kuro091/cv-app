import { RecreatedFigure } from "@/components/ui/recreated-figure";
import { compensationPlanning } from "@/content/interface-samples";
import { cn } from "@/lib/cn";
import { AppTabs } from "./app-tabs";
import { AppWindow } from "./app-window";
import { StatusChip } from "./status-chip";

type Offer = (typeof compensationPlanning.offers)[number];

const { columns } = compensationPlanning;
const row =
  "grid gap-x-4 gap-y-1 px-4 py-2.5 @3xl:grid-cols-[minmax(0,2fr)_minmax(0,0.8fr)_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.6fr)] @3xl:items-center";

const stepTones = {
  waiting: "bg-amber",
  moving: "bg-app-ink",
  denied: "bg-app-alert",
} satisfies Record<Offer["tone"], string>;

const steps = Array.from({ length: compensationPlanning.steps }, (_, index) => index + 1);

function StatusBar({ offer }: { offer: Offer }) {
  return (
    <span className="flex flex-col gap-1">
      <span className="flex gap-0.5">
        {steps.map((step) => (
          <span
            key={step}
            className={cn(
              "h-1.5 flex-1 rounded-full",
              step <= offer.step ? stepTones[offer.tone] : "bg-app-line",
            )}
          />
        ))}
      </span>
      <span className={cn("text-xs", offer.tone === "denied" && "text-app-alert")}>
        {offer.status}
      </span>
    </span>
  );
}

function OfferRow({ offer }: { offer: Offer }) {
  return (
    <li className={row}>
      <span>
        <span className="block font-semibold">{offer.candidate}</span>
        <span className="block text-xs text-app-dim">{offer.title}</span>
      </span>
      <span className="text-app-dim @3xl:text-app-ink">{offer.level}</span>
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-semibold tabular-nums">{offer.salary}</span>
        {offer.isAboveRange ? (
          <StatusChip className="border border-app-alert text-app-alert">
            {compensationPlanning.aboveRange}
          </StatusChip>
        ) : null}
        {offer.isOnTarget ? (
          <StatusChip className="border border-app-dim text-app-dim">
            {compensationPlanning.onTarget}
          </StatusChip>
        ) : null}
      </span>
      <span className="tabular-nums">{offer.equity}</span>
      <StatusBar offer={offer} />
    </li>
  );
}

const waitingOnYou = compensationPlanning.offers.filter((offer) => offer.isActionRequired);
const others = compensationPlanning.offers.filter((offer) => !offer.isActionRequired);

export function CompensationPlanning() {
  return (
    <RecreatedFigure summary={compensationPlanning.summary}>
      <AppWindow title={compensationPlanning.windowTitle}>
        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          <p className="mr-auto text-base font-semibold">{compensationPlanning.page}</p>
          <span className="rounded-sm bg-amber px-3 py-1.5 font-semibold text-app-ink">
            {compensationPlanning.priceJob}
          </span>
        </div>
        <AppTabs tabs={compensationPlanning.tabs} active={compensationPlanning.activeTab} />
        <ul className="divide-y divide-app-line">
          <li className={`${row} hidden font-semibold text-app-dim @3xl:grid`}>
            {Object.values(columns).map((column) => (
              <span key={column}>{column}</span>
            ))}
          </li>
          <li className="bg-app-panel px-4 py-1.5">
            <StatusChip className="bg-app-ink text-app">
              {compensationPlanning.actionRequired}
            </StatusChip>
          </li>
          {waitingOnYou.map((offer) => (
            <OfferRow key={offer.candidate} offer={offer} />
          ))}
          <li aria-hidden="true" className="h-1.5 bg-app-panel" />
          {others.map((offer) => (
            <OfferRow key={offer.candidate} offer={offer} />
          ))}
        </ul>
      </AppWindow>
    </RecreatedFigure>
  );
}

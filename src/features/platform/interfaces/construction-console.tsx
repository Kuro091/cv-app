import { constructionConsole } from "@/content/interface-samples";
import { cn } from "@/lib/cn";
import { RecreatedFigure } from "./recreated-figure";

type Sheet = (typeof constructionConsole.sheets)[number];
type Task = Sheet["tasks"][number];

const taskChips = {
  done: "text-app-done",
  inProgress: "bg-amber text-app-ink",
  waiting: "text-app-dim",
} satisfies Record<Task["state"], string>;

const { drawer } = constructionConsole;

function Tabs() {
  return (
    <ul className="flex gap-4 overflow-hidden border-b border-app-line px-4">
      {constructionConsole.navigation.map((item) => (
        <li
          key={item}
          className={cn(
            "shrink-0 border-b-2 py-2.5",
            item === constructionConsole.windowTitle
              ? "border-app-ink font-semibold"
              : "border-transparent text-app-dim",
          )}
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

function WaitingRack() {
  return (
    <div className="border-b border-app-line bg-app-panel p-3 @3xl:border-r @3xl:border-b-0">
      <p className="mb-2 font-semibold">{constructionConsole.waitingTitle}</p>
      <ul className="flex flex-col gap-2">
        {constructionConsole.waiting.map((task) => (
          <li key={task.id} className="rounded-md border border-app-line bg-app p-2.5">
            <span className="flex items-center justify-between gap-2">
              <span className="font-semibold tabular-nums">{task.id}</span>
              {task.urgent ? (
                <span className="rounded-sm border border-app-alert px-1.5 text-xs font-semibold text-app-alert">
                  {constructionConsole.urgent}
                </span>
              ) : null}
              <span className="ml-auto text-xs whitespace-nowrap text-app-dim tabular-nums">
                {task.time}
              </span>
            </span>
            <span className="mt-1 block font-medium">{task.place}</span>
            <span className="block text-xs text-app-dim">{task.detail}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SheetLane({ sheet }: { sheet: Sheet }) {
  return (
    <li className="rounded-md border border-app-line bg-app">
      <div className="border-b border-app-line px-3 py-2">
        <p className="font-semibold">{sheet.name}</p>
        <p className="text-xs text-app-dim">
          {sheet.truck} · {sheet.driver}
        </p>
        <p className="text-xs text-app-dim tabular-nums">{sheet.start}</p>
      </div>
      <ol className="flex flex-col gap-1.5 p-2">
        {sheet.tasks.map((task) => (
          <li
            key={task.id}
            className={cn(
              "rounded-sm bg-app-panel px-2 py-1.5",
              task.id === drawer.task && "ring-2 ring-app-ink",
            )}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="font-semibold tabular-nums">{task.id}</span>
              <span
                className={cn("rounded-sm px-1.5 text-xs font-semibold", taskChips[task.state])}
              >
                {constructionConsole.taskStates[task.state]}
              </span>
            </span>
            <span className="block text-xs">{task.place}</span>
          </li>
        ))}
      </ol>
    </li>
  );
}

function TaskDrawer() {
  return (
    <div className="border-t border-app-line p-4 @3xl:col-span-2 @6xl:col-span-1 @6xl:border-t-0 @6xl:border-l">
      <div className="max-w-sm">
        <p className="font-semibold">
          {drawer.taskLabel} {drawer.task}
        </p>
        <p className="text-app-dim">{drawer.place}</p>
        <p className="mt-4 text-xs font-semibold tracking-wide text-app-dim uppercase">
          {drawer.field}
        </p>
        <p className="mt-1 rounded-sm border border-app-alert bg-app px-3 py-2 tabular-nums">
          {drawer.mine}
        </p>
        <p className="mt-2 text-app-alert">{drawer.changedBy}</p>
        <p className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-sm border border-app-ink px-3 py-1.5 font-semibold">
            {drawer.keepTheirs}
          </span>
          <span className="rounded-sm border border-app-ink px-3 py-1.5 font-semibold">
            {drawer.useMine}
          </span>
        </p>
      </div>
    </div>
  );
}

export function ConstructionConsole() {
  return (
    <RecreatedFigure summary={constructionConsole.summary}>
      <div className="@container overflow-hidden rounded-lg border-2 border-flap-edge">
        <p className="bg-flap px-4 py-2 font-sign text-base tracking-[0.08em] text-dim uppercase">
          {constructionConsole.windowTitle}
        </p>
        <div className="bg-app text-sm text-app-ink">
          <Tabs />
          <div className="grid @3xl:grid-cols-[15rem_minmax(0,1fr)] @6xl:grid-cols-[15rem_minmax(0,1fr)_17rem]">
            <WaitingRack />
            <div className="@container p-3">
              <p className="mb-2 font-semibold">{constructionConsole.sheetsTitle}</p>
              <ul className="grid gap-3 @lg:grid-cols-2 @xl:grid-cols-3">
                {constructionConsole.sheets.map((sheet) => (
                  <SheetLane key={sheet.name} sheet={sheet} />
                ))}
              </ul>
            </div>
            <TaskDrawer />
          </div>
        </div>
      </div>
    </RecreatedFigure>
  );
}

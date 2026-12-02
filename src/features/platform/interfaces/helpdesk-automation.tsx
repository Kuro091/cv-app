import type { ReactNode } from "react";
import { helpdeskAutomation } from "@/content/interface-samples";
import { cn } from "@/lib/cn";
import { AppWindow } from "./app-window";
import { FieldList } from "./field-list";
import { RecreatedFigure } from "@/components/ui/recreated-figure";
import { StatusChip } from "./status-chip";

type NodeState = keyof typeof helpdeskAutomation.nodeStates;
type WorkflowNode = { kind: string; name: string; state: NodeState };

const nodeFrames = {
  done: "border-app-line bg-app",
  running: "border-app-ink bg-app",
  waiting: "border-dashed border-app-dim bg-app-panel",
} satisfies Record<NodeState, string>;

const nodeChips = {
  done: "text-app-done",
  running: "bg-amber text-app-ink",
  waiting: "text-app-dim",
} satisfies Record<NodeState, string>;

const { trigger, agent, router, tracker, writeBack } = helpdeskAutomation;

function Step({ node, children }: { node: WorkflowNode; children: ReactNode }) {
  return (
    <li className="group flex min-w-0 flex-1 flex-col @4xl:flex-row">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="my-1 size-6 shrink-0 rotate-90 self-center stroke-app-dim group-first:hidden @4xl:mx-1 @4xl:my-0 @4xl:rotate-0"
      >
        <path d="M3 12h16M13 6l6 6-6 6" />
      </svg>
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col gap-1.5 rounded-md border-2 p-3",
          nodeFrames[node.state],
        )}
      >
        <span className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold tracking-wide text-app-dim uppercase">
            {node.kind}
          </span>
          <StatusChip className={nodeChips[node.state]}>
            {helpdeskAutomation.nodeStates[node.state]}
          </StatusChip>
        </span>
        <span className="font-semibold">{node.name}</span>
        {children}
      </div>
    </li>
  );
}

function EditorBar() {
  return (
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-app-line px-4 py-3">
      <p className="text-base font-semibold">{helpdeskAutomation.workflow}</p>
      <p className="font-semibold text-app-done">{helpdeskAutomation.status}</p>
      <p className="text-app-dim @md:ml-auto">{helpdeskAutomation.run}</p>
    </div>
  );
}

export function HelpdeskAutomation() {
  return (
    <RecreatedFigure summary={helpdeskAutomation.summary}>
      <AppWindow title={helpdeskAutomation.windowTitle}>
        <EditorBar />
        <ol className="flex flex-col bg-app-panel p-3 @4xl:flex-row @4xl:p-4">
          <Step node={trigger}>
            <span className="font-semibold tabular-nums">{trigger.ticket}</span>
            <span>{trigger.subject}</span>
            <span className="text-app-dim">{trigger.from}</span>
          </Step>
          <Step node={agent}>
            <span className="flex flex-wrap gap-1.5">
              {agent.tools.map((tool) => (
                <span
                  key={tool}
                  className="rounded-sm border border-dashed border-app-dim px-1.5 text-xs"
                >
                  {tool}
                </span>
              ))}
            </span>
            <FieldList fields={agent.answer} className="rounded-sm bg-app-panel px-2 py-1.5" />
          </Step>
          <Step node={router}>
            <ul className="flex flex-col gap-1">
              {router.branches.map((branch) => (
                <li
                  key={branch.team}
                  className={cn(
                    "rounded-sm px-2 py-0.5",
                    branch.taken ? "bg-app-ink font-semibold text-app" : "text-app-dim",
                  )}
                >
                  {branch.team}
                </li>
              ))}
            </ul>
          </Step>
          <Step node={tracker}>
            <span className="text-app-dim">{tracker.detail}</span>
          </Step>
          <Step node={writeBack}>
            <span className="text-app-dim">{writeBack.detail}</span>
          </Step>
        </ol>
      </AppWindow>
    </RecreatedFigure>
  );
}

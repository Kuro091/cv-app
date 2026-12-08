import { cn } from "@/lib/cn";

export function AppTabs({ tabs, active }: { tabs: readonly string[]; active: string }) {
  return (
    <ul className="flex gap-4 overflow-hidden border-b border-app-line px-4">
      {tabs.map((tab) => (
        <li
          key={tab}
          className={cn(
            "shrink-0 border-b-2 py-2.5",
            tab === active ? "border-app-ink font-semibold" : "border-transparent text-app-dim",
          )}
        >
          {tab}
        </li>
      ))}
    </ul>
  );
}

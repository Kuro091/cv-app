import type { ReactNode } from "react";

export function AppWindow({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="@container overflow-hidden rounded-lg border-2 border-flap-edge">
      <p className="bg-flap px-4 py-2 font-sign text-base tracking-[0.08em] text-dim uppercase">
        {title}
      </p>
      <div className="bg-app text-sm text-app-ink">{children}</div>
    </div>
  );
}

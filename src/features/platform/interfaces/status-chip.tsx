import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function StatusChip({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={cn("rounded-sm px-1.5 text-xs font-semibold", className)}>{children}</span>
  );
}

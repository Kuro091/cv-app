import { IconArrowUpRight } from "@tabler/icons-react";
import { cn } from "@/lib/cn";

// Inside a group link: brightens and edges toward where the link leads.
export function OutboundArrow({ className }: { className?: string }) {
  return (
    <IconArrowUpRight
      aria-hidden="true"
      stroke={1.75}
      className={cn(
        "ml-auto size-5 shrink-0 text-dim transition-[color,transform] duration-(--motion-quick) ease-out group-hover:text-ink group-focus-visible:text-ink motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5",
        className,
      )}
    />
  );
}

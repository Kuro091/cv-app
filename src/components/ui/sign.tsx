import type { ReactNode } from "react";
import { cva } from "class-variance-authority";
import type { Line } from "@/content/schema";
import { site } from "@/content/site";

const plate = cva(
  "inline-flex items-center gap-1 rounded-md border-2 border-flap-edge bg-flap p-1 font-sign text-lg tracking-[0.1em] uppercase",
  {
    variants: {
      tone: {
        now: "text-ink",
        live: "text-ink",
        archived: "text-dim",
      },
    },
  },
);

// The platform number wears its line's color; an archived line keeps only its outline.
const numberPlate = cva(
  "inline-flex min-w-8 items-center justify-center rounded-sm px-2 tabular-nums",
  {
    variants: {
      tone: {
        now: "bg-(--line) text-board",
        live: "bg-(--line) text-board",
        archived: "text-dim ring-2 ring-(--line) ring-inset",
      },
    },
  },
);

const lamp = cva("mr-2 size-2 shrink-0 rounded-full", {
  variants: {
    tone: {
      now: "bg-amber",
      live: "bg-ink",
      archived: "border border-dim",
    },
  },
});

type Props = {
  platform?: { number: string; line: Line };
  tone: "now" | "live" | "archived";
  children: ReactNode;
};

export function Sign({ platform, tone, children }: Props) {
  return (
    <span className={plate({ tone })}>
      {platform ? (
        <span data-line={platform.line} className={numberPlate({ tone })}>
          <span className="sr-only">{site.labels.platform} </span>
          {platform.number}
        </span>
      ) : null}
      <span className="px-2">{children}</span>
      <span aria-hidden="true" className={lamp({ tone })} />
    </span>
  );
}

import type { ReactNode } from "react";
import { cva } from "class-variance-authority";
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

const numberPlate = cva(
  "inline-flex min-w-8 items-center justify-center rounded-sm px-2 tabular-nums",
  {
    variants: {
      tone: {
        now: "bg-amber text-board",
        live: "bg-ink text-board",
        archived: "bg-flap-edge text-dim",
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
  number?: string;
  tone: "now" | "live" | "archived";
  children: ReactNode;
};

export function Sign({ number, tone, children }: Props) {
  return (
    <span className={plate({ tone })}>
      {number ? (
        <span className={numberPlate({ tone })}>
          <span className="sr-only">{site.labels.platform} </span>
          {number}
        </span>
      ) : null}
      <span className="px-2">{children}</span>
      <span aria-hidden="true" className={lamp({ tone })} />
    </span>
  );
}

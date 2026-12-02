import type { ReactNode } from "react";
import { cva } from "class-variance-authority";

const stationButton = cva(
  "group inline-flex items-center justify-center gap-3 rounded-md border-2 px-6 py-3.5 font-sign text-xl tracking-[0.08em] uppercase transition-[color,background-color,border-color,transform] duration-(--motion-quick) ease-out motion-safe:active:translate-y-0.5 motion-safe:active:scale-[0.98] md:px-7 md:py-4 md:text-2xl",
  {
    variants: {
      variant: {
        primary: "border-amber bg-amber text-board hover:border-ink hover:bg-ink",
        outline: "border-ink bg-board text-ink hover:bg-flap",
      },
    },
  },
);

type Props = {
  variant: "primary" | "outline";
  href?: string;
  download?: boolean;
  onClick?: () => void;
  children: ReactNode;
};

export function StationButton({ variant, href, download, onClick, children }: Props) {
  const className = stationButton({ variant });

  if (href) {
    return (
      <a href={href} download={download} onClick={onClick} className={className}>
        {children}
      </a>
    );
  }

  return (
    <button type="button" onClick={onClick} className={className}>
      {children}
    </button>
  );
}

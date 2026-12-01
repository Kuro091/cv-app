import type { ReactNode } from "react";
import { site } from "@/content/site";

// Screen readers get the summary instead of every sample cell.
export function RecreatedFigure({ summary, children }: { summary: string; children: ReactNode }) {
  return (
    <figure className="flex flex-col gap-4">
      <div
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an illustration built from HTML has no image file for an img tag
        role="img"
        aria-label={summary}
      >
        {children}
      </div>
      <figcaption className="text-sm text-dim">{site.labels.recreatedNote}</figcaption>
    </figure>
  );
}

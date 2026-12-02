import { site } from "./site";

const span = (from: string, to: string) => (from === to ? from : `${from} – ${to}`);

// A role or study runs from one month to another, or on to the present.
export const periodOf = ({ start, end }: { start: string; end: string | null }): string =>
  span(start.slice(0, 4), end === null ? site.labels.present : end.slice(0, 4));

export const schoolYears = ({ start, end }: { start: number; end: number }): string =>
  span(String(start), String(end));

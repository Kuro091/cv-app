export function yearSpan(start: string, end: string | null, ongoingLabel: string): string {
  const startYear = start.slice(0, 4);
  const endYear = end === null ? ongoingLabel : end.slice(0, 4);
  return startYear === endYear ? startYear : `${startYear} – ${endYear}`;
}

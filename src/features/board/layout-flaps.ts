function splitToFit(word: string, columns: number): string[] {
  return Array.from({ length: Math.ceil(word.length / columns) }, (_, index) =>
    word.slice(index * columns, (index + 1) * columns),
  );
}

export function layoutFlaps(text: string, columns: number): string[] {
  const words = text
    .toUpperCase()
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((word) => splitToFit(word, columns));

  return words.reduce<string[]>((rows, word) => {
    const lastRow = rows.at(-1);
    const fitsOnLastRow = lastRow !== undefined && lastRow.length + 1 + word.length <= columns;

    return fitsOnLastRow ? [...rows.slice(0, -1), `${lastRow} ${word}`] : [...rows, word];
  }, []);
}

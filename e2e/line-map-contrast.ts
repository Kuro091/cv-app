import type { Locator } from "@playwright/test";

type Rgb = number[];
type TextRun = { text: string; color: string; background: string | null };
type Train = { stroke: string; opacity: number };

const channels = (color: string): Rgb => (color.match(/[\d.]+/g) ?? []).map(Number).slice(0, 3);

function luminance([r, g, b]: Rgb): number {
  const [red, green, blue] = [r, g, b].map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(a: Rgb, b: Rgb): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

// Each train's stroke with the opacity of every group above it.
function trainsOf(map: Locator): Promise<{ board: string; trains: Train[] }> {
  return map.evaluate((svg) => ({
    board: getComputedStyle(document.body).backgroundColor,
    trains: [...svg.querySelectorAll("[data-train]")].map((train) => {
      let opacity = 1;
      for (let node: Element | null = train; node && node !== svg.parentElement;) {
        opacity *= Number(getComputedStyle(node).opacity);
        node = node.parentElement;
      }
      return { stroke: getComputedStyle(train).stroke, opacity };
    }),
  }));
}

// Every visible text run with its color and the nearest opaque background behind it, if any.
function textRunsIn(region: Locator): Promise<TextRun[]> {
  return region.evaluate((root) => {
    const seeThrough = /rgba\(.*,\s*0(\.\d+)?\)$|\/\s*0?\.\d+\)$/;
    const backgroundOf = (element: Element) => {
      for (let node: Element | null = element; node && root.contains(node);) {
        const { backgroundColor } = getComputedStyle(node);
        if (!seeThrough.test(backgroundColor)) return backgroundColor;
        node = node.parentElement;
      }
      return null;
    };
    const runs: TextRun[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const element = node.parentElement;
      const text = node.textContent?.trim();
      if (!element || !text || element.closest("svg")) continue;
      const { width, height } = element.getBoundingClientRect();
      if (width <= 1 || height <= 1) continue;
      runs.push({
        text,
        color: getComputedStyle(element).color,
        background: backgroundOf(element),
      });
    }
    return runs;
  });
}

// The lowest contrast of any text run against what lies behind it: its opaque background,
// or with none, the brightest train of the line map on the board.
export async function lowestTextContrastOverLineMap(region: Locator, map: Locator) {
  const [{ board, trains }, runs] = await Promise.all([trainsOf(map), textRunsIn(region)]);
  const boardRgb = channels(board);
  const trainBackdrops = trains.map(({ stroke, opacity }) =>
    channels(stroke).map((value, index) => value * opacity + boardRgb[index] * (1 - opacity)),
  );

  let lowest = { contrast: Infinity, text: "" };
  for (const run of runs) {
    const backdrops = run.background ? [channels(run.background)] : trainBackdrops;
    for (const backdrop of backdrops) {
      const ratio = contrast(channels(run.color), backdrop);
      if (ratio < lowest.contrast) lowest = { contrast: ratio, text: run.text };
    }
  }
  return lowest;
}

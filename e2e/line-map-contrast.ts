import type { Locator } from "@playwright/test";

// The text's contrast where it sits over the brightest train of the line map behind it.
export async function contrastOverLineMap(text: Locator, map: Locator): Promise<number> {
  const textColor = await text.evaluate((element) => getComputedStyle(element).color);

  return map.evaluate((svg, foreground) => {
    const channels = (color: string) => {
      const probe = document.createElement("i");
      probe.style.color = color;
      document.body.append(probe);
      const values = (getComputedStyle(probe).color.match(/[\d.]+/g) ?? []).map(Number);
      probe.remove();
      return values.slice(0, 3);
    };
    const luminance = (rgb: number[]) => {
      const [r, g, b] = rgb.map((value) => {
        const channel = value / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: number[], b: number[]) => {
      const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (light + 0.05) / (dark + 0.05);
    };

    const board = channels(getComputedStyle(document.body).backgroundColor);
    const text = channels(foreground);
    const trains = [...svg.querySelectorAll("[data-train]")];

    return Math.min(
      ...trains.map((train) => {
        let opacity = 1;
        for (
          let node: Element | null = train;
          node && node !== svg.parentElement;
          node = node.parentElement
        ) {
          opacity *= Number(getComputedStyle(node).opacity);
        }
        const line = channels(getComputedStyle(train).stroke);
        const behindText = line.map(
          (value, index) => value * opacity + board[index] * (1 - opacity),
        );
        return contrast(text, behindText);
      }),
    );
  }, textColor);
}

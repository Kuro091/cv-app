import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("home is prerendered", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Luu Cong Minh");

  const prerendered = await readFile(new URL("../dist/client/index.html", import.meta.url), "utf8");
  expect(prerendered).toMatch(/<h1[^>]*>[\s\S]*Luu Cong Minh/);
  expect(prerendered).toContain('<link rel="canonical" href="https://minhlc.me/"');
  expect(prerendered).toContain('property="og:title"');
  expect(prerendered).toContain('content="https://minhlc.me/og.png"');
});

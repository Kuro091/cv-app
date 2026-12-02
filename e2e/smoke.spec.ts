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

test("each prerendered page already marks its place in the station bar, home by its location", async () => {
  const marks = [
    { file: "index.html", mark: /aria-label="Station"[^>]*><p[^>]*>Hanoi, Viet Nam</ },
    { file: "resume/index.html", mark: /<a[^>]*aria-current="page"[^>]*>Résumé</ },
    {
      file: "work/driver-tablet-app/index.html",
      mark: /<a[^>]*aria-current="true"[^>]*>Departures</,
    },
  ];

  for (const { file, mark } of marks) {
    const prerendered = await readFile(new URL(`../dist/client/${file}`, import.meta.url), "utf8");
    expect(prerendered, file).toMatch(mark);
  }
});

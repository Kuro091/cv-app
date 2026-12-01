import { chromium } from "@playwright/test";

const [baseUrl, outFile] = process.argv.slice(2);
if (!baseUrl || !outFile) {
  throw new Error("Usage: node scripts/capture-og.ts <baseUrl> <outFile>");
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    reducedMotion: "reduce",
  });
  await page.goto(baseUrl);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: outFile, type: "png" });
} finally {
  await browser.close();
}

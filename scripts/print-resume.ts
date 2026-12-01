import { chromium } from "@playwright/test";

const [baseUrl, outFile] = process.argv.slice(2);
if (!baseUrl || !outFile) {
  throw new Error("Usage: node scripts/print-resume.ts <baseUrl> <outFile>");
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(new URL("/resume", baseUrl).href);
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({
    path: outFile,
    format: "A4",
    printBackground: true,
    tagged: true,
    outline: true,
  });
} finally {
  await browser.close();
}

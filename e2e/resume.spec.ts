import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";
import { expect, test } from "@playwright/test";
import { certifications, education } from "@/content/credentials";
import { roles } from "@/content/experience";
import { profile } from "@/content/profile";
import { site } from "@/content/site";
import { yearSpan } from "@/lib/year-span";

test("the résumé lists every role, certification, school and language", async ({ page }) => {
  await page.goto("/resume");

  await expect(page.getByRole("heading", { level: 1, name: profile.name })).toBeVisible();
  for (const role of roles) {
    const row = page.getByRole("listitem").filter({ hasText: role.employer });
    await expect(row).toContainText(role.title);
    await expect(row).toContainText(yearSpan(role.start, role.end, site.labels.present));
  }
  for (const certification of certifications) {
    await expect(page.getByText(certification.name)).toBeVisible();
  }
  for (const school of education) {
    await expect(page.getByText(school.degree)).toBeVisible();
    await expect(page.getByText(school.school)).toBeVisible();
  }
  for (const language of profile.languages) {
    await expect(page.getByText(language)).toBeVisible();
  }
});

test("printing hides the page navigation", async ({ page }) => {
  await page.goto("/resume");
  const download = page.getByRole("link", { name: site.labels.downloadResume });
  await expect(download).toBeVisible();

  await page.emulateMedia({ media: "print" });

  await expect(download).toBeHidden();
});

test("the print script writes an A4 résumé of at most two pages", async ({ baseURL }, testInfo) => {
  const outFile = testInfo.outputPath("resume.pdf");

  await promisify(execFile)(process.execPath, [
    "scripts/print-resume.ts",
    String(baseURL),
    outFile,
  ]);

  const pdf = await readFile(outFile, "latin1");
  expect(pdf.length).toBeGreaterThan(10_000);
  const pageCount = pdf.match(/\/Type\s*\/Page\b/g)?.length;
  expect(pageCount).toBeGreaterThanOrEqual(1);
  expect(pageCount).toBeLessThanOrEqual(2);
});

test.describe("at 390 by 844", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("download résumé sits after the contact links", async ({ page }) => {
    await page.goto("/resume");
    const header = page.getByRole("main").locator("header");
    const lastContact = header.getByRole("listitem").last();
    const download = header.getByRole("link", { name: site.labels.downloadResume });

    const contact = await lastContact.boundingBox();
    const link = await download.boundingBox();
    if (!contact || !link)
      throw new Error("Expected the contact row and the download link on screen");
    expect(link.y).toBeGreaterThanOrEqual(contact.y + contact.height);
  });
});

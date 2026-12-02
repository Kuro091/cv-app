import { expect, test } from "@playwright/test";
import { caseStudies } from "../src/content/case-studies";
import { features } from "../src/content/features";
import { site } from "../src/content/site";

test.skip(features.informationDesk, "The built site has the information desk switched on");

for (const path of ["/", `/work/${caseStudies[0].slug}`]) {
  test(`${path} shows no way to the information desk`, async ({ page }) => {
    await page.goto(path);
    await page.getByRole("button", { name: site.labels.corgiName }).click();

    await expect(page.getByRole("button", { name: site.labels.corgiTrick })).toBeVisible();
    await expect(page.getByText(site.labels.informationDesk)).toHaveCount(0);
    await expect(page.locator("dialog")).toHaveCount(0);
  });
}

test("the chat route answers 404", async ({ request }) => {
  const response = await request.post("/api/chat", {
    data: { messages: [{ role: "user", content: "What does Minh build?" }] },
  });

  expect(response.status()).toBe(404);
});

import { test, expect } from "@playwright/test";
for (const width of [375, 768, 1024, 1440])
  test("public pages at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const slug of [
      "",
      "trailers",
      "trailers/two",
      "trailers/three",
      "trailers/four",

      "service-areas",
      "availability",
      "faq",
      "contact",
      "quote",
      "about",
      "terms",
      "privacy",
      "blog",
      "blog/wedding",
      "blog/venue",
      "blog/sizes",
    ]) {
      expect((await page.goto("/" + slug))?.status()).toBe(200);
      await expect(page.locator("h1")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        slug,
      ).toBeLessThanOrEqual(width);
      if (!slug) {
        await page.screenshot({ path: "test-results/home" + width + ".jpg" });
        if (width < 930) {
          await page.getByLabel("Menu").click();
          await expect(
            page.getByText("Our trailers", { exact: true }),
          ).toBeVisible();
        }
      }
    }
  });
test("date and ZIP through mock request", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Check availability").click();
  await expect(page.getByText("Enter a five-digit ZIP")).toBeVisible();
  await page.getByLabel("Event date").fill("2099-05-01");
  await page.getByLabel("Delivery ZIP code").fill("92501");
  await page.getByText("Check availability").click();
  await expect(page).toHaveURL(/availability\?date=/);
  await page.locator(".card").first().click();
  await expect(page).toHaveURL(
    (u) =>
      u.pathname === "/trailers/two" &&
      u.searchParams.get("date") === "2099-05-01" &&
      u.searchParams.get("zip") === "92501",
  );
  await page.locator("main .btn").click();
  await expect(page.locator("textarea")).toHaveValue(
    /2-Stall.*2099-05-01.*92501/s,
  );
  await page.getByLabel("Name").fill("Test");
  await page.getByLabel("Email").fill("sample@example.com");
  await page.getByText("Simulate submission").click();
  await expect(page.getByText(/Preview complete/)).toBeVisible();
});

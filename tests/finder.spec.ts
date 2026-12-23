import { test, expect } from "@playwright/test";
test("guided event to price, promo and quote", async ({ page }) => {
  await page.goto("/finder?date=2099-06-03");
  await page.getByLabel("Delivery ZIP").fill("92505");
  await page.getByLabel("Event starts").fill("18:00");
  await page.getByLabel("Rough duration").selectOption("All night");
  await page.getByLabel("Expected guests").fill("350");
  await page.getByText("Find my trailer").click();
  await expect(page.locator("#match")).toContainText("Suggested rental");
  await page.getByText("Review availability").click();
  await expect(page.locator(".arrival")).toContainText("3:00 PM");
  await expect(page.locator("input[type=time]")).toHaveCount(1);
  await expect(page.locator(".estimate")).toContainText(
    "Non-refundable deposit",
  );
  await page.getByLabel("Promo code").fill("sunset10");

  await expect(page.locator(".estimate")).toContainText("SUNSET10");
  await page.getByRole("button", { name: "Submit for a quote" }).click();
  await expect(page.locator("textarea")).toHaveValue(
    /350 guests.*All night.*SUNSET10/s,
  );
});
test("access needs and unknown zones require review", async ({ page }) => {
  await page.goto("/finder?find=1&access=Yes&date=2099-05-01&zip=92505");
  await expect(page.locator("#match")).toContainText("verify accessibility");
  await page.goto("/availability?date=2099-05-01&zip=11111&two=1&review=1");
  await expect(page.getByText(/don’t have a delivery estimate/)).toBeVisible();
});
for (const width of [375, 768, 1024, 1440])
  test("finder " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 950 });
    await page.goto("/finder?find=1&date=2099-06-03&guests=220&zip=92301");
    await expect(page.locator(".estimate")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: "test-results/find" + width + ".jpg",
      fullPage: true,
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
test("selected date retains status color and theme animates", async ({
  page,
}) => {
  await page.emulateMedia({
    colorScheme: "dark",
    reducedMotion: "no-preference",
  });
  await page.goto("/availability?date=2099-05-01");
  const cell = page.locator(".dates [aria-current]");
  const status = await cell.getAttribute("class");
  await expect(cell).toHaveCSS(
    "background-color",
    await page
      .locator(".legend ." + status)
      .evaluate((e) => getComputedStyle(e).backgroundColor),
  );
  await expect(page.locator("body")).toHaveCSS("transition-duration", /0.2s/);
});

import { test, expect } from "@playwright/test";
import { add } from "../lib/rentals/time";
import { today } from "../lib/forms";
test("multi-day calendar, quantities, window and quote", async ({ page }) => {
  await page.goto("/availability?date=2099-06-03&zip=92501");
  await page.getByLabel("End date").fill("2099-06-05");
  await page.getByLabel("Guests").fill("245");
  await page.getByText("Apply filters").click();
  await expect(page.locator("#results")).toContainText("Jun 5, 2099");
  await page.getByLabel("Quantity · 2-Stall").fill("1");
  await page.getByLabel("Quantity · 3-Stall").fill("1");

  await expect(page.locator("#results")).toContainText("2 selected");
  await page.getByRole("button", { name: "Submit for a quote" }).click();
  await expect(page.locator("textarea")).toHaveValue(
    /2-Stall.*3-Stall.*2099-06-05.*92501.*245 guests.*Pickup/s,
  );
});
test("private data stays out of calendar and navigation preserves duration", async ({
  page,
}) => {
  await page.goto(
    "/availability?date=2099-06-03&end=2099-06-05&zip=92501&category=two",
  );
  await expect(page.locator("article")).toHaveCount(1);
  expect(await page.content()).not.toMatch(
    /SLR-101|Private closure|sample-reservation|employees/,
  );
  await page.getByLabel("Next month").click();
  await expect(page.getByText("July 2099")).toBeVisible();
  await page.getByLabel(/2099-07-02 /).click();
  await expect(page.locator("#results")).toContainText("Jul 4, 2099");
  await expect(page.getByLabel("Delivery ZIP")).toHaveValue("92501");
});
test("unavailable, invalid and over-capacity requests", async ({ page }) => {
  await page.goto("/availability?date=" + today());
  await expect(page.getByText(/No matching availability/)).toBeVisible();
  await page.goto(
    "/availability?date=" + add(today(), 40) + "&two=2&three=2&review=1",
  );
  await expect(page.getByText(/No matching availability/)).toBeVisible();
  await page.goto("/availability?date=2099-03-20&end=2099-03-12");
  await expect(
    page.getByRole("alert").filter({ hasText: "Check your dates" }),
  ).toBeVisible();
});
for (const width of [375, 768, 1024, 1440])
  test("calendar at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/availability");
    await expect(page.locator(".dates a").first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: "test-results/calendar" + width + ".jpg" });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });

test("evening party shows expected arrival without logistics selectors", async ({
  page,
}) => {
  await page.goto(
    "/availability?date=2099-06-03&startTime=18:00&endTime=23:00",
  );
  await expect(page.locator(".arrival")).toContainText("Around 3:00 PM PT");
  await expect(page.locator(".arrival")).toContainText("after your event");
  await expect(
    page.locator("select[name=window],select[name=early],select[name=late]"),
  ).toHaveCount(0);
});

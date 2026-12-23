import { test, expect } from "@playwright/test";
test("trailer controls update a live estimate", async ({ page }) => {
  await page.goto("/availability?date=2099-08-14&zip=92505");
  await page.getByRole("button", { name: "Add 2-Stall" }).click();
  await expect(page.getByLabel("Quantity · 2-Stall")).toHaveValue("1");
  await expect(page.locator(".estimate")).toContainText("Estimated total");
  await page.getByRole("button", { name: "Remove 2-Stall" }).click();
  await expect(
    page.getByText("Select a trailer above to see your total."),
  ).toBeVisible();
});
test("customer inquiry to owner follow-up, sample dashboard and role separation", async ({
  page,
}) => {
  await page.goto("/quote");
  await page.getByLabel("Name", { exact: true }).fill("Ivy Demo");
  await page.getByLabel("Email", { exact: true }).fill("ivy@example.com");
  await page.locator("textarea").fill("Film shoot for 80 guests");
  await page.getByText("Simulate submission").click();
  await expect(page.getByText(/Inquiry saved/)).toBeVisible();
  await page.goto("/admin");
  await page.getByText("Open as owner").click();
  await page.getByText("Load sample rentals").click();
  await expect(page.locator(".opsBody")).toContainText("Elena Torres");
  await page.getByText("Quick view").first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.goto("/admin?tab=contacts");
  const row = page.locator(".contactRow").filter({ hasText: "Ivy Demo" });
  await row.getByText("View profile").click();
  await expect(page.getByRole("dialog")).toContainText("Film shoot");
  await page
    .getByRole("dialog")
    .getByLabel("Private notes")
    .fill("Call about parking");
  await page
    .getByRole("dialog")
    .getByLabel("Follow-up date")
    .fill("2025-04-01");
  await page.getByRole("dialog").getByText("Save follow-up").click();
  await page.goto("/admin?tab=contacts&group=Follow-ups+due");
  await row.getByText("View profile").click();
  await expect(
    page.getByRole("dialog").getByLabel("Private notes"),
  ).toHaveValue("Call about parking");
  await page.keyboard.press("Escape");
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const tab of [
      "overview",
      "contacts",
      "invoices",
      "orders",
      "mail",
      "online",
    ]) {
      await page.goto("/admin?tab=" + tab);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        tab + " " + width,
      ).toBeLessThanOrEqual(width);
    }
  }
  await page.getByText("Sign out").click();
  await page.getByText("Open as editor").click();
  await page.goto("/admin?tab=contacts");
  await expect(page.locator("body")).not.toContainText("Ivy Demo");
});

test("size advice stays visible while switching to one larger trailer", async ({
  page,
}) => {
  await page.goto(
    "/availability?date=2099-08-14&zip=92505&two=1&guests=100&guided=1",
  );
  await expect(page.locator(".sizeAdvice")).toContainText(
    "recommend the 2-Stall",
  );
  await page.getByRole("button", { name: "Choose 3-Stall" }).click();
  await expect(page.getByLabel("Quantity · 2-Stall")).toHaveValue("0");
  await expect(page.getByLabel("Quantity · 3-Stall")).toHaveValue("1");
  await expect(page.locator(".estimate")).toContainText("3-Stall");
  await expect(page.locator(".suggestedSize")).toHaveCount(1);
});

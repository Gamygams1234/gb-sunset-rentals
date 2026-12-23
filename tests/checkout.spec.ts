import { test, expect, type Page } from "@playwright/test";
async function details(page: Page) {
  await page.getByLabel("Full name").fill("Mock reception");
  await page.getByLabel("Email", { exact: true }).fill("test@example.com");
  await page.getByLabel("Phone").fill("951-555-0100");
  await page.getByLabel("Street address").fill("123 Sample Street");
  await page.getByLabel("City", { exact: true }).fill("Riverside");
}
test("multi-day checkout reserves units, retries and confirms in admin", async ({
  page,
  browser,
}) => {
  const link = "/availability?date=2096-06-04&end=2096-06-05&zip=92505";
  await page.goto(link);
  await expect(page.locator("article")).toHaveCount(3);
  await page.getByLabel("Quantity · 2-Stall").fill("2");
  await page.getByLabel("Quantity · 3-Stall").fill("1");
  await page.getByText(/Continue to checkout/).click();
  await details(page);
  await page.getByText("Hold and review").click();
  await expect(
    page.getByText("Simulated payment", { exact: true }),
  ).toBeVisible();
  const other = await browser.newPage();
  await other.goto(page.url());
  await expect(other.getByText(/private to the browser/)).toBeVisible();
  await other.goto("http://127.0.0.1:3422" + link + "&category=two");
  await expect(other.getByText(/No matching availability/)).toBeVisible();
  await page.locator("input[name=accept]").check();
  await page.getByText("Test a declined payment").click();
  await expect(page.getByText(/Simulated payment failed/)).toBeVisible();
  await page.locator("input[name=accept]").check();
  await page.getByRole("button", { name: /Simulate payment of/ }).click();
  await expect(
    page.getByRole("heading", { name: "Reservation confirmed" }),
  ).toBeVisible();
  const id = new URL(page.url()).searchParams.get("id")!;
  await other.goto(page.url());
  await expect(other.getByText("Confirmation unavailable")).toBeVisible();
  await other.close();
  await page.goto("/admin");
  await page.getByText("Open as owner").click();
  await expect(
    page.locator(".opline").filter({ hasText: "Mock reception" }),
  ).toContainText("Confirmed");
  await page.goto("/admin?tab=online");
  await expect(page.getByText(new RegExp(id + " · Confirmed"))).toBeVisible();
  await expect(page.getByText(/Deposit paid/)).toBeVisible();
  await page.goto(link + "&category=two");
  await expect(page.getByText(/No matching availability/)).toBeVisible();
});
test("owner approval gate and release", async ({ page }) => {
  await page.goto("/admin");
  await page.getByText("Open as owner").click();
  await page.goto("/admin?tab=online");
  await page.getByLabel("Booking mode").selectOption("request");
  await page.getByText("Save checkout settings").click();
  await expect(page.getByText("Saved · checkoutSettings")).toBeVisible();
  await page.goto("/checkout?date=2096-08-15&zip=92505&four=1");
  await details(page);
  await page.getByText("Request approval").click();
  await expect(page.getByText("Awaiting owner approval")).toBeVisible();
  const link = page.url();
  await page.goto("/admin?tab=online");
  await page.getByText("Approve for payment").click();
  await expect(page.getByText("Saved · reservation")).toBeVisible();
  await page.goto(link);
  await page.getByText("Release hold and edit selection").click();
  await expect(page.locator(".arrival")).toBeVisible();
  await page.goto("/admin?tab=online");
  await page.getByLabel("Booking mode").selectOption("instant");
  await page.getByText("Save checkout settings").click();
  await expect(page.getByText("Saved · checkoutSettings")).toBeVisible();
});
test("referral boundary and checkout layouts", async ({ page }) => {
  await page.goto("/checkout?date=2096-08-15&zip=92001&four=1");
  await expect(page.getByText(/Speak with a representative/)).toBeVisible();
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/checkout?date=2096-08-15&zip=92505&two=1");
    await expect(page.getByLabel("Full name")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.screenshot({
      path: "test-results/checkout" + width + ".jpg",
      fullPage: true,
    });
  }
});

test("correct ZIP in place and reprice the hold", async ({ page }) => {
  await page.goto("/checkout?date=2096-09-16&zip=92505&two=1");
  await details(page);
  await page.getByLabel("City", { exact: true }).fill("Corona");
  await expect(page.getByText("Hold and review")).toBeDisabled();
  await page.getByLabel("California ZIP").fill("92879");
  await expect(page.locator(".estimate")).toContainText("92879");
  await expect(page.locator(".estimate")).toContainText("$128.00");
  await page.getByText("Hold and review").click();
  await expect(page.locator(".paybox").first()).toContainText("92879");
  await expect(page.locator(".paybox").first()).toContainText("$128.00");
});

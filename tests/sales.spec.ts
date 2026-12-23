import { test, expect } from "@playwright/test";
import { localDate, add } from "../lib/rentals/time";
test("owner quote through private deposit, printable invoice and offline balance", async ({
  page,
  browser,
}) => {
  await page.goto("/admin");
  await page.getByText("Open as owner").click();
  await page.getByText("Custom orders", { exact: true }).first().click();
  await page.getByText("New custom order").click();
  await page.getByText("Fill with sample details").click();
  await page.locator("[name=date]").fill(add(localDate(Date.now()), 123));
  await page.locator("[name=privateNote]").fill("owner secret");
  await page.locator("[name=package]").fill("1000");
  await page.getByText("Save draft and preview").click();
  await page.getByText("Create quote link").click();
  const link = await page.getByText("View as customer").getAttribute("href");
  await page.getByText("Simulate email").click();
  await page.getByText("Email activity", { exact: true }).first().click();
  await expect(page.frameLocator("iframe").locator("body")).toContainText(
    "Jamie",
  );
  const c = await browser.newPage({ viewport: { width: 375, height: 840 } });
  await c.goto(link!);
  await expect(c.locator("body")).not.toContainText("owner secret");
  expect(
    await c.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await expect(c.locator(".paper")).toContainText("After deposit");
  await expect(c.locator(".paper")).toContainText("3:00 PM");
  await c.screenshot({ path: "test-results/offer.jpg", fullPage: true });
  await c.locator("[name=accept]").check();
  await c
    .locator("[name=expected]")
    .evaluate((el) => el.setAttribute("value", "1"));
  await c.getByText("Simulate payment · $300.00").click();
  await expect(c.locator(".ops").getByRole("alert")).toContainText("not recorded");
  await c.locator("[name=accept]").check();
  await c.getByText("Simulate payment · $300.00").click();
  await expect(c.locator(".paper")).toContainText("INV-CO");
  await c.emulateMedia({ media: "print" });
  await expect(c.locator(".paper")).toBeVisible();
  await c.close();
  await page.goto("/admin?tab=invoices&q=Jamie");
  await page
    .getByText(/INV-CO/)
    .first()
    .click();
  await page.getByText("Add offline payment").click();
  await page.locator("[name=amount]").fill("700");
  await page.locator("[name=accept]").check();
  page.on("dialog", (d) => d.accept());
  await page.getByText("Record payment").click();
  await expect(page.locator(".paper")).toContainText("Paid in full");
  await page.screenshot({ path: "test-results/invoice.jpg", fullPage: true });
  await page.getByText("Revoke link").click();
  await expect(page.getByText("Create payment link")).toBeVisible();
  await page.goto(link!);
  await expect(page.locator("h1")).toHaveText("Link unavailable");
});

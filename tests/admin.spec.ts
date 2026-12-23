import { test, expect, type Page } from "@playwright/test";
async function open(page: Page, role = "owner") {
  await page.goto("/admin");
  await page.getByText("Open as " + role).click();
  await expect(page.locator(".opsLayout")).toBeVisible();
}
test("calendar views and mobile admin", async ({ page }) => {
  await open(page);
  await page.getByText("Calendar", { exact: true }).click();
  for (const view of ["Week", "Day", "List", "Month"]) {
    await page.locator(".fc-toolbar").getByText(view, { exact: true }).click();
    await expect(page.locator(".fc-view")).toBeVisible();
  }
  for (const w of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width: w, height: 900 });
    for (const tab of [
      "overview",
      "calendar",
      "capacity",
      "blocks",
      "inventory",
      "rates",
      "reviews",
      "editor",
      "jobs",
    ]) {
      await page.goto("/admin?tab=" + tab);
      await expect(page.locator("h1")).toBeVisible();
      if (tab === "calendar")
        await expect(page.locator(".fc-toolbar")).toBeVisible();
      if (w === 1440 && ["overview", "calendar", "editor"].includes(tab))
        await page.screenshot({ path: "test-results/" + tab + ".jpg" });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        tab + " " + w,
      ).toBeLessThanOrEqual(w);
    }
  }
});
test("block and release updates the public site", async ({ page }) => {
  await open(page);
  await page.goto("/admin?tab=blocks&date=2097-05-06");
  await page.getByLabel("Private reason").fill("Private test block");
  await page.getByText("Save restriction").click();
  await expect(page.getByText("Saved · block")).toBeVisible();
  await page.goto("/availability?date=2097-05-06");
  await expect(page.getByText(/No matching availability/)).toBeVisible();
  expect(await page.content()).not.toContain("Private test block");
  await page.goto("/admin?tab=blocks");
  await page
    .locator(".opline")
    .filter({ hasText: "Private test block" })
    .getByText("Edit")
    .click();
  page.once("dialog", (d) => d.accept());
  await page.getByText("Remove restriction").click();
  await expect(page.getByText("Saved · block")).toBeVisible();
  await page.goto("/availability?date=2097-05-06");
  await expect(page.locator(".arrival")).toBeVisible();
});
test("physical assignment and reduced workload warning", async ({ page }) => {
  await open(page);
  await page.goto("/admin?tab=jobs&date=2097-08-15");
  await page.getByLabel("Event name").fill("Admin wedding");
  await page.getByLabel(/SLR-101/).check();
  await page.getByText("Save reservation").click();
  await expect(page.getByText(/Admin wedding/)).toBeVisible();
  await page.goto("/availability?date=2097-08-15&category=two");
  await expect(page.locator("article")).toContainText("1 available");
  await page.goto("/admin?tab=capacity&mode=date&date=2097-08-15");
  await page.getByLabel("Jobs per day").fill("0");
  await page.getByText("Save capacity").click();
  await expect(page.getByText(/Existing commitments/)).toBeVisible();
  await page.goto("/availability?date=2097-08-15");
  await expect(page.getByText(/No matching/)).toBeVisible();
  await page.goto("/admin?tab=jobs");
  await expect(page.getByText(/Admin wedding/)).toBeVisible();
});
test("long-distance approval with customer status and private price", async ({
  page,
}) => {
  await page.goto("/availability?date=2098-07-03&zip=92000&two=1&review=1");
  await expect(page.locator(".estimate")).toContainText("100 miles");
  await page.goto("/availability?date=2098-07-03&zip=92001&two=1&review=1");
  await expect(page.locator(".estimate")).toHaveCount(0);
  await page.getByText(/Speak with a representative/).click();
  await page.getByLabel("Name").fill("Remote demo");
  await page.getByLabel("Email").fill("remote@example.com");
  await page.getByText("Submit demo request").click();
  await expect(page.getByText("Pending", { exact: true })).toBeVisible();
  const url = page.url();
  await open(page);
  await page.goto("/admin?tab=reviews");
  const form = page.locator("form").filter({ hasText: "Remote demo" });
  await form.getByLabel("Decision").selectOption("Custom price");
  await form.getByLabel(/Custom total/).fill("1595.75");
  await form.getByLabel("Reply to customer").fill("Travel included");
  page.once("dialog", (d) => d.accept());
  await form.getByText("Save decision").click();
  await expect(page.getByText("Saved · decision")).toBeVisible();
  await page.goto(url);
  await expect(page.getByText(/1,595.75/)).toBeVisible();
  await expect(page.getByText("Travel included")).toBeVisible();
});
test("editor upload, draft isolation, publish and restore", async ({
  page,
  browser,
}) => {
  await open(page, "editor");
  await expect(page.getByText(/Publish saved draft/)).toHaveCount(0);
  await page.getByLabel("Headline", { exact: true }).fill("Private preview");
  await page.getByText("Homepage banner").click();
  await page.locator("input[name=filehero]").setInputFiles("public/two.png");
  await page.locator("input[name=althero]").fill("Trailer preview");
  await page.getByText("Save & preview").click();
  await expect(page.frameLocator("iframe").locator("h1")).toContainText(
    "Private preview",
  );
  await expect(
    page.frameLocator("iframe").getByAltText("Trailer preview"),
  ).toBeVisible();
  const customer = await browser.newPage();
  await customer.goto("http://127.0.0.1:3422/");
  await expect(customer.locator("h1")).not.toContainText("Private preview");
  await page.getByText("Sign out").click();
  await expect(page.getByText("Open as owner")).toBeVisible();
  await open(page);
  await page.goto("/admin?tab=editor");
  page.once("dialog", (d) => d.accept());
  await page.getByText("Publish saved draft").click();
  await expect(page.getByText("Saved · publish")).toBeVisible();
  await customer.reload();
  await expect(customer.locator("h1")).toContainText("Private preview");
  page.once("dialog", (d) => d.accept());
  await page.getByText("Restore version 1").click();
  await expect(page.getByText("Saved · restore")).toBeVisible();
  await customer.reload();
  await expect(customer.locator("h1")).not.toContainText("Private preview");
  await customer.close();
});
test("owner updates pricing and inventory without exposing private notes", async ({
  page,
}) => {
  await open(page);
  await page.goto("/admin?tab=rates");
  await page.getByLabel("Per excess mile").fill("5.25");
  await page.getByText("Save pricing").click();
  await expect(page.getByText("Saved · rates")).toBeVisible();
  await page.goto("/availability?date=2097-06-01&zip=92301");
  await expect(page.getByText(/Estimated delivery to/)).toContainText("$78.75");
  await page.goto("/admin?tab=inventory");
  await page.getByLabel("Physical ID").fill("TEST-299");
  await page.getByLabel("Internal notes").fill("Staff-only maintenance note");
  await page.getByText("Save trailer").click();
  await expect(page.getByText(/TEST-299/)).toBeVisible();
  await page.goto("/availability?date=2097-06-01&category=two");
  await expect(page.locator("article")).toContainText("3 available");
  expect(await page.content()).not.toContain("Staff-only maintenance note");
  await page.goto("/admin?tab=inventory&id=TEST-299");
  await page.getByLabel("In service").uncheck();
  await page.getByText("Save trailer").click();
  await expect(page.getByText(/Inactive/)).toBeVisible();
  await page.goto("/admin?tab=rates");
  await page.getByLabel("Per excess mile").fill("4");
  await page.getByText("Save pricing").click();
  await expect(page.getByText("Saved · rates")).toBeVisible();
});

import { test, expect } from "@playwright/test";
test("tablet detail layout and saved theme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto((process.env.LIVE_URL || "") + "/trailers/two");
  for (const width of [820, 768, 900, 1024, 375, 1440]) {
    await page.setViewportSize({ width, height: 960 });
    await page.evaluate(() => document.fonts.ready);
    const info = await page.locator(".detail").evaluate((el) => ({
      copy: el.children[1].clientWidth,
      photo: el.children[0].clientWidth,
      height: el.children[0].clientHeight,
      font: getComputedStyle(document.querySelector("h1")!).fontFamily,
      overflow: document.documentElement.scrollWidth > innerWidth,
    }));
    expect(info.font).toContain("Manrope");
    expect(info.copy).toBeGreaterThan(300);
    expect(info.photo / info.height).toBeCloseTo(358 / 268, 1);
    expect(info.overflow).toBe(false);
    if (width === 820)
      await page.screenshot({ path: "test-results/tablet.jpg" });
  }
  await page
    .getByRole("button", { name: "Toggle light and dark mode" })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(21, 21, 21)",
  );
  await page
    .getByRole("button", { name: "Toggle light and dark mode" })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

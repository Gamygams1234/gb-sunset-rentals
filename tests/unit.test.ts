import { test, expect } from "vitest";
import { search, previewInquiry } from "../lib/forms";
import { catalog } from "../lib/business";
test("preserves ZIP as text", () =>
  expect(search.parse({ date: "2099-12-10", zip: "01234" }).zip).toBe("01234"));
test.each([
  ["2020-01-01", "92501"],
  ["2099-02-29", "92501"],
  ["2099-01-01", "9000x"],
])("rejects %s %s", (date, zip) =>
  expect(search.safeParse({ date, zip }).success).toBe(false),
);
test("mock inquiry validates without sending", async () => {
  await expect(
    previewInquiry({
      name: " Test ",
      email: "test@example.com",
      message: "Hello",
    }),
  ).resolves.toMatchObject({ name: "Test" });
  await expect(
    previewInquiry({ name: "", email: "bad", message: "" }),
  ).rejects.toThrow();
});
test("catalog has only the three current layouts", () =>
  expect(catalog.map((c) => c.cents)).toEqual([95000, 125000, 155000]));

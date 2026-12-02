import { test, expect } from "@playwright/test";
test("read-only map and export on Pages subpath", async ({ page }, info) => {
  await page.goto("./?sample=1");
  await expect(
    page.getByRole("heading", { name: "Park overview" }),
  ).toBeVisible();
  await page.screenshot({
    path: info.outputPath("overview.png"),
    fullPage: true,
  });
  await page.getByRole("link", { name: "Explore map", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Park layout", exact: true }),
  ).toBeVisible();
  await page
    .locator("section")
    .filter({
      has: page.getByRole("heading", { name: "Park layout", exact: true }),
    })
    .getByRole("button", { name: "Plot 1,1 · Machining" })
    .press("Enter");
  await expect(
    page.getByRole("link", { name: "Company profile" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Export current view" }).click();
  await expect(
    page.getByRole("heading", { name: "Image preview" }),
  ).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PNG" }).click();
  expect((await download).suggestedFilename()).toMatch(/\.png$/);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Image preview" }),
  ).toBeVisible();
});
test("mobile directory and company export", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./?sample=1#/companies/C2");
  await expect(
    page.getByRole("heading", { name: "ITERUM", exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: info.outputPath("mobile-company.png") });
  await page.getByRole("link", { name: "Export company map" }).click();
  await expect(
    page.getByRole("combobox", { name: "Company", exact: true }),
  ).toHaveValue("C2");
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download SVG" }).click();
  expect((await dl).suggestedFilename()).toContain("C2");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

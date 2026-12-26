import { test, expect } from "@playwright/test";

test("layout interactions", async ({ page }) => {
  await page.goto("./?sample=1#/map");

  const plotButtons = page.getByRole("button", { name: /^Plot L/ });
  await expect(plotButtons).toHaveCount(17);
  await plotButtons.first().click();

  await page.getByRole("button", { name: /Show my company/ }).click();

  const focusCompany = page.getByLabel("Focus company");
  await expect(focusCompany).toHaveValue("C2");

  await page.getByLabel("Flow direction").selectOption("Inputs");

  await page.getByRole("button", { name: "Layers" }).click();

  await page.getByRole("checkbox", { name: "Areas" }).uncheck();

  await expect(
    page.locator(".mapbox text").filter({ hasText: "4.0 ha" }),
  ).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });
  const scrollWidth = await page.evaluate(
    () => document.documentElement.scrollWidth,
  );
  await expect(scrollWidth).toBeLessThanOrEqual(390);
});

test("keyboard inspection, zoom, route selection and filtered export", async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("./?sample=1#/map");
  const map = page.locator(".mapbox > svg");
  const frame = await map.getAttribute("viewBox");
  await page.getByRole("button", { name: "Zoom in", exact: true }).click();
  expect(await map.getAttribute("viewBox")).not.toBe(frame);
  await page.getByRole("button", { name: "Center map", exact: true }).click();
  await expect(map).toHaveAttribute("viewBox", frame!);
  await page.getByRole("button", { name: /^Plot L2 ·/ }).press("Enter");
  await expect(page.locator(".inspect .warning")).toContainText("Drying dust");
  await page.getByLabel("Inspect route").selectOption({ index: 1 });
  await expect(
    page.getByText("Inspect infrastructure", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Focus company").selectOption("C2");
  await page.getByLabel("Flow direction").selectOption("Outputs");
  await page.getByRole("link", { name: "Export current view" }).click();
  await expect(
    page.getByRole("combobox", { name: "Company", exact: true }),
  ).toHaveValue("C2");
  await expect(
    page.getByRole("combobox", { name: "Connections", exact: true }),
  ).toHaveValue("Outputs");
  await page.getByLabel("Show quantities").check();
  await expect(
    page.locator("svg text").filter({ hasText: /^Reclaimed water$/ }),
  ).toHaveCount(1);
  await page.getByLabel("Export scope").selectOption("rules");
  await expect(page.locator("polyline[marker-end]")).toHaveCount(0);
  await expect(
    page.locator("svg text").filter({ hasText: "Siting exception" }),
  ).toHaveCount(1);
  await page.getByLabel("Export scope").selectOption("water");
  await expect(page.locator("polyline[marker-end]")).toHaveCount(1);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(768);
});

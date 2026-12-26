import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test("export PNG and SVG", async ({ page }) => {
  await page.goto("./?sample=1#/export");
  await page.getByLabel("Width in pixels").fill("3840");
  const [png] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download PNG" }).click(),
  ]);
  const buf = readFileSync(await png.path());
  expect(buf.slice(0, 8)).toEqual(
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  );
  expect(buf.readUInt32BE(16)).toBe(3840);

  const [svg] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download SVG" }).click(),
  ]);
  const text = readFileSync(await svg.path(), "utf-8");
  expect(text).toContain("L17");
  expect(text).toContain("Low ground");
  expect(text).toContain("marker-end");
  expect(text).not.toContain("@example");
  expect(text).not.toContain("<button");
  expect(text).not.toContain("<script");
});

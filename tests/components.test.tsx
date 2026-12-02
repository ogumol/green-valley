// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Field } from "../src/features/ui";
it("labels input for keyboard and assistive technology", () => {
  render(
    <Field label="Quantity">
      <input type="number" />
    </Field>,
  );
  expect(screen.getByRole("spinbutton", { name: "Quantity" })).toBeTruthy();
});

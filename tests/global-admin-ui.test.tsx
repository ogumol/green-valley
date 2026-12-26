// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { GlobalAdmins } from "../src/features/GlobalAdmins";
const invoke = vi.hoisted(() => vi.fn());
vi.mock("../src/data/client", () => ({ db: { functions: { invoke } } }));
it("previews, allows cancellation and submits only new accounts", async () => {
  invoke
    .mockResolvedValueOnce({ data: { results: ["New", "Existing · skipped"] } })
    .mockResolvedValueOnce({ data: { results: ["Created"] } });
  const confirm = vi
    .spyOn(window, "confirm")
    .mockReturnValueOnce(false)
    .mockReturnValueOnce(true);
  const refresh = vi.fn();
  render(<GlobalAdmins refresh={refresh} />);
  fireEvent.change(screen.getByLabelText("Preview global administrator CSV"), {
    target: {
      files: [
        {
          size: 99,
          text: async () =>
            "email,display_name,role\nx@example.invalid,X,park_admin\ny@example.invalid,Y,park_admin",
        },
      ],
    },
  });
  const button = await screen.findByText(/Import 1 global/);
  fireEvent.click(button);
  expect(invoke).toHaveBeenCalledTimes(1);
  fireEvent.click(button);
  await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
  expect(invoke).toHaveBeenLastCalledWith("global-admins", {
    body: {
      mode: "commit",
      rows: [
        { email: "x@example.invalid", display_name: "X", role: "park_admin" },
      ],
    },
  });
  expect(screen.getByText("Created")).toBeTruthy();
  expect(screen.getByText("Existing · skipped")).toBeTruthy();
  confirm.mockRestore();
});

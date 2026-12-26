export type AdminRow = {
  email: string;
  display_name: string;
  role: "park_admin";
};
export function validateAdmins(input: unknown) {
  const rows: AdminRow[] = [],
    errors: string[] = [];
  if (!Array.isArray(input) || input.length < 1 || input.length > 50)
    return { rows, errors: ["Provide between 1 and 50 administrators."] };
  const seen = new Set<string>();
  input.forEach((value, i) => {
    const fail = (reason: string) =>
      errors.push("Row " + (i + 2) + ": " + reason);
    if (
      !value ||
      typeof value !== "object" ||
      Object.keys(value).sort().join(",") !== "display_name,email,role" ||
      !Object.values(value).every((x) => typeof x === "string")
    ) {
      fail("Expected email, display_name and role.");
      return;
    }
    const email = value.email.trim().toLowerCase(),
      display_name = value.display_name.trim();
    const local = email.split("@")[0];
    if (
      email.length > 254 ||
      local.length > 64 ||
      !/^[-a-z0-9_+.%]+@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(
        email,
      ) ||
      local.startsWith(".") ||
      local.endsWith(".") ||
      local.includes("..")
    )
      fail("Invalid email.");
    if (
      !display_name ||
      display_name.length > 100 ||
      /[\r\n\t]/.test(display_name)
    )
      fail("Provide a name of 1–100 characters.");
    if (value.role.trim() !== "park_admin") fail("Only park_admin is allowed.");
    if (seen.has(email)) fail("Duplicate email.");
    seen.add(email);
    rows.push({ email, display_name, role: "park_admin" });
  });
  return { rows: errors.length ? [] : rows, errors };
}

import type { State } from "./model";
export const flowKinds = [
  "External input",
  "External output",
  "Internal generation",
  "Internal consumption",
  "Loss",
  "Inventory increase",
  "Delivered input",
  "Delivered output",
];
export function inventory(s: State, company = "") {
  return s.posts
    .filter((p) => p.kind === "Offer" && (!company || p.company_id === company))
    .map((p) => {
      const exchanges = s.exchanges.filter((e) => e.offer_id === p.id);
      const committed = exchanges
          .filter((e) => e.status === "Confirmed")
          .reduce((n, e) => n + (e.quantity ?? 0), 0),
        reserved = exchanges
          .filter((e) => e.reserved && e.status !== "Confirmed")
          .reduce((n, e) => n + (e.quantity ?? 0), 0);
      return {
        p,
        committed,
        reserved,
        available:
          p.quantity === null ? null : p.quantity - committed - reserved,
      };
    });
}
export function annual(s: State, company: string, year: string) {
  const groups = new Map<
    string,
    { resource: string; unit: string; amounts: Record<string, number> }
  >();
  for (const f of s.ledger) {
    if (
      f.period !== year ||
      (company && f.company_id !== company) ||
      (!company && f.kind.startsWith("Delivered"))
    )
      continue;
    const key = JSON.stringify([f.resource, f.unit]),
      group = groups.get(key) ?? {
        resource: f.resource,
        unit: f.unit,
        amounts: {},
      };
    group.amounts[f.kind] = (group.amounts[f.kind] ?? 0) + f.quantity;
    groups.set(key, group);
  }
  return [...groups.values()];
}

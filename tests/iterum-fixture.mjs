export const postPayload = {
  resource: "Thermal energy",
  unit: "MWh/year",
  quantity: 20,
  basis: "assumed",
  spec: {},
  description: "Synthetic ITERUM",
  status: "Open",
};

export function committed(rows, offerId) {
  if (!rows) return 0;
  return rows
    .filter((r) => r.status === "Confirmed" && r.offer_id === offerId)
    .reduce((s, r) => s + r.quantity, 0);
}

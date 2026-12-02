export type Company = {
  id: string;
  name: string;
  activity: string;
  description: string;
  plot_id: number | null;
  logo_url: string | null;
};
export type Plot = { id: number; row_no: number; col_no: number };
export const units = [
  "t/year",
  "kg/day",
  "m³/year",
  "m³/h",
  "MWh/year",
  "kW",
  "°C",
];
export const bases = ["measured", "sourced", "derived", "assumed", "unknown"];
export type Post = {
  id: string;
  company_id: string;
  kind: string;
  title: string;
  resource: string;
  quantity: number | null;
  unit: string;
  description: string;
  spec: Record<string, string>;
  basis: string;
  status: string;
  created_at: string;
  updated_at: string;
};
export type Comment = {
  id: string;
  post_id: string;
  company_id: string;
  body: string;
  created_at: string;
};
export type Exchange = {
  id: string;
  offer_id: string;
  origin_id: string;
  supplier: string;
  receiver: string;
  quantity: number | null;
  unit: string;
  resource: string;
  terms: string;
  status: string;
  version: number;
  supplier_ok: boolean;
  receiver_ok: boolean;
  reserved: boolean;
};
export const networks = {
  water: ["Reclaimed water", "#1283af"],
  wastewater: ["Wastewater", "#9c664b"],
  heat: ["Heat network", "#ce543f"],
  gas: ["Gas / biogas", "#a87808"],
  electric: ["Electricity", "#8055a5"],
  co2: ["Carbon dioxide", "#637780"],
  solid: ["Solid transport", "#3b8054"],
} as const;
export type Kind = keyof typeof networks;
export type Route = {
  id: string;
  supplier: string;
  receiver: string;
  kind: Kind;
  waypoints: [number, number][];
  capacity: number | null;
  unit: string;
  status: string;
  notes: string;
  technical: Record<string, string>;
  version: number;
  supplier_ok: boolean;
  receiver_ok: boolean;
};
export type Flow = {
  id: string;
  company_id: string;
  resource: string;
  unit: string;
  quantity: number;
  kind: string;
  basis: string;
  period: string;
};
export type State = {
  catalog: { id: string; kind: string; description: string }[];
  companies: Company[];
  plots: Plot[];
  posts: Post[];
  comments: Comment[];
  exchanges: Exchange[];
  routes: Route[];
  route_links: { route_id: string; exchange_id: string }[];
  ledger: Flow[];
  settings: { plot_metres: number | null }[];
};
export type Membership = { role: string; company_id: string | null };
export const empty: State = {
  catalog: [],
  companies: [],
  plots: [],
  posts: [],
  comments: [],
  exchanges: [],
  routes: [],
  route_links: [],
  ledger: [],
  settings: [],
};
export const quantity = (n: number | null, unit: string) =>
  n === null
    ? "Not quantified"
    : new Intl.NumberFormat("en", { maximumFractionDigits: 4 }).format(n) +
      " " +
      unit;

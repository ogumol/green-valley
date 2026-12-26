import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { db, rpc } from "./client";
import { demo } from "./demo";
import { empty, type Membership, type State } from "./model";
const Context = createContext<{
  state: State;
  member: Membership | null;
  signed: boolean;
  sample: boolean;
  ready: boolean;
  error: string;
  refresh: () => Promise<void>;
} | null>(null);
export function Provider({
  children,
  sample,
}: {
  children: ReactNode;
  sample: boolean;
}) {
  const live = !!db && !sample;
  const [state, setState] = useState<State>(live ? empty : demo),
    [member, setMember] = useState<Membership | null>(null),
    [signed, setSigned] = useState(false),
    [ready, setReady] = useState(!live),
    [error, setError] = useState("");
  const serial = useRef(0);
  const refresh = useCallback(async () => {
    if (!live || !db) return;
    const ticket = ++serial.current;
    try {
      const items = await Promise.all(
        Object.keys(empty).map(async (table) => {
          const rows: unknown[] = [];
          for (let start = 0; ; start += 500) {
            const key = table === "route_links" ? "route_id" : "id";
            let query = db!.from(table).select("*").order(key);
            if (table === "route_links") query = query.order("exchange_id");
            const { data, error } = await query.range(start, start + 499);
            if (error) throw error;
            rows.push(...data);
            if (data.length < 500) break;
          }
          return [table, rows];
        }),
      );
      const {
        data: { session },
      } = await db.auth.getSession();
      const m = session ? await rpc<Membership[]>("my_membership") : [];
      if (ticket !== serial.current) return;
      const next = Object.fromEntries(items) as State;
      if (
        !next.settings[0]?.official_layout ||
        next.plots.length !== 17 ||
        next.plots.some((p, i) => p.id !== i + 101)
      )
        throw Error("Layout transition");
      setState(next);
      setMember(m[0] ?? null);
      setSigned(!!session);
      setError("");
      setReady(true);
    } catch {
      if (ticket === serial.current) {
        setMember(null);
        setError(
          "The shared workspace could not be loaded. Retry the connection.",
        );
      }
    }
  }, [live]);
  useEffect(() => {
    if (!live || !db) return;
    void refresh();
    const auth = db.auth.onAuthStateChange(() => {
      setMember(null);
      setTimeout(() => void refresh(), 0);
    });
    const channel = db
      .channel("park-updates")
      .on("system", {}, ({ extension, status }) => {
        if (extension === "postgres_changes" && status === "ok") void refresh();
      })
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "revisions" },
        () => void refresh(),
      )
      .subscribe();
    const timer = setInterval(() => void refresh(), 30000);
    window.addEventListener("focus", refresh);
    return () => {
      serial.current++;
      auth.data.subscription.unsubscribe();
      void db!.removeChannel(channel);
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [live, refresh]);
  return (
    <Context.Provider
      value={{ state, member, signed, sample: !live, ready, error, refresh }}
    >
      {children}
    </Context.Provider>
  );
}
export function usePark() {
  const c = useContext(Context);
  if (!c) throw Error("Park provider required");
  return c;
}

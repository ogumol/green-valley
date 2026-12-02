import { useState, type FormEvent, type ReactNode } from "react";
import { usePark } from "../data/store";
import { CheckCircle2 } from "lucide-react";
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      {label}
      {children}
    </label>
  );
}
export function SubmitForm({
  children,
  label,
  action,
  onSuccess,
}: {
  children: ReactNode;
  label: string;
  action: (f: FormData) => Promise<unknown>;
  onSuccess?: () => void;
}) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const { refresh } = usePark();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    const f = new FormData(e.currentTarget);
    try {
      await action(f);
      await refresh();
      setMessage("Saved.");
      onSuccess?.();
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Operation failed. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="form">
      {children}
      <div>
        <button className="primary" disabled={busy}>
          {busy ? "Saving…" : label}
        </button>
      </div>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
export const val = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export const num = (f: FormData, k: string) =>
  val(f, k) === "" ? null : Number(val(f, k));
export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className={"tag " + (children === "Confirmed" ? "confirmed" : "")}>
      {children === "Confirmed" && <CheckCircle2 size={12} />} {children}
    </span>
  );
}
export function Heading({
  title,
  sub,
  children,
}: {
  title: string;
  sub?: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-title">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children}
    </div>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}

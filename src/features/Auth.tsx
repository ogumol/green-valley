import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { db } from "../data/client";
import { usePark } from "../data/store";
import { Field, Heading } from "./ui";
export function captureLink() {
  const raw = window.location.hash;
  if (raw.startsWith("#verify?")) {
    const token = new URLSearchParams(raw.slice(8)).get("token_hash");
    history.replaceState(null, "", location.pathname + "#/verify");
    return token;
  }
  return null;
}
export function Verify({ token }: { token: string | null }) {
  const navigate = useNavigate(),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <section className="panel auth">
      <Heading
        title="Confirm sign-in"
        sub="Open your personal Green Valley workspace on this device."
      />
      <button
        className="primary"
        disabled={!db || !token || busy}
        onClick={async () => {
          if (!db || !token) return;
          setBusy(true);
          try {
            const { error } = await db.auth.verifyOtp({
              token_hash: token,
              type: "email",
            });
            if (error) throw error;
            navigate("/my-company", { replace: true });
          } catch {
            setMessage(
              "This link is invalid, expired or already used. Request a new sign-in link.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        Continue to Green Valley
      </button>
      {(!token || message) && (
        <p role="status">
          {message || "This link is incomplete. Request a fresh link."}
        </p>
      )}
      <Link to="/signin">Request a sign-in link</Link>
    </section>
  );
}
export function SignIn() {
  const { sample } = usePark(),
    [sent, setSent] = useState(false),
    [busy, setBusy] = useState(false),
    [retry, setRetry] = useState(0),
    [email, setEmail] = useState("");
  useEffect(() => {
    if (!retry) return;
    const t = setTimeout(() => setRetry(retry - 1), 1000);
    return () => clearTimeout(t);
  }, [retry]);
  return (
    <section className="panel auth">
      <b className="eyebrow">GREEN VALLEY</b>
      <Heading
        title="Sign in"
        sub="Use your institutional email to access your company workspace."
      />
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!db || sample || retry) return;
          setBusy(true);
          try {
            await db.auth.signInWithOtp({
              email: email.trim().toLowerCase(),
              options: {
                shouldCreateUser: false,
                emailRedirectTo: location.origin + import.meta.env.BASE_URL,
              },
            });
          } finally {
            setSent(true);
            setBusy(false);
            setRetry(60);
          }
        }}
      >
        <Field label="Institutional email">
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <button className="primary" disabled={busy || retry > 0 || sample}>
          {busy
            ? "Sending…"
            : retry
              ? "Resend in " + retry + "s"
              : sent
                ? "Resend link"
                : "Send sign-in link"}
        </button>
      </form>
      {sent && (
        <p role="status">
          If this address is authorized, check your inbox for a personal sign-in
          link.
        </p>
      )}
      {sample && (
        <p>The sample park is read only. Open the shared park to sign in.</p>
      )}
      <Link to="/">Back to public overview</Link>
    </section>
  );
}

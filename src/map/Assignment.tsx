import { rpc } from "../data/client";
import { Field, val } from "../features/ui";
import { siteFor } from "./park";
import { warnings, validateSiting } from "./siting";

export function Assignment({
  company,
  plot,
}: {
  company: string;
  plot: number | null;
}) {
  const site = siteFor(plot);
  const issues = site ? warnings(company, site) : [];
  return issues.length ? (
    <div key={company + plot} role="alert">
      {issues.map((m) => (
        <p className="warning" key={m}>
          {m}
        </p>
      ))}
      <Field label="Justification for all exceptions (required, no added cost)">
        <textarea required name="reason" maxLength={2000} />
      </Field>
    </div>
  ) : null;
}
export function claim(company: string, plot: number | null, f: FormData) {
  const site = siteFor(plot),
    reason = val(f, "reason");
  if (plot !== null && !site) throw Error("Invalid plot");
  const error = site && validateSiting(company, site, reason);
  if (error) throw Error(error);
  if (!confirm("Change this location? Connected routes will require review."))
    throw Error("Cancelled");
  return rpc("assign_site", { company, plot, reason });
}

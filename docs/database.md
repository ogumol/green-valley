> For the v2 candidate read [layout activation and recovery](MIGRATION_V2.md) first. Legacy parcel pitch applies only to the 25-plot version. The v2 client requires the official layout.

# Database and authorization
Public SELECT policies expose companies, plots, settings, publications, visible comments, exchanges, routes, route links and annual observations. Private membership is keyed by the Auth UUID. Emails live in Supabase Auth and temporary enrollment records. Memberships, audit events, rate counters, reports, approval identities and previous terms are private. Public tables do not contain student emails. Moderators must also review free-text content.

A unique company.plot_id enforces one holder per parcel and one location per company. The offer row is locked before checking reservations and confirmations. An agreement revision increments the version and clears both approvals. Route edits and company moves invalidate route approval. Conceptual paths join the street lattice with orthogonal entry/exit segments. Physical pitch remains unknown until configured.

A publication is a single net stream. Operators must subtract internal consumption and avoid entering the same supply as two offers. Unit conversions are deliberately explicit. Annual observations distinguish actual flows from prospective commitments. Missing measurements produce unknown residuals. Global annual summaries exclude internal deliveries. A null quantity denotes an unknown quantity.

Security-definer RPCs use a fixed search path and evaluate active database membership. Direct edits are denied to browser roles. Approving a bilateral agreement requires the caller's own company. RLS with no policies on private tables denies direct reads. Realtime publishes a public revision counter. Clients reload the snapshot on changes, focus and a 30-second fallback timer.

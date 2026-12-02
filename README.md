# Green Valley — Industrial Symbiosis Hub
A shared industrial ecology workspace for the university park. The public can inspect the layout, resource threads, agreements and balances and export maps. Authorized users can work on their own company's records.

[Shared park](https://ogumol.github.io/green-valley/) · [Read-only sample park](https://ogumol.github.io/green-valley/?sample=1) · [Operations guide](docs/operations.md) · [Database](docs/database.md) · [Architecture](docs/adr/001-architecture.md)

Use Node 24 and pnpm 11.25.0. Run `pnpm install --frozen-lockfile`, then `pnpm dev`. Without Supabase variables the app opens in sample mode. The shared park starts with ten companies and 25 free parcels. Sample placements and routes exist only in the demo module.

Run `pnpm check` for lint, unit, component and PostgreSQL integration checks. Run `pnpm exec playwright install chromium` and `pnpm e2e` to check the built Pages app and export images. Local PostgreSQL tests use PGlite with different database roles and synthetic identities. Live email delivery and real institutional inboxes require separate verification.

# Green Valley — Industrial Symbiosis Hub
A shared industrial ecology workspace for the university park. The public can inspect the layout, resource threads, agreements and balances and export maps. Authorized users can work on their own company's records.

[Shared park](https://ogumol.github.io/green-valley/) · [Read-only sample park](https://ogumol.github.io/green-valley/?sample=1) · [Operations guide](docs/operations.md) · [Database](docs/database.md) · [Architecture](docs/adr/001-architecture.md)

Use Node 24 and pnpm 11.25.0. Run `pnpm install --frozen-lockfile`, then `pnpm dev`. Without Supabase variables the app opens in sample mode. Green Valley uses ten companies and 17 official plots. See [migration and rollback](docs/MIGRATION_V2.md). Sample placements and routes exist only in the demo module.

Run `pnpm check` for lint, unit, component and PostgreSQL integration checks. Run `pnpm exec playwright install chromium` and `pnpm e2e` to check the built Pages app and export images. Local PostgreSQL tests use PGlite with different database roles and synthetic identities. Live email delivery and real institutional inboxes require separate verification.


## Desarrollo en el Mac mini M4

Empieza por [Traspaso](docs/TRASPASO.md). Consulta el [estado verificado](docs/ESTADO.md), las [decisiones técnicas](docs/DECISIONES.md), la [hoja de ruta](docs/HOJA_DE_RUTA.md) y los [requisitos del mapa](docs/MAPA.md).

La instalación local por defecto usa datos ficticios. El parque compartido es público para consulta. Para editar, el administrador debe dar de alta a cada participante. En **Sign in**, solicita el enlace, ábrelo y pulsa **Continue to Green Valley**. Los administradores pueden importar el CSV privado en **Administration**, revisar la vista previa y confirmar los cambios. La importación no envía invitaciones. Consulta [operaciones](docs/operations.md) para gestionar empresas, roles y bajas.

## Student management

In Administration → Student management, review and confirm one student or import a CSV directly below the form. The individual form defaults to company_admin. Existing accounts require a separate confirmed edit. See [student management and permissions](docs/STUDENT_MANAGEMENT.md).

## Global administrators

In Administration → Global administrators, preview a [synthetic CSV](examples/global-admins.csv), review new and skipped addresses, then confirm. Only active park administrators can import. No invitations are sent. See [deployment and recovery](docs/GLOBAL_ADMINS.md).

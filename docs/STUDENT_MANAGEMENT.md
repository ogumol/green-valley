# Student management

Only an active park_admin can use Administration → Student management. The form and the CSV tool use the same students function and validator. Both support company_admin and company_member. A company administrator manages their own company and cannot enroll accounts. Use [Global administrators](GLOBAL_ADMINS.md) separately for park-wide access.

## Add one student

1. Enter the full name and institutional address, select one of the ten companies and choose a role. The default is company_admin. Select company_member for regular membership.
2. Select Review student. Check the normalized address, name, company and role. Back to edit unlocks the fields without saving.
3. Select Confirm addition once. Verify the result in Membership directory. No invitation is sent. Each student requests a magic link through Sign in.

The review checks Auth, including addresses without memberships. An existing address cannot be added twice. Edit existing membership opens the matching directory entry. Check the current company, role and activity, then use Confirm membership change and approve the separate prompt. Global roles are protected. If an account exists without membership, verify the identity before using an explicit CSV update. After an interrupted operation check the directory before retrying.

## Import students by CSV

Use the section immediately below the form. Choose a private UTF-8 CSV up to 300 KB with 1–300 rows. Columns are email, company_id, role and optionally display_name. Each email must be unique after trimming and lowercasing. The default permitted domain is uab.cat. Company identifiers must match the directory.

Review validation errors and the membership preview. Use the update checkbox only for intentional reassignment or reactivation. Confirm import, inspect saved, unchanged and failed counts, and download the results CSV. Validation failures also produce a report. A failed batch may have partially succeeded. Inspect the directory and retry only outstanding rows. Keep reports private and delete them according to the agreed retention policy.

## Operations and recovery

Version 2.2.0 requires the existing 2.1.0 admin_import_check RPC and no new SQL migration. Deploy students/index.ts together with _shared/studentRows.ts before updating Pages. The handler verifies the bearer and park role, checks the company list and validates the whole request. Individual requests accept exactly one named row and forbid replacement. Auth enforces email uniqueness. The existing manage_student RPC locks the user, protects global roles and records membership updated with actor and subject when a change is saved. RLS stays in place. Do not retry an uncertain create as an automatic replacement.

Run pnpm check, pnpm e2e and the isolated authentication workflow including the mail catcher before release. In production, verify the public assets, anonymous denial and read-only account lookup. Avoid creating real accounts for a smoke test. To roll back, restore the previous Pages build and then the students function from v2.1.0. Preserve Auth accounts, memberships and audit history. Review any necessary membership correction separately.

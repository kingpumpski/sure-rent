# SureRent staging database foundation

**Environment:** dedicated Supabase staging project  
**Project ref:** `hkdlsgqwbtrwbwocvdlz`  
**Region:** `eu-central-1` (Frankfurt)  
**Production data:** none copied  
**Status:** migrations applied and initial schema verified; operational application integration is not complete.

## Migration baseline

The staging database currently has these versioned migrations:

1. `20261217145659_initial_surerent_core_schema.sql`
2. `20261217145728_harden_rls_policy_performance.sql`
3. `20261217145805_isolate_private_property_details.sql`
4. `20261217145919_least_privilege_api_grants.sql`
5. `20261217150448_add_profile_account_type.sql`
6. `20261217151237_atomic_property_submission.sql`
7. `20261217151405_audited_property_review_decisions.sql`
8. `20261217151617_harden_property_commands_with_private_triggers.sql`
9. `20261217151633_least_privilege_property_submission_columns.sql`
10. `20261217151753_consolidate_property_update_policies.sql`
11. `20261217151824_enforce_review_evidence_before_decision.sql`
12. `20261217152053_grant_review_status_column.sql`
13. `20261217152127_restrict_owner_unit_insert_to_vacant.sql`
14. `20261217152157_require_review_evidence_for_property_status.sql`
15. `20261217152226_isolate_review_evidence_rls_lookup.sql`
16. `20261217152353_normalize_empty_listing_image_url.sql`
17. `20261217152654_index_property_review_actor_fk.sql`

The first schema tranche creates profiles, scoped role grants, properties, property units, viewing requests, favorites, notifications, a private audit ledger and a private transactional outbox.

## Security boundaries

- RLS is enabled on every application table created in this tranche, including the private audit and outbox tables.
- Public listing access is through `public.public_property_listings`, a `security_invoker` view. Anonymous access is limited to approved properties and vacant units.
- Anonymous listing grants exclude owner IDs and exact digital addresses.
- Default Supabase grants are explicitly narrowed; only curated columns are granted to anonymous users, and future public-schema tables created by the `postgres` migration owner do not inherit broad `anon`/`authenticated` table grants.
- The project SQL role cannot alter the platform-managed `supabase_admin` default privileges (Supabase returned `permission denied to change default privileges`). Therefore, create application objects through the reviewed migration pipeline as `postgres`, not the Dashboard/Table Editor, and verify grants after every schema release.
- Exact digital addresses are stored separately in `public.property_private_details`, with owner-only draft writes and owner/officer/admin reads.
- Profiles and role grants are readable only by the authenticated subject.
- New Auth users receive a profile through a database trigger. The profile stores a self-declared `owner` or `tenant` category; this category is not an authorization grant. Officer and finance roles must be granted separately through trusted administration.
- Users cannot assign themselves roles. Role grants are provisioned through trusted administrative operations only.
- Owners submit listings through a caller-privilege RPC protected by RLS. Property and unit creation, private address storage, and submission side effects share one transaction. Owners cannot update lifecycle status directly; officer decisions use a constrained RPC.
- Viewing requests are visible to the requester and the property owner. Notification records are recipient-scoped; clients can only mark their own notifications as read.
- Audit and outbox tables are in the non-exposed `private` schema and are not accessible to `anon` or `authenticated`.

## Deliberate implementation limits

This is a foundation, not a complete launch schema. The property submission and review lifecycle is implemented in this tranche; it does not yet include:

- Evidence/document storage, verification case assignment and independent evidence-review checklists.
- Scoped officer delegation and region/property-level authorization evaluation.
- Concurrency-safe unit reservation and expiry jobs.
- Agreement versioning, legal acceptance evidence, handover and tenancy lifecycle.
- Payment provider integration, receipts, allocations and reconciliation.
- Notification dispatch workers, retry/dead-letter operations and delivery providers.
- Complaint/maintenance case workflows.
- Rate limiting, anti-fraud controls, privacy retention jobs and operational monitoring.

Those capabilities must be added as subsequent migrations and server-side domain commands. Do not enable direct client writes to lifecycle or financial status fields to bypass those controls.

## Authentication configuration

The sign-in and registration screens use Supabase Auth when both public environment variables are configured; otherwise they retain the clearly labelled local demo. Registration creates only an owner or tenant account category. It cannot create officer, finance or platform-admin permissions. The Auth callback exchanges the one-time email confirmation code for a cookie-backed session and accepts only safe same-site return paths. The Next.js proxy verifies JWT claims before granting access to protected workspaces, restricts review routes to users with an active officer/platform-admin grant, and restricts property/inventory/agreement creation to owner profiles. Database RLS remains the final authorization boundary for data operations.

For the staging project, configure **Authentication → URL Configuration** in the Supabase Dashboard:

- Set the Site URL to the actual staging application origin.
- Add `http://localhost:3000/auth/callback` for local development.
- Add the exact deployed Preview callback URL ending in `/auth/callback`.
- Add the production callback only after the production domain is confirmed.
- Enable email confirmation and configure a trusted SMTP sender before inviting real users.

Do not add broad wildcard redirect URLs. The application profile page saves the authenticated user's name and phone to `public.profiles`; changing the email address remains an Auth-managed operation.

## Local development

Install the Supabase CLI, authenticate, then link only to the staging project:

```bash
supabase login
supabase link --project-ref hkdlsgqwbtrwbwocvdlz
supabase migration list
supabase db push --dry-run
supabase start
supabase db reset
supabase test db
```

Review the dry-run output before applying any pending migration. Do not run `supabase db reset --linked` unless the target is confirmed to be this disposable staging project; it is destructive.

## Environment variables

Use the staging project URL and its publishable key in local `.env.local`, GitHub staging secrets, and Vercel Preview only. Never use a service-role or secret key in a browser or `NEXT_PUBLIC_*` variable. Keep production variables separate.

The regular Supabase foundation quality workflow uses an inert CI placeholder and does not connect to any Supabase project. A separate CI job starts a local Supabase stack, rebuilds the schema from migrations, and runs the pgTAP least-privilege/RLS tests. The generated TypeScript database contract is committed at `src/lib/supabase/database.types.ts` and should be regenerated whenever the schema changes. The manual `SureRent staging Supabase smoke check` workflow requires the GitHub Actions secrets `STAGING_SUPABASE_URL` and `STAGING_SUPABASE_PUBLISHABLE_KEY`; it rejects any URL other than the dedicated staging project before calling the Auth health endpoint.

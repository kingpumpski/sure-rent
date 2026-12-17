# SureRent

SureRent is a responsive Ghana property marketplace prototype for verified, vacant accommodation. It includes public property search, owner and tenant workspaces, a review queue, individually tracked room/unit inventory, tenancy agreement proposals, notifications, case management, and scoped CSV reports.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Next.js. Without Supabase environment variables, the application continues to use browser `localStorage` under the `surerent.local-demo.v1` key; demo data can be removed from the browser's site data to reset the workspace.

## Supabase connection foundation

Copy `.env.example` to `.env.local` and set both `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to enable the Supabase client foundation. Never commit `.env.local` or expose a Supabase secret/service-role key in a `NEXT_PUBLIC_*` variable.

The browser client, cookie-backed server client, and Next.js 16 Proxy session refresh are documented in [docs/supabase-connection.md](docs/supabase-connection.md). GitHub Actions secrets do not automatically configure a deployed Next.js runtime; configure the variables in the selected hosting platform as well.

This foundation does not yet replace the local demo store or make the current workflows production-ready. The database schema, RLS policies, server-authorized operations, and end-to-end acceptance tests must be implemented and validated in staging before production release.

## Demo workflows

- **Owner:** choose *Owner* on `/auth/sign-in`, submit a property from **List property**, then manage listings from `/dashboard`.
- **Review officer:** choose *Review officer* on `/auth/sign-in`, record a review decision at `/review`. This changes demo data only.
- **Account officer:** choose *Account officer* on `/auth/sign-in` to access period-scoped rental, lease, listing and tax-support reports. The finance role can view aggregated demo contract records, not payment or tax records.
- **Tenant:** choose *Tenant* on `/auth/sign-in`, search and save vacant listings, request viewings, and review tenancy proposals.
- **Tenancy:** the owner prepares a proposal for a registered tenant at `/agreements/new`; the tenant signs in separately to review, accept or decline. A proposal reserves the selected unit immediately. Signed agreements occupy it through the agreed term. After the term, the owner must record the end and physically confirm vacancy before the unit can be searched again.
- **Reports and alerts:** `/notifications`, `/complaints`, and `/reports` provide account-scoped alerts, case status history, role-scoped date filters, CSV export, and report-only print/save-to-PDF. Tax support displays contracted rent only; sales display asking prices. Neither represents receipts, taxable income, completed sales or tax payable.

The sign-in form accepts a local demo profile and checks only that a password is at least eight characters. **Passwords are never stored or verified. Do not enter real credentials or sensitive personal information.**

## Availability rule

Public search and property detail pages show a listing only when it is marked **verified** and has at least one **vacant** unit. Pending, rejected, suspended, reserved, and occupied listings are excluded. Ending an agreement does not reopen a unit; an owner must separately confirm that the accommodation was physically checked and is vacant.

## Validation

```bash
npm run lint
npx tsc --noEmit
npm run build
```

## Production-readiness boundary

This is a local interactive prototype, not a production tenancy or regulatory system. Authentication, authorisation, review decisions, signatures, notifications and records are browser-local and can be changed by the browser user. The app has no shared database, server-side role enforcement, authoritative verification, payment integration, external notification delivery, or legally verified electronic signatures. Before handling real customers or property documents, replace the demo store with an authenticated backend, enforce roles and availability with database transactions/constraints, and obtain security and Ghanaian legal review.

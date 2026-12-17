# Supabase connection foundation

## Project

- Supabase project ref: `nkpadgeqiqjqzmqbrmex`
- Project URL: `https://nkpadgeqiqjqzmqbrmex.supabase.co`
- This repository uses the Supabase publishable key. Never put a secret/service-role key in a `NEXT_PUBLIC_*` variable.

## Environment

Set both variables together:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

For local development, copy `.env.example` to `.env.local` and set the values there. Do not commit `.env.local`.

A GitHub Actions secret is available only to workflows that explicitly map it into a job or step. It does not automatically configure a deployed Next.js runtime. Configure the URL and publishable key separately in the chosen hosting platform's environment settings. Use separate staging and production environments when the platform supports them.

## Client boundaries

- `src/lib/supabase/client.ts` creates the browser client.
- `src/lib/supabase/server.ts` creates a cookie-backed server client for Server Components, Server Actions and Route Handlers.
- `src/lib/supabase/proxy.ts` refreshes cookie sessions and verifies JWT claims with `auth.getClaims()`.
- `src/proxy.ts` is the Next.js 16 Proxy entry point.

The Proxy maintains sessions only. It does not grant access to routes or establish application roles. Every protected server operation must independently verify the authenticated principal and enforce authorization. Database access must be protected by RLS and least-privilege grants.

## Demo and production boundary

When both variables are absent, the helpers return `null` and the current local demo can continue to run. If only one variable is set, or the URL/key is malformed, configuration fails loudly rather than silently falling back to demo mode.

This foundation does not yet replace `src/lib/store.tsx`, create database tables, provision users, or make the current demo workflows production-ready. The application remains in demo mode until authenticated repository operations, database schema, RLS policies, and end-to-end acceptance tests are implemented.

## Release safety

The linked Supabase project is intended for production. Develop and validate the schema in a separate staging project first. Review migrations, grants, RLS policies, function privileges, storage policies, and Supabase security/performance findings before requesting approval for any production migration. Do not copy demo profiles or sample property records into production.

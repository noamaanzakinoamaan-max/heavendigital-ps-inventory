# HeavenDigital — PlayStation Account Inventory & Customer Management

Internal back-office app for HeavenDigital: track PlayStation accounts bought from sellers, verify PSN profiles on-console, assign each account to multiple customers, and monitor revenue, costs and gross profit.

Live: https://heavendigital-ps-inventory-nommy1.vercel.app
Supabase project ref: `pygwygwztztthsukalgp` (ap-south-1)

## Stack

- **Next.js 15** (App Router, TypeScript) + **Tailwind CSS** — dark UI with HeavenDigital red accents
- **Supabase** — Postgres, Auth (email), Row Level Security on every table
- **Vercel** — hosting, production deploys from GitHub

## Security model

- Every page and API route requires an authenticated Supabase session (middleware + RLS).
- RLS policies grant the `authenticated` role full access and the `anon` role nothing.
- Account passwords are encrypted with **AES-256-GCM** using the `CREDENTIALS_KEY` env var (format `v1.<iv>.<tag>.<ct>`). Ciphertext lives only in `accounts.password_enc`.
- App code never selects `password_enc` for display; lists and exports read the `accounts_safe` view, which does not contain the password column. Revealing a password goes through `/api/reveal-password` and writes an audit-log entry.
- Smart Paste parsing runs **locally on the server** — pasted credentials are never sent to third-party AI services. (`OPENAI_API_KEY` may be added later if LLM extraction is ever desired; it is intentionally not wired in.)
- Exports (CSV/Excel) and the JSON backup exclude passwords by construction, and every export/backup is audit-logged.

## Database schema

Tables: `games`, `sellers`, `customers`, `accounts`, `assignments`, `payments`, `audit_log`, `app_settings`.
Views: `accounts_safe` (accounts without password), `account_profit` (per-account revenue & gross profit), `seller_summary` (spending / paid / pending per seller).
FKs: `accounts.game_id → games`, `accounts.seller_id → sellers`, `assignments.account_id → accounts`, `assignments.customer_id → customers`, `payments.account_id → accounts`, `payments.seller_id → sellers`.
See `supabase/migrations/` for the consolidated schema.

Key behaviors:

- `accounts.account_code` auto-generates `HD-00001…` from a sequence.
- Assigning an account to another customer **never** creates a new account — a new `assignments` row is added to the same `accounts.id`. Assignment history is permanent (statuses: Active / Refunded / Removed / Expired).
- Updating the PSN profile name edits the same row — no duplicates.
- Duplicate detection in Smart Import: purchase = (login email + game); orders = order ID. Duplicates default to **Skip**; overwriting requires an explicit per-row choice.
- Profit per account = `sum(assignments.amount_received) − accounts.purchase_price` (view `account_profit`). Seller profit = same per seller; pending dues = `purchase_price − amount_paid`.

## Environment variables

See `.env.example`. Required:

| Name | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon (public) key |
| `CREDENTIALS_KEY` | 32-byte base64 key for credential encryption |

Generate `CREDENTIALS_KEY`: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`

## Local development

```bash
npm install
cp .env.example .env.local   # fill values
npm run dev
```

## Deployment

Pushes to the working branch are deployed to Vercel (production). Environment variables are configured in the Vercel project. Supabase migrations apply via the Supabase MCP/connector (`supabase/migrations/`).

## Backups

- One-click full JSON backup: `Export & Backup` page (`/api/backup`) — excludes passwords.
- Full database dump including encrypted credentials: `supabase db dump` (Supabase CLI) or the Supabase dashboard Backups panel. Free-plan projects have no managed backups — take the JSON export weekly, or upgrade Supabase for daily managed backups/PITR.
- Restoring encrypted credentials requires the same `CREDENTIALS_KEY`.

## First-time setup (production)

1. Open the app → "First time here?" → create the owner account with your email.
2. (Recommended) After signup, disable new signups: Supabase dashboard → Authentication → Sign In / Providers → disable "Allow new users to sign up". Or ask your admin.
3. Add your games (Settings), then start adding purchases (Accounts → New Purchase) or paste a batch via Smart Import.

## Repository layout

```
app/(app)/        Authed app pages (dashboard, accounts, sellers, customers, assignments, import, export, settings)
app/api/          reveal-password, export, backup, parse, import routes
components/       Shared client components (forms, sidebar, smart import UI)
lib/              crypto (AES-256-GCM), supabase clients, types, parser, formatting
supabase/         Consolidated migration reference
```

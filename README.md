# TrainiFy

Monthly AI + human fitness coaching. Customers build a private fitness profile, get an AI-generated 4-week program (or order one from a real trainer), follow it on a monthly calendar, log completions and check-ins, and renew each month while history is kept.

## Stack

Next.js 16 (App Router, `proxy.ts`), React 19 + React Compiler, Tailwind CSS v4, shadcn/Radix UI, TanStack Query v5, Zustand (UI state only), React Hook Form + zod, Supabase (Postgres, Auth, Storage, RLS), Groq (server-side AI), recharts.

## Getting started

```bash
cp .env.example .env.local   # fill in values
npm install
npm run dev
```

Open http://localhost:3000.

### Environment variables

See [.env.example](.env.example). Only `NEXT_PUBLIC_*` values reach the browser. `GROQ_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_KEY` and `JWT_REFRESH_KEY` are server-only.

### Database

SQL migrations live in [supabase/migrations](supabase/migrations) and are applied in filename order (`supabase db push` or via the Supabase dashboard). Every table has Row Level Security; all writes that need cross-table rules go through `SECURITY DEFINER` RPCs that check `auth.uid()` and the caller's role.

## Roles

| Role | Area | Can |
|---|---|---|
| Customer | `/dashboard`, `/program`, `/orders`, `/progress`, `/messages`, `/settings` | Onboard, generate an AI program, order a trainer, log completions & check-ins, renew monthly |
| Trainer | `/trainer/*` | Accept orders, verify cash payments, build/copy/publish programs, review AI drafts, give feedback |
| Admin | `/admin/*` | Stats, customers, create/approve trainers, catalog, orders & payments, refunds, all programs |

## Project layout

```
app/                 routes only: (public), (auth), (protected)/(customer|trainer|admin), api/
components/ui        primitives (shadcn)
components/shared    cross-feature building blocks (PageHeader, StatusBadge, ConfirmDialog, Charts…)
components/shell     AppShell, nav, public header/footer
components/<feature> auth, customer, trainer, admin, program, orders, progress, messages, settings
services/<entity>    data access (Supabase / API), each accepts an optional db client
hooks/queries        TanStack queryOptions + useGet* hooks
hooks/mutations      useX mutation hooks (toast + invalidation)
lib/                 supabase clients, auth (JWT/cookies/session), ai (Groq, prompts, expansion), program utils
stores/              Zustand UI store
supabase/migrations  version-controlled SQL
```

## Security model

- Sign-in exchanges a Supabase access token for httpOnly `auth_token` (20 min) and `refresh_token` (30 days) cookies signed with `JWT_KEY`/`JWT_REFRESH_KEY`; `proxy.ts` gates routes by role and silently refreshes.
- API routes re-verify the cookie and the Supabase bearer token, check `is_active`, token version and role server-side. Client-supplied IDs/roles are never trusted.
- Cash orders follow `pending_payment → submitted → paid / rejected → refunded`; customers cannot mark their own payment as paid.
- AI runs on Groq's free tier (`openai/gpt-oss-120b` / `openai/gpt-oss-20b` / `qwen/qwen3.8-27b`, falling back on rate limits) with strict JSON-schema outputs. Each user can generate one program and run one analysis per hour (enforced in Postgres by `take_ai_quota`; failed calls are refunded).
- AI output is validated with zod. Health flags route a program to human review; AI feedback is stored separately and never overwrites a program.
- Financial records and program history are never hard-deleted; destructive admin actions require confirmation and a reason.
- Security headers (CSP, HSTS, X-Frame-Options, etc.) are set in `next.config.ts`.

## Scripts

```bash
npm run dev       # dev server
npm run build     # production build
npx tsc --noEmit  # typecheck
npx eslint .      # lint
```

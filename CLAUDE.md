# Gennexa Atlas — Claude Code Context

> ERP/CRM for Indian SMEs — SAP/Oracle alternative on open PostgreSQL.
> Status: Phase 0.5 — SaaS scaffolding complete (2026-03-31). Early stage:
> architecture decisions made now compound; plan accordingly.

## Hard rules
1. **Null over wrong; never fabricate data.** Financial/inventory modules demand it.
2. **All persistence goes to Postgres** (Supabase client + raw SQL; Atlas has no ORM).
   No in-memory storage masquerading as a repo — the BUG-SAVE failure in BreadBerry
   must never be repeated here.
3. **India-first invariants from day one:** GST fields, INR as base currency
   (paise-integer storage, never floats for money), Indian fiscal year (Apr–Mar)
   wherever periods exist.
4. **No secrets in code or logs.**

## Workflow doctrine
Gennexa standard: `/ultraplan` before non-trivial work; one task per `implementer`
dispatch; `/stage-gate` with qa-auditor veto + fact-verifier on data claims;
sequential by default; scrum log per stage. Main session: **opus** (Opus 4.8).
Implementation: sonnet. Fable is OPTIONAL — invoke `--model fable` per-task only
when available and the reasoning depth justifies its $10/$50 cost, never as a
standing default (offline since 2026-06-12; a standing pin burns cost in long
sessions). Because Atlas is early-stage, every plan's RISKS section must call out
decisions that will be expensive to reverse (schema shapes, tenancy model, auth).

## Environment facts (verified 2026-06-12)
- **Package manager:** npm (npm workspaces; `package-lock.json`, no `packageManager`
  field). Node 20.
- **Layout** (workspaces = `apps/*`, `packages/*`):
  - `apps/api` — Express + TS backend (Supabase admin client; `routes/`, `middleware/`)
  - `apps/web` — React 18 + Vite + Tailwind frontend
  - `packages/*` — shared libs
  - `supabase/` — `config.toml`, `migrations/` (numbered SQL), `seed.sql`
  - `docs/` — indexed in `docs/README.md` (Phase 0 notes are in `docs/archive/`)
- **DB:** Supabase (PostgreSQL) — **no ORM**, raw SQL with Supabase-generated types.
  Two projects: `atlas-main` + INSERT-only `atlas-vault`. Local dev: `supabase start`
  (uses `supabase/config.toml`); or the hosted projects via service-role key.
- **Migrations:** numbered SQL in `supabase/migrations/` applied via the Supabase CLI
  (`supabase db push` / `supabase migration up`) — **not drizzle-kit** (Atlas has no
  drizzle). Author new ones as `YYYYMMDD_NNN_<name>.sql`.
- **Memory:** the old in-repo `.claude/memory/` was migrated to this project's memory
  store and removed (see `atlas-stack-and-decisions.md`).

## Commands (verified 2026-06-12)
```bash
npm run dev     # npm run dev   --workspaces (api + web)
npm run test    # npm run test  --workspaces
npm run build   # npm run build --workspaces
supabase start  # local Supabase stack (Postgres) for dev
supabase db push  # apply migrations to the linked project   (HUMAN-GATED for hosted)
```

## Discovery & memory
Explore subagent (haiku) for file discovery — never memorized paths. `/save-memory`
when decisions land; read MEMORY.md before "where did we leave off?".

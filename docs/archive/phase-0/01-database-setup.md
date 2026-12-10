> **Archived 2026-12-10.** Phase 0 setup notes (Phase 0 is complete). Kept for history only; do not plan or build from them.

# PHASE 0 — MONDAY: DATABASE SETUP

## Deliverables
- ✅ Supabase main project (atlas-main)
- ✅ Supabase vault project (atlas-vault)
- ✅ Core tables + RLS policies
- ✅ Vault immutability verified

## Setup Instructions

### Manual Steps (Supabase.com)
1. Create `atlas-main` project at https://supabase.com
2. Create `atlas-vault` project at https://supabase.com
3. In `atlas-main`, SQL Editor → New Query
4. Copy contents of `supabase/migrations/20260330_001_init_core_tables.sql`
5. Execute (takes 30 seconds)
6. Run `supabase/seed.sql` for test data

### Verification
```sql
-- Test RLS
SET app.current_tenant_id = '10000000-0000-0000-0000-000000000001';
SELECT COUNT(*) FROM users;  -- Should return 1

-- Test Vault
INSERT INTO vault_events (tenant_id, event_type, action, payload_hash) 
VALUES ('10000000-0000-0000-0000-000000000001', 'test', 'insert_test', 'hash');
SELECT COUNT(*) FROM vault_events;  -- Should return 2
```

## Environment Variables
Save as `.env.local`:
```
SUPABASE_URL=https://[atlas-main-id].supabase.co
SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
VAULT_SUPABASE_URL=https://[atlas-vault-id].supabase.co
VAULT_SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

**Status**: Ready for manual Supabase setup
**Time**: 30 minutes
**Next**: Tuesday - Backend setup

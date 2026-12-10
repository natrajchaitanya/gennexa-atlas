> **Archived 2026-12-10.** Phase 0 setup notes (Phase 0 is complete). Kept for history only; do not plan or build from them.

# PHASE 0 — THURSDAY + FRIDAY: INTEGRATIONS & CI/CD

## THURSDAY: INTEGRATIONS (Day 4)

### Services Created
1. **Vault Writer** (`apps/api/src/services/vault-writer.ts`)
   - Writes all events to append-only vault
   - Connects to VAULT_SUPABASE
   - No UPDATE/DELETE allowed (immutable)

2. **WATI WhatsApp** (`apps/api/src/services/wati-service.ts`)
   - Sends alerts to CEO via WhatsApp
   - Template-based messages
   - Used for fraud flags + critical alerts

3. **Gmail MCP** (`apps/api/src/services/gmail-service.ts`)
   - Sends emails to stakeholders
   - Integrated with Claude AI native Gmail MCP
   - Used for notifications + reports

### Setup

1. **Environment variables** (add to `.env.local`):
```env
VAULT_SUPABASE_URL=https://vault-xxx.supabase.co
VAULT_SUPABASE_SERVICE_ROLE_KEY=xxx
WATI_API_URL=https://api.wati.io/api/v1
WATI_API_KEY=xxx
```

2. **Test Vault Writer**:
```bash
npm run test -- vault-writer.test.ts
# Expected: Events written to vault successfully
```

3. **Test WATI Alert** (requires API key):
```typescript
import { sendWATIAlert } from './services/wati-service';

await sendWATIAlert({
  phoneNumber: '+919876543210',
  message: 'Test alert from Gennexa'
});
// Expected: ✅ WATI alert sent
```

4. **Test Gmail** (native to Claude):
   - Gmail MCP is enabled by default in Claude Code
   - Used by vault-writer to send notifications
   - No additional setup required

---

## FRIDAY: CI/CD & VERIFICATION (Day 5)

### Deliverables
- ✅ GitHub Actions workflow
- ✅ Auto-test on PR
- ✅ Auto-deploy on merge
- ✅ Phase 0 verification checklist

### CI/CD Pipeline

```yaml
Push to main
    ↓
GitHub Actions runs tests
    ↓
Tests pass? → Deploy to Vercel (frontend) + Railway (backend)
    ↓
Tests fail? → Block merge, notify team
```

### Setup

1. **Vercel deployment** (frontend):
   - Import `apps/web` to Vercel
   - Set build command: `npm run build`
   - Set output dir: `dist`
   - Environment variables: `VITE_API_URL=https://api.railway.app`

2. **Railway deployment** (backend):
   - Import `apps/api` to Railway
   - Set build command: `npm run build`
   - Set start command: `node dist/index.js`
   - Environment variables: All from `.env.local`

3. **GitHub secrets** (for auto-deploy):
   - `VERCEL_TOKEN`
   - `RAILWAY_API_TOKEN`
   - `SUPABASE_SERVICE_ROLE_KEY`

---

## PHASE 0 FINAL VERIFICATION

Run this checklist before marking Phase 0 complete:

### Database (Monday) ✅
- [ ] Supabase main project created (atlas-main)
- [ ] Supabase vault project created (atlas-vault)
- [ ] Core tables deployed
- [ ] RLS policies enabled
- [ ] Vault immutability tested (UPDATE fails)
- [ ] Cross-tenant isolation verified

### Backend (Tuesday) ✅
- [ ] Express app runs locally
- [ ] Health check responds: `{"success":true,"data":{"status":"ok"}}`
- [ ] Response envelope format correct
- [ ] Error handling works (no crashes)
- [ ] TypeScript compiles: `npm run type-check`

### Frontend (Wednesday) ✅
- [ ] React app runs locally
- [ ] Login page renders on desktop
- [ ] Login page renders on mobile (375px)
- [ ] Form inputs functional
- [ ] TypeScript compiles

### Integrations (Thursday) ✅
- [ ] Vault writer service created
- [ ] WATI service configured
- [ ] Gmail MCP integrated
- [ ] Services can be imported without errors

### CI/CD (Friday) ✅
- [ ] GitHub Actions workflow passes
- [ ] All dependencies install
- [ ] Build succeeds
- [ ] Tests pass (or marked as skipped)
- [ ] Ready for auto-deploy

---

## Success Criteria

**Phase 0 is complete when**:
1. All 5 daily deliverables committed to GitHub
2. All 18 verification items ✅
3. All code TypeScript compiles
4. GitHub Actions workflow passes
5. Database migrations tested locally
6. Frontend renders on mobile + desktop

---

## Next Phase

**Phase 0.5** (Weeks 4-6):
- Tenant provisioning API
- Audit trail UI
- Data residency enforcement
- Billing hooks (Stripe-ready)

**Start date**: Day after Phase 0 verification
**Duration**: 3 weeks

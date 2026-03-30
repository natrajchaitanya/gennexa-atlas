# GENNEXA ATLAS — CLAUDE CODE IMPLEMENTATION GUIDE
## Start Here: Everything You Need to Execute Week 1

---

## WHAT YOU'RE ABOUT TO BUILD

**Gennexa Atlas** = Fraud-hardened ERP/CRM for BPOs that replaces SAP, Oracle, Workday, Freshworks, Zoho.

**Key Facts**:
- Multi-tenant, event-driven, AI-native
- 40 weeks to MVP launch (weeks 1-40)
- Then iterate based on customer feedback
- Built on: Supabase, Railway, Vercel, React, Node.js
- Target: $300k ARR by month 15

---

## WEEK 1: YOUR FIRST WEEK CHECKLIST

### Day 1 Monday: Database Setup

```bash
# 1. Create Supabase main project (atlas-main)
# Go to https://supabase.com → Create project
# Note: URL and keys

# 2. Create Supabase vault project (atlas-vault)
# Separate project for immutable audit log
# Note: URL and service role key

# 3. Enable extensions in both projects
# In Supabase dashboard: SQL Editor
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

# 4. Create core tables (use SQL from migrations/ folder)
# Run: supabase migration new init_core_tables
# Copy schema from docs/PHASES/PHASE_0.md

# 5. Enable RLS globally
ALTER DATABASE postgres SET app.database_url TO '';  # Placeholder

# 6. Create RBAC enum
CREATE TYPE rbac_role AS ENUM (
  'ceo', 'break_glass', 'finance_head', 'hr_head', 'ops_head',
  'qa_head', 'compliance_officer', 'legal_head', 'it_head', 'l_and_d_head',
  'vendor_manager', 'admin', 'icc_member', 'employee'
);

# 7. Test RLS enforcement
# Insert test tenant + user
# Try SELECT from different tenant → should return zero rows ✓
```

### Day 1 Tuesday: Backend Setup

```bash
# 1. Clone repo (or create new monorepo)
git init gennexa-atlas
cd gennexa-atlas

# 2. Create monorepo structure
mkdir -p apps/api apps/web packages/shared-types packages/db-migrations
mkdir -p supabase/{migrations,seed} docs tests .claude/memory .github/workflows

# 3. Initialize Node backend
cd apps/api
npm init -y
npm install express typescript ts-node @types/express @types/node supabase @supabase/supabase-js dotenv

# 4. Create Express app
# File: apps/api/src/index.ts
# Copy from docs/PATTERNS/

# 5. Test health check
npm run dev
curl http://localhost:3000/health
# Expected: { "status": "ok", "version": "0.1.0" }
```

### Day 2 Wednesday: Frontend Setup

```bash
# 1. Create React PWA
cd apps/web
npm create vite@latest . -- --template react-ts
npm install supabase react-router-dom zustand

# 2. Create login page
# File: apps/web/src/pages/Login.tsx
# Copy from docs/PATTERNS/

# 3. Set up environment
# File: apps/web/.env.local
VITE_SUPABASE_URL=https://[your-project].supabase.co
VITE_SUPABASE_ANON_KEY=[your-key]

# 4. Test locally
npm run dev
# Expected: http://localhost:5173 shows login page

# 5. Deploy to Vercel
npm install -g vercel
vercel deploy --prod
```

### Day 3 Thursday: Vault + Integrations

```bash
# 1. Test vault immutability
# Insert test record
INSERT INTO vault_events (tenant_id, event_type, action, payload_hash)
VALUES ('...', 'test', 'test_insert', 'hash');

# Try UPDATE (should fail)
UPDATE vault_events SET action='hacked' WHERE id='test';
# Expected: Permission denied (role vault_writer)

# 2. Set up WATI (WhatsApp)
# Go to https://wati.io → Sign up
# Get API key + URL
# Save to env: WATI_API_URL, WATI_API_KEY

# 3. Set up Gmail MCP
# Already integrated in claude.ai
# Test: Send test email from API

# 4. Create vault writer service
# File: apps/api/src/events/vault-writer.ts
# Copy from docs/PATTERNS/vault-writer.ts
# Test: writeToVault('test', 'test', 'test_id', 'test_action', ...)
```

### Day 4 Friday: CI/CD + Testing

```bash
# 1. Set up GitHub Actions
# Create .github/workflows/test-and-deploy.yml
# Should run: tests → lint → type-check → deploy

# 2. Create test structure
mkdir -p apps/api/tests/{unit,integration}
mkdir -p apps/web/tests/{unit,integration}

# 3. Write first unit test
# File: apps/api/tests/unit/vault-writer.test.ts
# Copy template from docs/TESTING.md

# 4. Run tests
npm run test
# Expected: >0 tests passing

# 5. Push to GitHub
git init
git add .
git commit -m "[PHASE 0] Day 1-5 initial setup

- Supabase main + vault projects
- Core tables + RLS policies
- Express backend (health check)
- React frontend (login page)
- Vault writer service
- WATI + Gmail integration
- GitHub Actions CI/CD

Closes #1

Co-Authored-By: Claude <claude@anthropic.com>"
git branch -M main
git remote add origin https://github.com/you/gennexa-atlas
git push -u origin main
```

---

## FILES TO CREATE (Copy These Exactly)

### 1. Database Schema (apps/api/src/schema.sql)
```sql
-- Core tables (from PHASE_0.md checklist)
CREATE TABLE tenants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  region VARCHAR(50) NOT NULL,
  data_residency_required VARCHAR(2),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  email TEXT NOT NULL,
  role rbac_role NOT NULL,
  mfa_enabled BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ... (see PHASE_0.md for all tables)

ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON users
  USING (tenant_id = current_setting('app.current_tenant_id')::UUID);
```

### 2. Express Middleware (apps/api/src/middleware/auth.ts)
```typescript
import { Request, Response, NextFunction } from 'express';
import { supabase } from '../lib/supabase';

export async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED' }});

  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED' }});

  // Load user profile
  const { data: profile } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single();

  (req as any).user = { ...user, ...profile };
  (req as any).tenantId = profile.tenant_id;

  // Set RLS context
  await supabase.rpc('set_config', {
    setting: 'app.current_tenant_id',
    value: profile.tenant_id,
    is_local: true
  });

  next();
}
```

### 3. API Response Envelope (apps/api/src/lib/response.ts)
```typescript
export function successResponse(data: any, meta?: any, requestId?: string) {
  return {
    success: true,
    data,
    meta: meta || null,
    error: null,
    request_id: requestId || 'req_' + Math.random().toString(36).substr(2, 9)
  };
}

export function errorResponse(code: string, message: string, details?: any, requestId?: string) {
  return {
    success: false,
    data: null,
    meta: null,
    error: { code, message, details: details || null },
    request_id: requestId || 'req_' + Math.random().toString(36).substr(2, 9)
  };
}
```

### 4. Login Page (apps/web/src/pages/Login.tsx)
```typescript
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (signInError) {
      setError(signInError.message);
      setLoading(false);
      return;
    }

    if (data.user) {
      navigate('/dashboard');
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full bg-white p-8 rounded-lg shadow">
        <h1 className="text-3xl font-bold mb-6">Gennexa Atlas</h1>

        <form onSubmit={handleLogin} className="space-y-4">
          {error && <div className="p-3 bg-red-100 text-red-600 rounded">{error}</div>}

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-2 border rounded"
            disabled={loading}
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-2 border rounded"
            disabled={loading}
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full p-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
```

---

## VERIFICATION CHECKLIST (Week 1 Complete)

Before moving to Week 2, verify:

```bash
# 1. Database
❌ Supabase main project created: atlas-main
❌ Supabase vault project created: atlas-vault
❌ Core tables created (employees, departments, campaigns, etc.)
❌ RLS policies enabled on all tables
❌ Vault INSERT-only permissions working (UPDATE fails, DELETE fails)
❌ Test cross-tenant isolation (USER A cannot see USER B's data)

# 2. Backend
❌ Express app deployed to Railway
❌ Health check working: curl https://api.railway.app/health
❌ Middleware: Auth → Tenant context → RBAC
❌ Response envelope: All responses follow success/error format
❌ Tests running: npm run test (>0 passing)

# 3. Frontend
❌ React PWA deployed to Vercel
❌ Login page rendering on mobile
❌ Supabase client configured
❌ Can log in with test user
❌ Redirects to dashboard after login

# 4. Integrations
❌ WATI WhatsApp API configured
❌ Gmail MCP configured
❌ Test WhatsApp alert sent to CEO
❌ Test email sent via Gmail

# 5. CI/CD
❌ GitHub Actions running tests on PR
❌ Auto-deploy on merge to main working
❌ No build errors
❌ No linting errors
❌ No type errors

# 6. Documentation
❌ README.md written
❌ CLAUDE.md in place
❌ Architecture decisions documented
❌ Phase 0 checklist in docs/PHASES/PHASE_0.md
```

---

## WEEK 2-3 PREVIEW

Once Week 1 is done, move to:

**Week 2**: Break Glass account + CEO approval queue + dept head chase
**Week 3**: CEO dashboard shell + VICI/Zendesk integration

---

## WHAT IF YOU GET STUCK?

### Problem: RLS not blocking cross-tenant access
```sql
-- Check if RLS is actually enabled
SELECT * FROM pg_tables WHERE tablename='employees' AND schemaname='public';

-- Should show: true for 'rowsecurity'
-- If false, enable it:
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
```

### Problem: Vault INSERT-only not working
```sql
-- Check vault_writer role permissions
\dp vault_events  -- In psql

-- Grant INSERT only:
GRANT USAGE ON SCHEMA public TO vault_writer;
GRANT SELECT, INSERT ON ALL TABLES IN SCHEMA public TO vault_writer;
REVOKE UPDATE, DELETE ON vault_events FROM vault_writer;
```

### Problem: Tests failing
```bash
# Clear cache
rm -rf node_modules/.cache
npm run test -- --clearCache

# Increase timeout for slow tests
npm run test -- --testTimeout=10000

# Run specific test file
npm run test -- apps/api/tests/unit/vault-writer.test.ts
```

### Problem: Deployment failing
```bash
# Check logs
vercel logs  # Frontend
railway logs -f api  # Backend

# Rebuild
vercel deploy --prod
railway deploy
```

---

## CRITICAL COMMANDS TO MEMORIZE

```bash
# Start development
npm run dev           # All services

# Test everything
npm run test          # All tests
npm run test:unit    # Unit only
npm run test:int     # Integration only
npm run test:e2e     # E2E only

# Quality checks
npm run lint         # Linting
npm run type-check  # TypeScript
npm run build       # Full build test

# Database
supabase migration new <name>    # Create migration
supabase db reset               # Reset local DB
supabase db pull                # Sync schema from prod

# Git workflow
git checkout -b feature/phase-0-<name>   # New branch
git add .
git commit -m "[PHASE 0] <description>"
git push -u origin feature/phase-0-<name>
# Create PR on GitHub

# Deploy
git push origin main  # Auto-deploys to Vercel + Railway
```

---

## NEXT: GET STARTED NOW

1. **Read** `CLAUDE.md` (this project's main guide)
2. **Read** `docs/PHASES/PHASE_0.md` (detailed checklist)
3. **Follow** the Week 1 checklist above (step by step)
4. **Push** your code to GitHub by end of Friday
5. **Verify** all checks pass
6. **Move** to Week 2

---

## CONTACT & ESCALATION

- **Architecture question**: Check `ARCHITECTURE_DECISIONS.md`
- **Phase planning**: Check `docs/PHASES/PHASE_X.md`
- **Team decision needed**: Create issue + tag product lead
- **Blocked on something**: Document in GitHub issue, tag team

---

**Status**: ✅ Ready to start
**Target**: Week 1 complete by Friday
**Success**: All verification checks pass ✓

🚀 **Good luck. Let's build this thing.**

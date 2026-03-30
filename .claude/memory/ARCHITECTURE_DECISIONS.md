# GENNEXA ATLAS — ARCHITECTURE DECISIONS

**Purpose**: Record all architectural decisions so future Claude Code sessions maintain consistency.

---

## TECHNOLOGY STACK (LOCKED)

### Frontend
- **Framework**: React 18 + TypeScript 5+
- **Styling**: Tailwind CSS 3+
- **State**: Zustand (minimal, for auth + user + theme)
- **HTTP Client**: Supabase JS client + custom fetch wrapper
- **Forms**: React Hook Form (simple forms) + Formik (complex)
- **Testing**: Jest + React Testing Library (unit), Cypress (E2E)
- **Deployment**: Vercel (auto-deploy on push to main)
- **Type checking**: TypeScript strict mode

### Backend
- **Runtime**: Node.js 20 LTS
- **Framework**: Express 4+
- **Language**: TypeScript
- **Database**: Supabase (PostgreSQL)
- **ORM**: None (raw SQL with type safety via generated types)
- **Auth**: Supabase JWT + RLS
- **Testing**: Jest (unit), Supertest (API), custom fixtures (integration)
- **Deployment**: Railway (auto-deploy on push to main)
- **Worker Jobs**: Railway Cron + Supabase Edge Functions

### Database
- **Primary**: Supabase (PostgreSQL) — atlas-main project
- **Vault**: Separate Supabase project — atlas-vault (INSERT-only)
- **Schema**: Generated from migrations
- **Versioning**: Numbered migrations (001_init, 002_add_vault, etc.)
- **Backups**: Supabase automatic (daily)

### Supporting Services
- **File Storage**: Cloudflare R2
- **Email**: Resend (API-first)
- **WhatsApp**: WATI (~$30/month)
- **AI/Agents**: Claude API (claude-sonnet-4-20250514)
- **Error Tracking**: Sentry
- **Real-time**: Supabase Realtime (WebSocket)
- **Monitoring**: Datadog APM (Phase 5+)

---

## DATABASE DESIGN PRINCIPLES

### All Tables Must Have

```sql
CREATE TABLE example (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID NOT NULL,
  deleted_at TIMESTAMPTZ NULL,  -- For soft deletes only
  CONSTRAINT fk_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id)
);

ALTER TABLE example ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON example
  USING (tenant_id = current_setting('app.current_tenant_id')::UUID);
```

### Never
- [ ] Use serial integers for primary keys
- [ ] Hard DELETE any core table
- [ ] Store unencrypted PII (PAN, Aadhaar, bank account, health data)
- [ ] Return sensitive data in API errors
- [ ] Log PII or sensitive data
- [ ] Create tables without RLS
- [ ] Make assumptions about timezone (always store UTC, display in tenant TZ)
- [ ] Use floating-point for money (always NUMERIC(15,2))

---

## API DESIGN PRINCIPLES

### Request/Response Envelope

**All responses MUST use this format**:

```typescript
// Success
{
  success: true,
  data: {...},
  meta: { page: 1, per_page: 20, total: 100, total_pages: 5 },  // if paginated
  error: null,
  request_id: "req_123"
}

// Error
{
  success: false,
  data: null,
  meta: null,
  error: {
    code: 'FRAUD_BLOCK',           // Machine-readable error code
    message: 'Human-readable error',
    details: [{ field: 'name', rule: 'required' }]  // Validation errors
  },
  request_id: "req_123"
}
```

### HTTP Status Codes
- **200**: Success
- **400**: Bad request (validation error)
- **401**: Unauthorized (no token)
- **403**: Forbidden (insufficient permissions)
- **409**: Conflict (fraud block, duplicate, business rule violation)
- **500**: Server error (log to vault + Sentry)

### Authentication
- Middleware: Verify JWT token from Supabase
- Set tenant context: `await supabase.rpc('set_config', { ... })`
- Log every API call to vault: `await writeToVault('access_event', ...)`

---

## FRAUD CONTROL ARCHITECTURE

### Fraud checks MUST
1. Write to vault (even if no flag)
2. Return consistent HTTP 409 when blocking
3. Provide clear explanation in error.details
4. Alert CEO via WhatsApp + email when flagging
5. Support false positive review (CEO can override)

### Fraud check template

```typescript
// apps/api/src/services/fraud-detection.service.ts

export async function checkFraudControl(
  tenantId: string,
  entityType: string,
  entityId: string,
  context: any
): Promise<{ flagged: boolean; risk_level: string; reason?: string }> {

  // 1. Perform check
  const result = performCheck(context);

  // 2. Write to vault (always)
  await writeToVault(
    'fraud_check',
    entityType,
    entityId,
    'fraud_control_check',
    tenantId,
    actor,
    { control_name: 'Control X', result, flagged: result.flagged }
  );

  // 3. If flagged, alert CEO
  if (result.flagged) {
    await sendCEOAlert(tenantId, 'FRAUD_FLAG_DETECTED', { entityId, reason: result.reason });
    await writeToVault('fraud_flag', entityType, entityId, 'fraud_flagged', tenantId, actor, result);
  }

  return result;
}
```

---

## TESTING REQUIREMENTS

### Unit Tests (>80% coverage)
- Services, utils, helpers
- Run with: `npm run test:unit`

### Integration Tests
- API endpoints + database
- Test RLS + fraud controls
- Run with: `npm run test:int`

### E2E Tests (happy path + fraud scenarios)
- Full user journey (login → action → logout)
- Fraud control triggering
- Real-time updates
- Run with: `npm run test:e2e`

### Manual Testing (before phase complete)
- Desktop + mobile (iOS + Android)
- Online + offline (PWA)
- All permission levels (RLS)
- All fraud controls
- All error scenarios

---

## SECURITY CONSTRAINTS

### Encryption
- Sensitive fields: PAN, Aadhaar, bank account, health data
- Method: AES-256 at application layer, before Supabase write
- Key: From env var `ENCRYPTION_KEY` (rotate quarterly)

### RLS
- Enforced at database level (not app level)
- Tenant context set in middleware: `set_config('app.current_tenant_id', ...)`
- POSH cases: Only ICC members + CEO can access
- Whistleblower tickets: Only CEO + Legal can access

### Audit Trail
- All significant events logged to vault
- Vault is append-only (INSERT-only)
- Break Glass sessions logged separately (CEO-only partition)
- Never update/delete vault records

### Rate Limiting
- API: 100 requests per minute per user (IP fallback)
- Fraud checks: Debounce within 1 minute
- Bot detection: CAPTCHA on repeated failures

---

## DEPLOYMENT STRATEGY

### Automatic (on push to main)
- GitHub Actions runs tests
- If tests pass: Deploy to Vercel (frontend) + Railway (backend)
- If tests fail: Block merge + notify team

### Manual (if needed)
```bash
# Vercel
vercel deploy --prod

# Railway
railway deploy
```

### Zero-downtime
- Blue-green deployments for database migrations
- Feature flags for new features
- Gradual rollout (canary deployments)

### Rollback
- Easy rollback: Just revert commit + push
- Automatic within 1 minute

---

## MONITORING & OBSERVABILITY

### Errors
- Sentry: Capture all errors + context
- Vault: Log critical errors + actions

### Performance
- Datadog APM (Phase 5+): Track API latency, agent latency, database queries
- Real User Monitoring: Track frontend performance

### Availability
- Railway: 99.9% uptime SLA
- Vercel: 99.99% uptime SLA
- Supabase: Automatic failover

---

## COMPLIANCE & LEGAL

### Regulatory Requirements
- **POSH Act 2013**: Statutory deadlines + ICC workflow (Phase 3)
- **DPDP Act 2023**: Data residency + subject rights (Phase 0.5)
- **GDPR**: Data residency (EU), subject rights, breach notification
- **HIPAA**: If health data, field-level encryption
- **PCI-DSS**: Break Glass logging, access controls
- **ISO 27001**: Audit trail, access control, incident response

### Certifications
- **SOC 2 Type II**: Ready by end of Phase 5 (6-month observation period starts Week 1)
- **ISO 27001**: Target Year 2 (after Series A)

---

## DATA RETENTION POLICIES

| Data Type | Retention | Archival | Notes |
|-----------|-----------|----------|-------|
| Transaction logs | 7 years | 3 years cold | Per SOX |
| Employee data | Until separation + 3 years | Auto-archive | GDPR, DPDP |
| POSH documents | 5 years | Auto-archive | POSH Act |
| Audit trail | 7 years | 3 years cold | Compliance |
| Breach logs | Until resolved + 6 months | N/A | GDPR |
| Call recordings | 90 days | Delete | Privacy |
| Error logs | 30 days | Auto-delete | Performance |

---

## INCIDENT RESPONSE

### P1 (Critical)
- System down, data loss, security breach
- Response time: <15 min
- Notification: CEO + tech lead via phone + Slack
- RCA: Complete within 24 hours

### P2 (High)
- Feature broken, partial data loss, moderate fraud impact
- Response time: <1 hour
- Notification: Slack + email
- RCA: Complete within 48 hours

### P3 (Medium)
- Feature degraded, minor fraud, customer impact
- Response time: <4 hours
- Notification: Slack
- RCA: Complete within 1 week

---

## DECISION LOG

| Decision | Context | Rationale | Impact |
|----------|---------|-----------|--------|
| Supabase over Firebase | Scale + RLS + PostgreSQL | PostgreSQL ecosystem, RLS at DB level, better for complex queries | Lock-in, but mature |
| Railway over Heroku | Cost + simplicity | Railway $5/month start, Railway Cron, no cold starts | Limited for very large scale |
| React over Vue | Team familiarity | React ecosystem, larger talent pool, job market | Opinionated, heavier |
| Express over Fastify | Team experience | Express mature, larger community, more middleware | Slightly slower (okay for BPO ops) |
| No ORM (raw SQL) | Type safety + query control | Generated types from Supabase, precise query optimization | More verbose, but explicit |

---

**Last reviewed**: [To be filled]
**Last changed**: [To be filled]
**Next review date**: [To be filled]

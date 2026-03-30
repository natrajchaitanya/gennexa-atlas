-- PHASE 0.5: SaaS Scaffolding — Tenant provisioning, usage metering, compliance, billing
-- Tables: tenant_settings, usage_events, data_access_requests, breach_notifications, billing_events, changelog_entries

-- ============================================================================
-- TENANT SETTINGS (data residency, config per tenant)
-- ============================================================================
CREATE TABLE tenant_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  setting_key VARCHAR(100) NOT NULL,
  setting_value JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID NOT NULL,
  updated_by UUID NOT NULL,
  deleted_at TIMESTAMPTZ,
  UNIQUE(tenant_id, setting_key)
);

-- ============================================================================
-- USAGE EVENTS (metering: API calls, storage, active users)
-- ============================================================================
CREATE TABLE usage_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  event_type VARCHAR(50) NOT NULL,  -- 'api_call', 'storage_bytes', 'active_user', 'agent_call'
  quantity NUMERIC(15,2) NOT NULL DEFAULT 1,
  metadata JSONB,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- DATA ACCESS REQUESTS (DPDP/GDPR subject rights)
-- ============================================================================
CREATE TYPE data_request_type AS ENUM ('access', 'rectification', 'erasure', 'portability', 'restriction');
CREATE TYPE data_request_status AS ENUM ('pending', 'processing', 'completed', 'rejected');

CREATE TABLE data_access_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  request_type data_request_type NOT NULL,
  status data_request_status NOT NULL DEFAULT 'pending',
  subject_user_id UUID NOT NULL,
  requested_by UUID NOT NULL,
  reason TEXT,
  response_data JSONB,           -- Encrypted export payload
  completed_at TIMESTAMPTZ,
  deadline_at TIMESTAMPTZ NOT NULL,  -- 30 days from creation per DPDP/GDPR
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID NOT NULL,
  updated_by UUID NOT NULL,
  deleted_at TIMESTAMPTZ
);

-- ============================================================================
-- BREACH NOTIFICATIONS (72-hour countdown per GDPR)
-- ============================================================================
CREATE TYPE breach_severity AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE breach_status AS ENUM ('detected', 'investigating', 'contained', 'notified', 'resolved');

CREATE TABLE breach_notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  severity breach_severity NOT NULL DEFAULT 'medium',
  status breach_status NOT NULL DEFAULT 'detected',
  detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notification_deadline TIMESTAMPTZ NOT NULL,  -- detected_at + 72 hours
  notified_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  affected_users_count INTEGER DEFAULT 0,
  affected_data_types TEXT[],
  remediation_steps JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID NOT NULL,
  updated_by UUID NOT NULL,
  deleted_at TIMESTAMPTZ
);

-- ============================================================================
-- BILLING EVENTS (Stripe-ready event log)
-- ============================================================================
CREATE TYPE billing_event_type AS ENUM (
  'subscription_created', 'subscription_updated', 'subscription_cancelled',
  'invoice_paid', 'invoice_failed', 'payment_received', 'refund_issued',
  'plan_changed', 'trial_started', 'trial_ended'
);

CREATE TABLE billing_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  event_type billing_event_type NOT NULL,
  stripe_event_id VARCHAR(255),
  stripe_customer_id VARCHAR(255),
  stripe_subscription_id VARCHAR(255),
  amount_cents INTEGER,
  currency VARCHAR(3) DEFAULT 'INR',
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- CHANGELOG ENTRIES (side-by-side diffs for audit)
-- ============================================================================
CREATE TABLE changelog_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  entity_type VARCHAR(100) NOT NULL,
  entity_id UUID NOT NULL,
  field_name VARCHAR(100) NOT NULL,
  old_value JSONB,
  new_value JSONB,
  changed_by UUID NOT NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- ADD TENANT PLAN/BILLING COLUMNS
-- ============================================================================
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS plan VARCHAR(50) DEFAULT 'trial';
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS stripe_customer_id VARCHAR(255);
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS data_residency_region VARCHAR(50) DEFAULT 'asia-south1';
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS max_users INTEGER DEFAULT 50;
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS max_storage_gb INTEGER DEFAULT 10;
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ;
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- ============================================================================
-- RLS POLICIES
-- ============================================================================
ALTER TABLE tenant_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_access_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE breach_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE changelog_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_tenant_settings ON tenant_settings
  USING (tenant_id = current_setting('app.current_tenant_id')::UUID);
CREATE POLICY tenant_isolation_usage_events ON usage_events
  USING (tenant_id = current_setting('app.current_tenant_id')::UUID);
CREATE POLICY tenant_isolation_data_access_requests ON data_access_requests
  USING (tenant_id = current_setting('app.current_tenant_id')::UUID);
CREATE POLICY tenant_isolation_breach_notifications ON breach_notifications
  USING (tenant_id = current_setting('app.current_tenant_id')::UUID);
CREATE POLICY tenant_isolation_billing_events ON billing_events
  USING (tenant_id = current_setting('app.current_tenant_id')::UUID);
CREATE POLICY tenant_isolation_changelog_entries ON changelog_entries
  USING (tenant_id = current_setting('app.current_tenant_id')::UUID);

-- ============================================================================
-- INDEXES
-- ============================================================================
CREATE INDEX idx_tenant_settings_tenant ON tenant_settings(tenant_id);
CREATE INDEX idx_usage_events_tenant ON usage_events(tenant_id);
CREATE INDEX idx_usage_events_type ON usage_events(event_type, recorded_at DESC);
CREATE INDEX idx_data_access_requests_tenant ON data_access_requests(tenant_id);
CREATE INDEX idx_data_access_requests_status ON data_access_requests(status);
CREATE INDEX idx_breach_notifications_tenant ON breach_notifications(tenant_id);
CREATE INDEX idx_breach_notifications_status ON breach_notifications(status);
CREATE INDEX idx_breach_notifications_deadline ON breach_notifications(notification_deadline);
CREATE INDEX idx_billing_events_tenant ON billing_events(tenant_id);
CREATE INDEX idx_billing_events_stripe ON billing_events(stripe_event_id);
CREATE INDEX idx_changelog_entity ON changelog_entries(tenant_id, entity_type, entity_id);
CREATE INDEX idx_changelog_changed_at ON changelog_entries(changed_at DESC);

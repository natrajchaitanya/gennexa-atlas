# GENNEXA ATLAS — PRIORITY MATRIX
## What to Build First (Decision Framework)

---

## THE REALITY CHECK

**Your Goal**: "One-and-done ERP/CRM"
**Current Plan**: 40 weeks, covers 60% of enterprise scope
**Reality**: A true one-and-done requires **72-90 weeks** (18-24 months)

**Three Options**:

### Option A: MVP Launch (32 weeks) → Iterate
**Build**: Fraud, HR, Finance, Compliance, CEO Dashboard
**Launch**: To 3-5 early customers (internal first customer is your testbed)
**Revenue**: $0 (month 1-6), $50k-100k ARR (month 12)
**Pros**: Fast launch, customer feedback, validate market
**Cons**: Incomplete, need to build more to retain customers

### Option B: Complete v1 (60 weeks) → Launch
**Build**: Everything in revised plan + 20 missing modules
**Launch**: As mature product to enterprise customers
**Revenue**: $500k-1M ARR (month 15-18)
**Pros**: Market-ready, fewer feature requests post-launch, enterprise-grade
**Cons**: Slower launch, higher cost, longer to revenue

### Option C: Smart Phasing (48 weeks) → Launch MVP + Aggressive Roadmap
**Build**: Core 40 weeks + critical gaps (8 weeks) = 48 weeks
**Critical gaps**: GL + tax, inventory, sales order, custom fields, data import/export
**Launch**: Semi-complete but defensible product
**Revenue**: $200k-300k ARR (month 12)
**Pros**: Fast enough for credibility, complete enough for retention
**Cons**: Medium launch speed, medium revenue speed

---

## PRIORITIZATION FRAMEWORK

### Customer Value vs. Effort

```
HIGH VALUE, LOW EFFORT (Do First)
├── General Ledger + Tax Compliance (Finance critical path)
├── Custom Fields + Custom Reports (Requested by 90% of enterprises)
├── Data Import/Export (Day 1 need for migrations)
├── Advanced Search & Filtering (UX critical)
├── Master Data Management (Needed before you hit limits)
├── SSO / Azure AD (Enterprise must-have)
└── API Documentation + Webhooks (Enable integrations)

HIGH VALUE, MEDIUM EFFORT (Do Second)
├── Sales Order Management
├── Inventory Management
├── Recruitment & Onboarding Workflow
├── Advanced Finance (Consolidation, Cost Accounting)
├── Customer Portal (Self-service)
├── ERP Integration (1-2 top connectors)
├── Performance Management
└── Training & Certification

HIGH VALUE, HIGH EFFORT (Plan for Series A Funding)
├── All ERP migrations (SAP, Oracle, Dynamics)
├── All HRIS migrations (Workday, ADP, SuccessFactors)
├── Supply Chain (Full procurement + logistics)
├── Project Management
├── CRM Integration Suite
├── Advanced Analytics + ML
└── Marketplace with integrations

LOW VALUE, CAN DEFER
├── Mobile native apps (PWA sufficient)
├── Blockchain vault anchoring (Overkill for now)
├── AI fine-tuning (Need 12+ months data first)
├── Multi-language beyond top 5 (Add on demand)
└── Advanced EHS/Safety modules (Out of BPO scope)
```

---

## RECOMMENDATION: THE SMART PATH

### **WEEKS 1-12: Core + Fraud (Unchanged from revised plan)**
✅ Phase 0 + Phase 0.5 + Phase 1
- Multi-tenancy ✓
- Fraud controls (20) ✓
- Offline PWA ✓
- CEO dashboard ✓
- Workflow engine ✓

**Effort**: 12 weeks
**Risk**: Low
**Value**: Can sell as "fraud-hardened ops platform"

---

### **WEEKS 13-25: HR + Finance Minimum (Modified Phase 2 + Phase 3)**
✅ Attendance, Leave, Payroll
✅ AP/AR, PO, GRN, Invoice
✅ **NEW: General Ledger (chart of accounts, journal entries, GL reconciliation)**
✅ **NEW: Tax Compliance (GST, TDS, EPF reconciliation, statutory reports)**
✅ **NEW: Statutory Audit Trail (for auditors)**
✅ Employee portal
✅ Compliance (POSH + statutory)

**Why these additions?**
- GL + Tax = Enterprises won't accept it without these
- Audit trail = Regulatory requirement for SOC 2 / GDPR
- Statutory reports = Required to operate in India

**Effort**: 13 weeks
**Risk**: Medium (GL complexity)
**Value**: Can sell as "complete finance platform"

---

### **WEEKS 26-32: Critical UX + Data Mgmt (New mini-phase)**
✅ **Custom fields** (every module)
✅ **Custom reports** (drag-drop builder)
✅ **Data import/export** (Excel, CSV, API)
✅ **Advanced search & filtering**
✅ **Master data** (employee, vendor, client, location masters)
✅ Master data validation rules

**Why?**
- Customers will ask for these immediately post-launch
- Without these, you can't sign enterprise customers
- These are force multipliers (fewer custom dev requests)

**Effort**: 7 weeks
**Risk**: Low
**Value**: Huge (customers can configure without code)

---

### **WEEKS 33-40: Sales Readiness (New mini-phase)**
✅ **SSO / Azure AD** (enterprise requirement)
✅ **API documentation + SDK** (developers)
✅ **Webhooks** (integrations)
✅ **Feature flags** (A/B testing, gradual rollouts)
✅ **Customer portal** (self-service, order status)
✅ **SLA configuration UI** (custom SLAs per client)
✅ Marketing website + sign-up flow
✅ Documentation + knowledge base

**Why?**
- You can't sell to enterprises without SSO
- Developers need APIs to build integrations
- Webhooks = Enable partners to extend platform
- Customer portal = Customer retention tool

**Effort**: 8 weeks
**Risk**: Low
**Value**: Go-to-market enablement

---

### **LAUNCH POINT: Week 40**
**What you have**:
- ✓ Fraud-hardened operations platform
- ✓ Complete HR module
- ✓ Complete finance module (GL, AP/AR, payroll, tax)
- ✓ Compliance (POSH, statutory, audit trail)
- ✓ Custom fields, reports, import/export
- ✓ Employee portal
- ✓ CEO dashboard
- ✓ Multi-tenancy, billing, white-label
- ✓ SSO, APIs, webhooks
- ✓ Customer portal

**Can you sell this?**
✅ YES — to enterprise customers (especially Tier-1 BPOs, Indian enterprises)

**What's missing?**
- Sales module (not critical for BPO context)
- Inventory (not needed for services)
- Supply chain (out of scope for BPO)
- Project mgmt (out of scope for BPO)
- CRM (you have client management)

**Expected customer feedback** (post-launch):
- "Can we customize fields?" → Already have it
- "Can we export for accounting?" → Already have it
- "Can we build integrations?" → APIs + webhooks ready
- "Can our IT team log in?" → SSO included
- "Can employees access payslips?" → Employee portal ready

---

### **WEEKS 41-57: Series A Roadmap (Based on Feedback)**
Based on customer #1 feedback, invest in:

**Scenario A: Customer needs supply chain**
- Add inventory mgmt, supplier management, demand planning

**Scenario B: Customer needs sales integration**
- Add sales order mgmt, sales forecasting, territory mgmt

**Scenario C: Customer needs learning**
- Add full LMS, training mgmt, certification tracking

**Scenario D: Customer needs advanced analytics**
- Add data warehouse (Snowflake), BI (Tableau), ML models

---

## THE BUILD PRIORITY LIST

### **MUST BUILD BEFORE LAUNCH (Weeks 1-40)**

**Tier 1 (Critical Path — Weeks 1-32)**
- [ ] Phase 0–3.5: Fraud, HR, Finance, Compliance (revise plan)
- [ ] General Ledger (weeks 20-22)
- [ ] Tax Compliance (weeks 22-23)
- [ ] Statutory Audit Trail (weeks 24-25)
- [ ] Employee Master Data (week 26)
- [ ] Vendor Master Data (week 26)
- [ ] Client Master Data (week 26)
- [ ] Custom Fields (week 27-28)
- [ ] Custom Reports (week 28-29)
- [ ] Data Import/Export (week 30-31)
- [ ] Advanced Search (week 31-32)

**Tier 2 (Go-Live Enablement — Weeks 33-40)**
- [ ] SSO / Azure AD (week 33)
- [ ] API Documentation (week 34)
- [ ] Webhooks (week 34)
- [ ] Feature Flags (week 35)
- [ ] Customer Portal (week 36-37)
- [ ] SLA Configuration UI (week 37)
- [ ] Marketing Site (week 38-39)
- [ ] Knowledge Base (week 39-40)

**Success Metric**: By week 40, you can successfully onboard 3-5 paying customers without major custom dev.

---

### **OPTIONAL (Build Based on Customer Feedback)**

**Tier 3A: If customers ask for supply chain**
- Inventory Management (4 weeks)
- Procurement Workflow (3 weeks)
- Supplier Management (2 weeks)
- Logistics & Shipping (3 weeks)

**Tier 3B: If customers ask for sales**
- Sales Order Management (3 weeks)
- Sales Forecasting (2 weeks)
- Territory Management (2 weeks)
- CRM integration (2 weeks)

**Tier 3C: If customers ask for learning**
- LMS Core (4 weeks)
- Course Management (3 weeks)
- Certification Tracking (2 weeks)
- Learning Analytics (2 weeks)

**Tier 3D: If customers ask for analytics**
- Data Warehouse connection (Snowflake/BigQuery) (2 weeks)
- BI tool integration (Tableau/Looker) (2 weeks)
- Advanced reporting (2 weeks)
- ML models (churn, demand, attrition) (4 weeks)

---

## EFFORT & COST ESTIMATE

### **Option 1: MVP Launch (40 Weeks)**
- **Team**: 8 engineers (backend + frontend + QA)
- **Cost**: $200k-300k (40 weeks × 4 people-weeks × $1.5k/person-week)
- **Timeline**: 10 weeks (if parallel tracks)
- **Revenue**: Launch in 3 months, first customer signed by month 4, $50k ARR by month 12

### **Option 2: Complete v1 (72 Weeks)**
- **Team**: 12 engineers
- **Cost**: $500k-700k
- **Timeline**: 18 weeks (parallel)
- **Revenue**: Launch in 5 months, $500k ARR by month 18

### **Option 3: Smart Phasing (40 weeks → 57 weeks)**
- **Phase 1 (40 weeks)**: $200k, launch in 10 weeks
- **Phase 2 (17 weeks)**: $120k, based on feedback
- **Total**: $320k over 5-6 months, $300k ARR by month 15

---

## FINAL RECOMMENDATION

**Use Option 3: Smart Phasing**

**Week 1-12**: Core ERP (Phase 0 + 0.5 + 1)
- Can't fail with fraud controls + CEO dashboard

**Week 13-32**: Complete Finance + HR
- This is where you get paid — every enterprise needs this

**Week 33-40**: Sales Readiness
- This is where you avoid losing deals — SSO, APIs, custom fields matter

**Week 41-57**: Iterate Based on Feedback
- Build what customers need, not what you think they need

**Result**:
- Launch in 10 weeks with initial MVP
- Expand in parallel while customers provide feedback
- Hit $300k ARR by month 15-18
- Series A ready with proof of product-market fit

---

**Bottom Line**: Don't build everything upfront. Build the critical path (40 weeks), launch, iterate, and grow. You'll learn more from one paying customer than from 6 months of internal planning.


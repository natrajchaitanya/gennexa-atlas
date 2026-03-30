# GENNEXA ATLAS — PROJECT STATUS

**Current Date**: 2026-03-30
**Project Phase**: Ready to start Phase 0
**Timeline**: 40 weeks (MVP launch) + iteration
**Team Size**: 6-8 engineers

---

## CURRENT STATUS

| Component | Status | Owner | ETA |
|-----------|--------|-------|-----|
| **Phase 0 Setup** | ⏳ Ready to start | TBD | Week 3 |
| **Phase 0 Core** | 📋 Planned | TBD | Week 3 |
| **Phase 0.5 SaaS** | 📋 Planned | TBD | Week 6 |
| **Phase 1 Fraud** | 📋 Planned | TBD | Week 12 |
| **Phase 2 Ops+HR** | 📋 Planned | TBD | Week 19 |
| **Phase 3 Finance** | 📋 Planned | TBD | Week 26 |
| **Launch** | 🎯 Target Week 40 | TBD | Week 40 |

---

## WHAT'S COMPLETED

None yet. You're starting from scratch.

---

## WHAT'S IN PROGRESS

Nothing yet.

---

## WHAT'S NEXT (Immediate Actions)

### Week 1 Priorities

- [ ] Set up Supabase main project (atlas-main)
- [ ] Set up Supabase vault project (atlas-vault)
- [ ] Create core tables (employees, departments, campaigns, clients, vendors)
- [ ] Enable RLS + pgcrypto
- [ ] Set up Railway Node.js backend
- [ ] Set up Vercel React frontend
- [ ] Create PR template + issue templates
- [ ] Set up CI/CD (GitHub Actions)
- [ ] Configure environment variables

### Blockers

None identified yet.

---

## CRITICAL DATES

- **Week 1-3**: Phase 0 (foundation)
- **Week 4-6**: Phase 0.5 (SaaS scaffolding)
- **Week 7-12**: Phase 1 (fraud + workflow)
- **Week 13-19**: Phase 2 (ops + HR)
- **Week 20-26**: Phase 3 (finance + compliance)
- **Week 40**: MVP launch target

---

## TEAM ASSIGNMENTS

| Role | Name | Weeks | Focus |
|------|------|-------|-------|
| Backend Lead | TBD | All | API, services, jobs |
| Frontend Lead | TBD | All | UI, PWA, dashboard |
| DevOps | TBD | All | Railway, Vercel, Supabase |
| QA | TBD | All | Testing, certification |
| Product | TBD | All | Prioritization, decisions |

---

## KNOWN ISSUES

None yet.

---

## TECHNICAL DEBT

None yet.

---

## NOTES

- **Git strategy**: Feature branches → PR → code review → merge to main
- **Testing requirement**: >80% test coverage for all modules
- **Deployment**: Automatic on merge to main (GitHub Actions → Vercel/Railway)
- **Fraud controls**: All 20 must pass before Phase 1 complete
- **Compliance**: Must be audit-trail ready by end of Phase 0.5

---

## HOW TO UPDATE THIS FILE

Run at end of each phase:
```bash
npm run update-status -- --phase <X> --completed <items> --issues <items>
```

Or manually update and commit:
```bash
git add .claude/memory/PROJECT_STATUS.md
git commit -m "[ADMIN] Update project status — Phase X complete"
```

---

**Last updated**: Not yet
**Updated by**: N/A
**Next review**: End of Phase 0

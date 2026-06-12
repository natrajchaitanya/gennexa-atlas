# /update-context — keep CLAUDE.md truthful against the real codebase

Stale context is worse than no context — it gets trusted with full confidence.
Do not ask for confirmation.

1. Scan: workspace layout, package.json scripts (root + every workspace),
   migration files, `git log --oneline -20`.
2. Drift checks: every command in CLAUDE.md §Commands must exist in package.json;
   every path referenced in CLAUDE.md must `ls` successfully; any "FILL ON
   INSTALL" block still present means Stage B2 was never completed — complete it.
3. Update only stale sections. Verify every path you write.
4. Report: file → changed/no-change; each drift check → OK or FIXED(old → new).
   Any FIXED → dispatch fact-verifier on the report.

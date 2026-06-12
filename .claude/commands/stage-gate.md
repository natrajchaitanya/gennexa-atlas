# /stage-gate — run the full gate for the just-completed step

Target step: $ARGUMENTS (default: the step the last implementer reported DONE).
Run in order; stop at first failure:

1. **Smoke** — the step's SMOKE command from `.claude/state/CURRENT_PLAN.md`.
2. **Unit/integration** — the repo's test script (from CLAUDE.md §Commands; if not
   yet filled in, read package.json — never guess script names) over the step's
   scope.
3. **QA** — dispatch `qa-auditor` with the step definition and diff.
   REJECTED → rollback: revert the stage's changes, log the failure verbatim,
   reproduce in isolation, fix ONLY the failure, restart this gate from 1.
4. **Facts** — numbers/data/claims in the output → dispatch `fact-verifier`.
   DISPUTED → same rollback.
5. **UAT** — visual/manual done-states: mark PENDING + tell the user exactly what
   to check. Auto-verifiable: CONFIRMED.
6. **Log** — dispatch `scrum-master` with the full result.
7. **Advance** — all green only. Plan complete → push branch + PR per repo policy.

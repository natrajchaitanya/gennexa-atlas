# /ultraplan — produce and lock an execution plan

Dispatch the `planner` subagent with the user's request: $ARGUMENTS

Then, as the main session:
1. If the plan starts with `BLOCKED:` — surface the question to the user verbatim
   and stop. Do not proceed on assumptions.
2. Otherwise, review the plan yourself (you are Fable — apply judgment): reject it
   back to the planner if any step is non-atomic, lacks a smoke command, or carries
   an UNVERIFIED assumption on the critical path.
3. Write the accepted plan to `.claude/state/CURRENT_PLAN.md` (overwrite).
4. Dispatch `scrum-master` to log `STAGE: plan — STATUS: PASS`.
5. Begin Step 1 with a single `implementer` dispatch. Steps execute sequentially
   unless marked PARALLEL-SAFE and you explicitly approve parallel dispatch.

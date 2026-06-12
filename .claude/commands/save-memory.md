# /save-memory — persist a decision or finding to project memory

Write a memory note for: $ARGUMENTS (if empty: scan this session for unsaved
decisions, in-flight investigations, and gotchas; save each that future sessions
would need).

Rules (from feedback-memory-hygiene):
- Location: the project memory directory for this repo path
  (`~/.claude/projects/<this-project>/memory/`). One topic per file,
  kebab-case name, YAML frontmatter with `name`, `description`, `metadata`.
- Update `MEMORY.md` index with a one-line summary + link.
- Skip anything recoverable from git or current code. Save decisions, rejected
  options, golden values, environment quirks, and in-flight hypotheses.
- Every note answers: Why does this matter? How does a future session apply it?
- If a session is ending mid-investigation, save the open question + current best
  hypothesis so the next session resumes instead of re-investigating.

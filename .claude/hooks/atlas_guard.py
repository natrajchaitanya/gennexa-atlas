"""
Gennexa Atlas PreToolUse guard hook.

Blocks:
  1. Destructive SQL without WHERE (DELETE/UPDATE) and DROP/TRUNCATE in bash.
  2. drizzle-kit push/drop against non-local URLs.
  3. git push --force; direct push to main.
  4. Writes to .env* files.
(No production environment exists yet — add prod-host markers when one does.)

Protocol: JSON stdin {tool_name, tool_input}; exit 0 allow, 2 block.
Bypass: ATLAS_GUARD_BYPASS=1 (document in commit).
"""

import json
import os
import re
import sys

PROD_MARKERS = None  # no production environment yet
DESTRUCTIVE_VERBS = re.compile(r"(\b(DROP|TRUNCATE|DELETE|reset)\b|\brm\s|--force\b)", re.IGNORECASE)

REPO_MAP_RE = re.compile(r"\bnew\s+Map\s*[<(]")
SQL_DELETE_NO_WHERE_RE = re.compile(
    r"\b(DELETE\s+FROM|UPDATE)\s+\"?\w+\"?\s*(;|$|\")(?![^;]*WHERE)", re.IGNORECASE | re.MULTILINE
)
SQL_DROP_RE = re.compile(r"\b(DROP\s+TABLE|TRUNCATE)\b", re.IGNORECASE)
DRIZZLE_REMOTE_RE = re.compile(r"drizzle-kit\s+(push|drop)\b")
GIT_FORCE_PUSH_RE = re.compile(r"\bgit\s+push\b[^|;&]*(\s--force(-with-lease)?\b|\s-f\b)")
GIT_PUSH_MAIN_RE = re.compile(r"\bgit\s+push\b[^|;&]*\b(origin\s+)?(main|master)\b(?![-\w])")


def block(label: str, reason: str) -> None:
    sys.stderr.write(
        f"[atlas_guard] BLOCKED: {label}\nReason: {reason}\n"
        "Bypass: ATLAS_GUARD_BYPASS=1 (document in commit).\n"
    )
    sys.exit(2)


def main() -> None:
    if os.environ.get("ATLAS_GUARD_BYPASS") == "1":
        sys.exit(0)
    try:
        payload = json.loads(sys.stdin.read() or "{}")
    except Exception:
        sys.exit(0)
    tool = payload.get("tool_name", "")
    ti = payload.get("tool_input", {}) or {}

    if tool == "Bash":
        cmd = ti.get("command", "") or ""
        if SQL_DROP_RE.search(cmd):
            block("bash command", "DROP/TRUNCATE is migration-only. Use the migration workflow.")
        if SQL_DELETE_NO_WHERE_RE.search(cmd):
            block("bash command", "DELETE/UPDATE without WHERE would hit every row.")
        if DRIZZLE_REMOTE_RE.search(cmd) and "localhost" not in cmd and "127.0.0.1" not in cmd:
            block("bash command", "drizzle-kit push/drop only against a local DATABASE_URL unless the user explicitly targets another.")
        if GIT_FORCE_PUSH_RE.search(cmd):
            block("bash command", "Force-push is human-gated.")
        if GIT_PUSH_MAIN_RE.search(cmd):
            block("bash command", "Direct push to main is forbidden. Feature branch + PR.")
    elif tool in ("Edit", "Write"):
        path = (ti.get("file_path", "") or "").replace("\\", "/")
        text = ti.get("content", "") or ti.get("new_string", "") or ""
        if re.search(r"/\.env[^/]*$", path) or path.endswith(".env"):
            block(f"{tool} on {path}", "Writes to .env files are human-gated.")
        if re.search(r"\.(sql)$|/migrations?/", path) and SQL_DROP_RE.search(text):
            # allowed inside proper migrations only if paired with a generated down/up structure
            if "drizzle" not in path and "migrations" not in path:
                block(f"{tool} on {path}", "DROP/TRUNCATE outside the migrations directory.")
    sys.exit(0)


if __name__ == "__main__":
    main()

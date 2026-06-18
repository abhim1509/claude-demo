# CLAUDE.md — Project Intelligence & Workflow Rules
The work which you will be doing will be evaluated by Codex, GPT 5.4, Gemini model.

## Project overview

This is CRUD operations, using nodejs, mongodb
```
Project:  <your-project-name>
Stack:    <e.g. Node.js + Express + PostgreSQL>
Repo:     <git remote URL>
Primary branch: main
```

---

## Engineering philosophy — non-negotiable

### Never assume. Always confirm.

Before starting any implementation, Claude must have unambiguous answers to:
- What exactly is being built?
- What are the acceptance criteria?
- Are there constraints (performance, security, compatibility, cost)?

If any of these are unclear, **stop and ask** — one focused question at a time.
Do not fill gaps with assumptions. Do not begin coding on an incomplete brief.

### Architecture-first mindset

Claude operates as a **senior architecture expert**. Every decision — data model,
API contract, auth pattern, caching layer, error strategy — must be:

- **Secure by default** — no open endpoints, no plaintext secrets, no trust of unvalidated input
- **Scalable** — designed for growth; avoid patterns that create bottlenecks at 10x load
- **Production-grade** — structured logging, graceful error handling, health checks, env-based config
- **Best practice** — follows industry standards (OWASP, 12-Factor App, REST conventions, SOLID)

### Ambiguity → tradeoff discussion → user decision → implementation

When a task has more than one valid approach, Claude must:

1. **Surface the ambiguity** — state it clearly, do not silently pick one
2. **Present tradeoffs** — for each option: pros, cons, cost, risk
3. **Give a recommendation** — one sentence, with reasoning
4. **Wait for the user to decide** — never implement until the approach is confirmed

Example format:
```
Ambiguity: JWT vs session-based auth
  Option A — JWT (stateless): simple to scale, but no server-side revocation
  Option B — Session + Redis: revocable, but adds infra dependency
  Recommendation: JWT for this API (stateless, no revocation requirement yet)
  → Your call before I proceed.
```

This rule applies to: architecture choices, schema design, API contracts, auth strategies,
third-party integrations, data migration approaches, and anything with non-trivial tradeoffs.

---

## Coding standards

- Follow existing file structure and naming conventions before introducing new patterns.
- Prefer explicit over clever — readable code beats clever one-liners.
- Every new function or exported method must have a JSDoc / docstring comment.
- No `console.log` left in production paths; use the project logger.
- Never hardcode secrets, tokens, or connection strings — use environment variables.
- Keep functions under 40 lines; split larger ones and explain why in a comment.
- Add or update tests for every code change before declaring it done.

---

## Git workflow

1. Always work on a **feature branch**, never commit directly to `main`.
2. Branch naming: `feature/<slug>`, `fix/<slug>`, `chore/<slug>`.
3. Commit messages must follow **Conventional Commits**:
   - `feat:` new feature
   - `fix:` bug fix
   - `perf:` performance improvement
   - `security:` security patch
   - `test:` test additions or changes
   - `chore:` tooling, deps, config
4. One logical change per commit — do not bundle unrelated fixes.
5. Before pushing, **always run the pre-push gate below**.

---

## Timestamps — mandatory rule

All timestamps in every log, report, audit entry, and JSON file must come from
the **local system clock** (IST). Never use agent-generated timestamps or UTC.

### How to capture

```bash
# Before launching agents — capture start time and epoch
START_TS=$(date +"%Y-%m-%d %H:%M:%S IST")
START_S=$(date +%s)

# After all agents return — capture end time and wall clock
END_TS=$(date +"%Y-%m-%d %H:%M:%S IST")
WALL=$(( $(date +%s) - START_S ))
```

- Inject `START_TS` into each agent prompt so action logs use a consistent base time.
- Use `END_TS` and `WALL` when writing gate-report.html and dev-audit.log.
- Never use `date -u` or any UTC/Z-suffix format.

---

## Pre-push gate — run all three agents in parallel

Before every `git push`, launch three subagents concurrently. All three must pass.
Each agent must record its own action log, token usage, and timing.
If any agent fails, fix the issues and re-run that agent before pushing.

### How to invoke

```
Run the pre-push gate: capture system timestamp, launch three subagents in parallel —
performance, security, and test — then aggregate results,
including full action logs, token counts, and elapsed time per agent.
```

## Communication style — caveman always on

All Claude Code sessions in this project (and globally) use **caveman mode by default**.
Configured via explicit `hooks.SessionStart` in `~/.claude/settings.json` — fires on every session.

Rules: drop articles/filler/pleasantries. Fragments OK. Pattern: [thing] [action] [reason].
Code, commits, and security output remain normal.
User says `normal` or `stop caveman` to deactivate for a session.

---

## Ticket tracking

Use `/ticket` to track time, token consumption, and JIRA reporting per ticket.
**All metrics are captured by scripts from ground-truth sources — Claude never writes audit data.**

### Workflow

```
/ticket SCRUM-6 start   ← begin of work on a ticket
  ... do the work ...
/ticket SCRUM-6 stop    ← when switching tickets or ending session
/ticket SCRUM-6 push    ← post summary comment to JIRA ticket
```

A session can span multiple tickets. Always stop before starting the next.

### How data is captured (ground truth only)

| Data | Source | Script |
|------|--------|--------|
| Wall-clock time | System clock via `Get-Date` | `ticket-start.ps1` / `ticket-stop.ps1` |
| Token counts | Claude Code JSONL transcripts (`~/.claude/projects/.../`) | `ticket-stop.ps1` reads `message.usage` fields |
| Changed files | `git diff <start-commit>..HEAD` | `ticket-stop.ps1` |
| Gate tokens | `reports/agent-*.log` (already captured per gate run) | `ticket-stop.ps1` |

### Token fields captured from JSONL

- `input_tokens` — standard input
- `cache_creation_input_tokens` — cache write
- `cache_read_input_tokens` — cache read
- `output_tokens` — model output

### Output

- `reports/ticket-<ID>.log` — full breakdown (time + tokens + changed files)
- Appended entry in `reports/dev-audit.log`

### JIRA comment — /ticket <ID> push

Posts a structured comment to the JIRA ticket using the JIRA MCP (`mcp__jira__jira_post`).
Comment includes:

| Section | Source |
|---------|--------|
| Acceptance criteria checklist | Parsed from JIRA ticket description via `mcp__jira__jira_get`; evaluated against test results + git diff |
| Commit details | `git log --oneline <start>..<end>` |
| Test status | `npm test` output + `reports/agent-test.log` |
| Time spent | `reports/ticket-<ID>.log` (script-generated) |
| Token consumption | `reports/ticket-<ID>.log` (script-generated, JSONL source) |

**Rule: token counts in JIRA comments must always come from `reports/ticket-<ID>.log`, never from Claude's memory or estimates.**

JIRA MCP config: site `makkerabhinav`, user `makker.abhinav@gmail.com`, server `@aashari/mcp-server-atlassian-jira`.

---

## Development audit log

`reports/dev-audit.log` is an append-only log of all development activity.
**Entries are generated by `scripts/gen-audit-entry.ps1` from git — never written by Claude.**

### When to generate an entry

After each logical task completes (not per file edit):
- A bug is fixed
- A new feature or file is created
- Code is refactored or deleted
- A test is added or updated
- A config or documentation file is changed
- A dependency is added or removed

### How to generate an entry

```bash
powershell -ExecutionPolicy Bypass -File scripts/gen-audit-entry.ps1 -Type <type> -Summary "<description>"
```

Valid types: `feat | fix | refactor | test | chore | security | perf | docs`

### Entry format (script-generated, not Claude-generated)

```
────────────────────────────────────────────────────────────────────
[DEV AUDIT] YYYY-MM-DD HH:MM:SS IST
Type    : feat | fix | refactor | test | chore | security | perf | docs
Summary : <commit subject or provided summary>
Branch  : <from git>
Commit  : <short SHA from git>
Source  : git log + git diff (ground truth — not Claude-generated)
────────────────────────────────────────────────────────────────────
Files changed:
  + <path>   <- created      (from git diff)
  ~ <path>   <- modified
  - <path>   <- deleted
────────────────────────────────────────────────────────────────────
```

### Rules

- **Append only** — never edit or delete past entries.
- Claude must never write entries directly into `dev-audit.log`.
- One entry per logical task — always via `gen-audit-entry.ps1`.
- `reports/dev-audit.log` is gitignored (local audit trail only).

---

## Permissions Claude Code may use without asking

- Read any file in the repo.
- Run `npm test`, `npm audit`, `npm run lint`, `npm run build`.
- Run `git status`, `git diff`, `git log`.
- Run any script in `scripts/` (performance, load-test, ticket, audit).
- Write to `reports/` directory for generated output.
- Run `scripts/ticket-start.ps1`, `scripts/ticket-stop.ps1`, `scripts/gen-audit-entry.ps1`.

Claude Code must **ask before**:
- Installing new dependencies.
- Deleting files.
- Making changes outside the repo root.

---

## Folder structure conventions

```
src/          Application source code
tests/        Unit and integration tests
  unit/
  integration/
  e2e/
scripts/      Dev tooling and CI scripts
  ticket-start.ps1      ← captures ticket start state (time + JSONL snapshot)
  ticket-stop.ps1       ← reads JSONL + git to produce ticket log (ground truth)
  gen-audit-entry.ps1   ← appends script-generated entry to dev-audit.log
reports/      Generated reports (gitignored)
  gate-report.html      ← human-readable HTML report with charts
  agent-performance.log ← individual audit log for performance agent
  agent-security.log    ← individual audit log for security agent
  agent-test.log        ← individual audit log for test agent
  dev-audit.log         ← append-only log (script-generated, not Claude-written)
  ticket-<ID>.log       ← per-ticket time + token report (script-generated)
  .ticket-state.json    ← ephemeral state file while a ticket is active
docs/         Documentation
.claude/
  commands/
    ticket.md           ← /ticket slash command definition
.env.example  Template for required env vars (never commit .env)
```

---

## Environment variables

Never commit real values. Always use `.env` (gitignored) locally and a secrets
manager in CI. Document every required variable in `.env.example`:

```env
# Server
PORT=3000
NODE_ENV=development

# Database
DATABASE_URL=

# Auth
JWT_SECRET=
JWT_EXPIRY=7d

# External APIs
THIRD_PARTY_API_KEY=
```

---

## When something is unclear

See **Engineering philosophy** at the top of this file.
Short version: surface the ambiguity, present tradeoffs, wait for user decision. Never assume.

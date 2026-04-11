# CLAUDE.md — Project Intelligence & Workflow Rules


## Project overview

This is CRUD operations, using nodejs, mongodb
```
Project:  <your-project-name>
Stack:    <e.g. Node.js + Express + PostgreSQL>
Repo:     <git remote URL>
Primary branch: main
```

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

## Pre-push gate — run all three agents in parallel

Before every `git push`, launch three subagents concurrently. All three must pass.
Each agent must record its own action log, token usage, and timing.
If any agent fails, fix the issues and re-run that agent before pushing.

### How to invoke

```
Run the pre-push gate: launch three subagents in parallel —
performance, security, and test — then aggregate results,
including full action logs, token counts, and elapsed time per agent.
```

---

## Observability requirements (mandatory for all agents)

Every agent must capture and report the following at the end of its run.

### 1. Action log

Each discrete step the agent takes must be recorded in order:

```
[AGENT: <name>] [HH:MM:SS] ACTION: <what was done>
[AGENT: <name>] [HH:MM:SS] RESULT: <PASS | FAIL | WARNING> — <detail>
```

Example:
```
[AGENT: security] [10:42:03] ACTION: Run npm audit
[AGENT: security] [10:42:06] RESULT: PASS — 0 high, 0 critical advisories
[AGENT: security] [10:42:06] ACTION: Scan for hardcoded secrets via gitleaks
[AGENT: security] [10:42:08] RESULT: PASS — no secrets detected
[AGENT: security] [10:42:08] ACTION: Check OWASP Top 10 patterns in src/
[AGENT: security] [10:42:11] RESULT: WARNING — possible SQL injection in src/db/query.js:34
```

### 2. Token usage

At the end of each agent run, report tokens consumed across all internal calls:

```
[AGENT: <name>] TOKENS — input: <N>  output: <N>  total: <N>
```

### 3. Execution timing

Record wall-clock time for the full agent run and each major check:

```
[AGENT: <name>] TIMING
  └─ <check name>:    <Xs>
  └─ <check name>:    <Xs>
  └─ Total elapsed:   <Xs>
```

---

## Agent 1 — Performance

**Goal:** Catch regressions and inefficiencies before they reach CI.

Checks to run (log each step as an ACTION):
- Profile all API endpoints or critical code paths for latency hotspots.
- Detect O(n²) or worse loops in business logic.
- Check database queries for missing indexes or N+1 patterns.
- Run a lightweight load test (`autocannon` or `k6`) on key endpoints.
- Flag any function with cyclomatic complexity > 10.

Pass criteria:
- No endpoint p95 latency regression > 20% vs baseline.
- No new O(n²) loops introduced.
- Load test sustains target RPS with error rate < 1%.

Expected observability output:
```
[AGENT: performance] [10:42:03] ACTION: Analyze endpoint latency profiles
[AGENT: performance] [10:42:06] RESULT: PASS — all endpoints within baseline
[AGENT: performance] [10:42:06] ACTION: Scan for nested loops in src/
[AGENT: performance] [10:42:11] RESULT: WARNING — O(n²) loop in src/utils/sort.js:88
[AGENT: performance] [10:42:11] ACTION: Run autocannon load test on /api/orders
[AGENT: performance] [10:42:20] RESULT: PASS — 1,200 RPS, error rate 0.1%
[AGENT: performance] [10:42:20] ACTION: Check cyclomatic complexity
[AGENT: performance] [10:42:22] RESULT: PASS — all functions ≤ 10

[AGENT: performance] TOKENS  — input: 4,210  output: 892  total: 5,102
[AGENT: performance] TIMING
  └─ Latency profiling:    3s
  └─ Loop detection:       5s
  └─ Load test:            12s
  └─ Complexity check:     2s
  └─ Total elapsed:        22s
```

---

## Agent 2 — Security

**Goal:** Prevent vulnerabilities from reaching the branch.

Checks to run (log each step as an ACTION):
- Scan for hardcoded secrets, API keys, or passwords (`gitleaks` or pattern match).
- Run `npm audit` and flag high/critical advisories.
- Check for OWASP Top 10 patterns in changed files.
- Verify no new `eval()`, `exec()`, or `shell=True` usage without approval.
- Confirm all new HTTP endpoints have authentication + authorization guards.
- Check that new dependencies are not abandoned (last commit > 2 years) or typosquatted.

Pass criteria:
- Zero hardcoded secrets.
- No high or critical advisories introduced by this change.
- No OWASP Top 10 violations.

Expected observability output:
```
[AGENT: security] [10:42:03] ACTION: Run gitleaks secret scan
[AGENT: security] [10:42:07] RESULT: PASS — no secrets detected
[AGENT: security] [10:42:07] ACTION: Run npm audit
[AGENT: security] [10:42:13] RESULT: PASS — 0 high, 0 critical advisories
[AGENT: security] [10:42:13] ACTION: Check OWASP Top 10 in changed files
[AGENT: security] [10:42:19] RESULT: FAIL — unparameterized query in src/db/query.js:34
[AGENT: security] [10:42:19] ACTION: Verify auth guards on new endpoints
[AGENT: security] [10:42:22] RESULT: PASS — all new routes protected

[AGENT: security] TOKENS  — input: 5,630  output: 1,140  total: 6,770
[AGENT: security] TIMING
  └─ Secret scan:          4s
  └─ npm audit:            6s
  └─ OWASP check:          9s
  └─ Auth guard check:     3s
  └─ Total elapsed:        22s
```

---

## Agent 3 — Automated tests

**Goal:** Confirm correctness and prevent coverage regression.

Checks to run (log each step as an ACTION):
- Run the full test suite (`npm test` / `pytest` / `cargo test`).
- Generate a coverage report; check line + branch coverage.
- Flag any test deleted or disabled as part of this change.
- Run integration tests if the change touches an API surface or DB schema.
- Run e2e smoke tests if the change touches UI or routing.

Pass criteria:
- All tests green (zero failures, zero errors).
- Line coverage ≥ 80% (or project threshold if higher).
- No tests deleted without an explicit justification comment.

Expected observability output:
```
[AGENT: test] [10:42:03] ACTION: Run full Jest test suite (142 tests)
[AGENT: test] [10:42:11] RESULT: PASS — 142 passed, 0 failed, 0 skipped
[AGENT: test] [10:42:11] ACTION: Generate coverage report
[AGENT: test] [10:42:14] RESULT: PASS — line 84%, branch 81%
[AGENT: test] [10:42:14] ACTION: Check for deleted or disabled tests
[AGENT: test] [10:42:15] RESULT: PASS — no tests removed
[AGENT: test] [10:42:15] ACTION: Run integration tests for changed API routes
[AGENT: test] [10:42:29] RESULT: PASS — 18 integration tests passed

[AGENT: test] TOKENS  — input: 3,980  output: 760  total: 4,740
[AGENT: test] TIMING
  └─ Unit tests:           8s
  └─ Coverage report:      3s
  └─ Deleted test check:   1s
  └─ Integration tests:    14s
  └─ Total elapsed:        26s
```

---

## Aggregator logic

After all three agents complete, the orchestrator collects every agent's log,
token count, and timing, then prints the full gate report.

```
IF performance_pass AND security_pass AND test_pass:
    Print full gate report → proceed to git push
ELSE:
    List every failure with file + line reference
    Fix issues → re-run only the failed agent(s)
    Do NOT push until all agents pass
```

---

## Full gate report format

Print this block after all agents finish (pass or fail):

```
╔══════════════════════════════════════════════════════════════════╗
║                     PRE-PUSH GATE REPORT                         ║
╠══════════════════════════════════════════════════════════════════╣
║  Branch:  feature/<slug>              Commit: <short-sha>        ║
║  Started: HH:MM:SS                    Finished: HH:MM:SS         ║
╠══════════════════════════════════════════════════════════════════╣
║  AGENT          STATUS     TOKENS (in / out / total)   ELAPSED   ║
║  Performance    ✓ PASS     4,210 / 892 / 5,102          22s      ║
║  Security       ✗ FAIL     5,630 / 1,140 / 6,770        22s      ║
║  Tests          ✓ PASS     3,980 / 760 / 4,740           26s     ║
╠══════════════════════════════════════════════════════════════════╣
║  TOTAL TOKENS   13,820 input / 2,792 output / 16,612 total       ║
║  WALL CLOCK     26s  (agents ran in parallel)                     ║
╠══════════════════════════════════════════════════════════════════╣
║  ACTION LOG SUMMARY                                               ║
║  [performance] Latency profiling             PASS                 ║
║  [performance] Loop detection                WARNING src/utils/   ║
║  [performance] Load test /api/orders         PASS                 ║
║  [performance] Complexity check              PASS                 ║
║  [security]    Secret scan                   PASS                 ║
║  [security]    npm audit                     PASS                 ║
║  [security]    OWASP Top 10 check            FAIL  ← see below   ║
║  [security]    Auth guard check              PASS                 ║
║  [test]        Jest suite (142 tests)        PASS                 ║
║  [test]        Coverage report               PASS  84%            ║
║  [test]        Deleted test check            PASS                 ║
║  [test]        Integration tests             PASS                 ║
╠══════════════════════════════════════════════════════════════════╣
║  FAILURES TO FIX                                                  ║
║  [security] FAIL — unparameterized query in src/db/query.js:34   ║
╠══════════════════════════════════════════════════════════════════╣
║  VERDICT:  ✗ BLOCKED — fix failures above before pushing         ║
╚══════════════════════════════════════════════════════════════════╝
```

When all agents pass, verdict line becomes:
```
║  VERDICT:  ✓ CLEAR — pushing to origin/feature/<slug> ...       ║
```

---

## Log file persistence

After every gate run, append the full report to `reports/gate-log.jsonl`
in newline-delimited JSON so runs can be queried and compared over time.

Each line must follow this schema:
```json
{
  "timestamp": "2025-04-11T10:42:31Z",
  "branch": "feature/auth-fix",
  "commit": "a3f91bc",
  "verdict": "BLOCKED",
  "wall_clock_seconds": 26,
  "total_tokens": { "input": 13820, "output": 2792, "total": 16612 },
  "agents": {
    "performance": {
      "status": "pass",
      "elapsed_seconds": 22,
      "tokens": { "input": 4210, "output": 892, "total": 5102 },
      "actions": [
        { "time": "10:42:03", "action": "Analyze endpoint latency profiles", "result": "PASS" },
        { "time": "10:42:06", "action": "Scan for nested loops", "result": "WARNING — src/utils/sort.js:88" },
        { "time": "10:42:11", "action": "Run autocannon load test", "result": "PASS — 1200 RPS" },
        { "time": "10:42:20", "action": "Check cyclomatic complexity", "result": "PASS" }
      ]
    },
    "security": {
      "status": "fail",
      "elapsed_seconds": 22,
      "tokens": { "input": 5630, "output": 1140, "total": 6770 },
      "actions": [
        { "time": "10:42:03", "action": "Run gitleaks secret scan", "result": "PASS" },
        { "time": "10:42:07", "action": "Run npm audit", "result": "PASS" },
        { "time": "10:42:13", "action": "Check OWASP Top 10", "result": "FAIL — src/db/query.js:34" },
        { "time": "10:42:19", "action": "Verify auth guards", "result": "PASS" }
      ]
    },
    "test": {
      "status": "pass",
      "elapsed_seconds": 26,
      "tokens": { "input": 3980, "output": 760, "total": 4740 },
      "actions": [
        { "time": "10:42:03", "action": "Run full Jest suite", "result": "PASS — 142/142" },
        { "time": "10:42:11", "action": "Generate coverage report", "result": "PASS — 84%" },
        { "time": "10:42:14", "action": "Check for deleted tests", "result": "PASS" },
        { "time": "10:42:15", "action": "Run integration tests", "result": "PASS — 18/18" }
      ]
    }
  }
}
```

`reports/gate-log.jsonl` must be **gitignored** (local audit trail only).
Add it to `.gitignore` if not already present.

---

## Permissions Claude Code may use without asking

- Read any file in the repo.
- Run `npm test`, `npm audit`, `npm run lint`, `npm run build`.
- Run `git status`, `git diff`, `git log`.
- Run performance and load-test scripts in `scripts/`.
- Write to `reports/` directory for generated output.

Claude Code must **ask before**:
- Installing new dependencies.
- Deleting files.
- Pushing to any branch.
- Making changes outside the repo root.
- Running any script not listed above.

---

## Folder structure conventions

```
src/          Application source code
tests/        Unit and integration tests
  unit/
  integration/
  e2e/
scripts/      Dev tooling and CI scripts
reports/      Generated reports (gitignored)
  gate-log.jsonl   ← full audit trail of every pre-push run
docs/         Documentation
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

If requirements are ambiguous, ask one focused question before proceeding.
Do not make assumptions that affect architecture, security, or data models.
For everything else, use best judgment and document the decision in a code comment.

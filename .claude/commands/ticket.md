# /ticket — Per-ticket time, token tracker, and JIRA reporter

Track development time and token consumption per JIRA ticket ID.
All metrics are captured by scripts from ground-truth sources — Claude never writes audit data.

## Usage

```
/ticket <TICKET-ID> start    — begin tracking work on this ticket
/ticket <TICKET-ID> stop     — end tracking, write log + audit entry
/ticket <TICKET-ID> push     — post session summary as JIRA comment
/ticket status               — show currently active ticket
```

---

## On /ticket <ID> start

1. Run:
   ```
   powershell -ExecutionPolicy Bypass -File scripts/ticket-start.ps1 -TicketId <ID>
   ```
2. Show output. Remind user to stop the ticket before switching.
3. Do NOT write any timing or token data yourself.

---

## On /ticket <ID> stop

1. Run:
   ```
   powershell -ExecutionPolicy Bypass -File scripts/ticket-stop.ps1 -TicketId <ID>
   ```
2. Show the output and the contents of `reports/ticket-<ID>.log`.
3. Suggest running `/ticket <ID> push` to post the summary to JIRA.

---

## On /ticket <ID> push

Post a structured comment to the JIRA ticket. Steps:

### 1. Read ground-truth data (never estimate)
- Read `reports/ticket-<ID>.log` for time elapsed and token counts.
- If the file doesn't exist, tell the user to run `/ticket <ID> stop` first.

### 2. Fetch JIRA ticket details
Use `mcp__jira__jira_get` with path `/rest/api/3/issue/<ID>` to retrieve:
- Summary (title)
- Description / acceptance criteria
- Current status

### 3. Get commit details
Run:
```
git log --oneline --no-merges <start_commit>..HEAD
```
If start commit is unknown, use: `git log --oneline -10`

### 4. Get test status
Run `npm test -- --passWithNoTests 2>&1` and capture the output summary.
Also read `reports/agent-test.log` if present for the latest gate run results.

### 5. Build acceptance criteria checklist
Parse the JIRA description for acceptance criteria (bullet points, numbered lists,
"Acceptance Criteria" section, or "AC:" items). For each criterion, evaluate whether
it is met based on: test results, git diff, agent-test.log. Mark as:
- ✅ criterion met (tests pass / code implements it)
- ❌ criterion not met (test failing / not implemented)
- ⚠️ criterion partially met or unable to verify

### 6. Format JIRA comment (wiki markup)

```
h2. Dev Session Summary — <TICKET-ID>

h3. ✅ Acceptance Criteria
- (/) <criterion met>
- (x) <criterion not met>
- (!) <criterion partial/unverified>

h3. 📝 Commit Details
|| SHA || Message || Date ||
| <sha> | <message> | <date> |

h3. 🧪 Test Status
*<N>/<total> passed*
<failing test names if any>
Coverage: <line>% line / <branch>% branch

h3. ⏱ Session Metrics
|| Metric || Value ||
| Time spent | <elapsed from ticket log> |
| Total tokens | <from ticket log — API transcript, not estimated> |
| Input tokens | <from ticket log> |
| Output tokens | <from ticket log> |

_Source: Claude Code JSONL transcript (ground truth). Not estimated._
```

### 7. Post to JIRA
Use `mcp__jira__jira_post` with:
- Path: `/rest/api/2/issue/<TICKET-ID>/comment`
- Body: `{ "body": "<formatted wiki markup>" }`

Confirm success and show the comment URL if returned.

---

## On /ticket status

Run:
```powershell
powershell -ExecutionPolicy Bypass -Command "if (Test-Path 'reports/.ticket-state.json') { $s = Get-Content 'reports/.ticket-state.json' | ConvertFrom-Json; Write-Host \"Active ticket: $($s.ticket_id) | Started: $($s.start_time_ist) IST | Branch: $($s.branch)\" } else { Write-Host 'No active ticket.' }"
```

---

## Rules

- Never generate or estimate token counts — read only from `reports/ticket-<ID>.log`.
- Never write to `reports/dev-audit.log` directly — use `scripts/gen-audit-entry.ps1`.
- Stop the current ticket before starting a new one (one active ticket at a time per session).
- Always include the "Source: JSONL transcript (ground truth)" line in JIRA comments.

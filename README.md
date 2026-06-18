Feature delivery orchaestrator agent.

Task assignment
1. Start with a constrained ticket intake stage instead of allowing Claude to pick any random work item. Smaller tickets/bugs/UI fixes. NO security/infra/data-migration.
2. Claude picks ticket, move status to "in progress" after validating acceptance criteria(Check if ambiguities)
3. If ambiguities, missing dependency, repeated test failure updating status Blocked, updating jira ticket comment with status and details.

Planning
Store team rules in Claude.md - architecture, coding standards, review criteria, forbidden actions.

Developement
1. Claude creates branch feature/ENG-123-short-name, updates ticket to “In Progress,” and starts implementation.
2. Claude updates file only after user approves.
3. Write/update unit test cases.

CI gate and release:
1. Claude runs local checks: lint, unit tests, type checks, contract tests if present.
2. Developer reviews/approves changes.
3. Claude commits changes, pushes branch, opens PR, and includes implementation notes and test evidence, updates JIRA ticket with commit it, acceptance criteria checklist and test reports.
4. CI runs full verification; if it fails, Claude can retry within limits, otherwise it posts a failure summary.
5. On success, Jira moves to “In Review”; after human approval and merge, ticket moves to “Done.”







Prompt contract
Your orchestrator prompt should be rigid, not open-ended.

Example structure:

Read Jira ticket ENG-123.

Validate acceptance criteria and list ambiguities.

If ambiguous, comment on Jira and stop.

If valid, create branch feature/ENG-123-*.

Implement only files required for this ticket.

Run npm test, npm run lint, npm run typecheck.

If any check fails, attempt fixes up to 2 times, then stop.

Push branch, open PR with summary, risk notes, and test evidence.

Transition Jira to “In Review” only after PR creation and passing baseline CI.

Never merge to main. Never alter secrets, infra, migrations, or billing code unless explicitly allowed.




## Jira MCP Integration

### Config file
`C:\Users\shefa\.claude.json` (user-level, not committed to repo)

### Setup command
```bash
claude mcp add --transport stdio jira \
  --env ATLASSIAN_SITE_NAME=makkerabhinav \
  --env ATLASSIAN_USER_EMAIL=makker.abhinav@gmail.com \
  --env ATLASSIAN_API_TOKEN=<your-api-token> \
  -- npx -y @aashari/mcp-server-atlassian-jira
```

### Config location
Stored in `~/.claude.json` under `projects.<repo-path>.mcpServers.jira`. Never commit API tokens — regenerate at id.atlassian.com/manage-profile/security/api-tokens.

### Reload after setup
`Ctrl+Shift+P` → `Developer: Reload Window`

### Package
`@aashari/mcp-server-atlassian-jira` v3.3.0 (used over `mcp-atlassian` which has an ESM bug)
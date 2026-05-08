# Fires after mcp__jira__jira_post. If the call targeted a SCRUM ticket
# comment or transition, auto-runs ticket-stop.ps1 to finalise the report.

$raw = [Console]::In.ReadToEnd()
try { $payload = $raw | ConvertFrom-Json } catch { exit 0 }

# Only act on jira_post calls
if ($payload.tool_name -ne "mcp__jira__jira_post") { exit 0 }

$path = $payload.tool_input.path
if (-not $path) { exit 0 }

# Match /rest/api/3/issue/SCRUM-7/comment or /transitions
if (-not ($path -match '/issue/(SCRUM-\d+)/(comment|transitions)')) { exit 0 }
$ticketId = $matches[1]

# Only stop if this ticket is the active one
$repoRoot  = Join-Path $PSScriptRoot "..\.."
$statePath = Join-Path $repoRoot "reports\.ticket-state.json"
if (-not (Test-Path $statePath)) { exit 0 }

$state = Get-Content $statePath | ConvertFrom-Json
if ($state.ticket_id -ne $ticketId) { exit 0 }

# Run ticket-stop
$stopScript = Join-Path $repoRoot "scripts\ticket-stop.ps1"
if (-not (Test-Path $stopScript)) { exit 0 }

Push-Location $repoRoot
powershell -ExecutionPolicy Bypass -File $stopScript -TicketId $ticketId
Pop-Location

exit 0

# Auto-starts ticket tracking when user mentions a JIRA ticket ID.
# Fires on every UserPromptSubmit. Skips if a ticket is already active.

$raw = [Console]::In.ReadToEnd()
try { $payload = $raw | ConvertFrom-Json } catch { exit 0 }

$prompt = $payload.prompt
if (-not $prompt) { exit 0 }

# Extract first SCRUM-N reference from the user message
if (-not ($prompt -match 'SCRUM-(\d+)')) { exit 0 }
$ticketId = "SCRUM-$($matches[1])"

# Skip if a ticket is already active (avoids overwriting an in-progress session)
$statePath = Join-Path $PSScriptRoot "..\..\reports\.ticket-state.json"
if (Test-Path $statePath) {
    $existing = Get-Content $statePath | ConvertFrom-Json
    if ($existing.ticket_id -eq $ticketId) { exit 0 }
}

# Run ticket-start from the repo root
$repoRoot   = Join-Path $PSScriptRoot "..\..\"
$startScript = Join-Path $repoRoot "scripts\ticket-start.ps1"
if (-not (Test-Path $startScript)) { exit 0 }

Push-Location $repoRoot
powershell -ExecutionPolicy Bypass -File $startScript -TicketId $ticketId | Out-Null
Pop-Location

$out = [ordered]@{
    hookSpecificOutput = [ordered]@{
        hookEventName     = "UserPromptSubmit"
        sessionTitle      = "$ticketId"
        additionalContext = "Ticket tracking auto-started for $ticketId (reports/.ticket-state.json)"
    }
}
Write-Output ($out | ConvertTo-Json -Depth 5)
exit 0

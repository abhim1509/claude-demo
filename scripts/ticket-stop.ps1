param(
    [Parameter(Mandatory=$true)][string]$TicketId
)

$statePath = "reports/.ticket-state.json"
if (-not (Test-Path $statePath)) {
    Write-Error "No active ticket state found. Run ticket-start.ps1 first."
    exit 1
}

$state = Get-Content $statePath | ConvertFrom-Json

if ($state.ticket_id -ne $TicketId) {
    Write-Error "Active ticket is '$($state.ticket_id)', not '$TicketId'. Stop the correct ticket first."
    exit 1
}

$endTimeIst = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
$startDt    = [DateTime]::Parse($state.start_time_ist)
$endDt      = [DateTime]::Now
$elapsed    = $endDt - $startDt
$elapsedStr = "{0}h {1}m {2}s" -f [int]$elapsed.TotalHours, $elapsed.Minutes, $elapsed.Seconds

# Token counting from JSONL transcripts
$transcriptDir = "$env:USERPROFILE\.claude\projects\c--Users-shefa-OneDrive-Documents-Abhinav-claude-demo"

$sessionInput         = 0
$sessionCacheCreate   = 0
$sessionCacheRead     = 0
$sessionOutput        = 0

# Build lookup: path -> snapshot line count
$snapshotMap = @{}
foreach ($snap in $state.jsonl_snapshots) {
    $snapshotMap[$snap.path] = $snap.lines
}

# All current JSONL files
$allJsonl = Get-ChildItem $transcriptDir -Filter "*.jsonl" -Recurse

foreach ($file in $allJsonl) {
    $startLine = if ($snapshotMap.ContainsKey($file.FullName)) { $snapshotMap[$file.FullName] } else { 0 }
    $lines = Get-Content $file.FullName -ErrorAction SilentlyContinue
    if (-not $lines) { continue }

    $newLines = $lines | Select-Object -Skip $startLine
    foreach ($line in $newLines) {
        try {
            $entry = $line | ConvertFrom-Json -ErrorAction SilentlyContinue
            $usage = $entry.message.usage
            if ($usage) {
                $sessionInput       += if ($usage.input_tokens)                { [int]$usage.input_tokens }                else { 0 }
                $sessionCacheCreate += if ($usage.cache_creation_input_tokens)  { [int]$usage.cache_creation_input_tokens }  else { 0 }
                $sessionCacheRead   += if ($usage.cache_read_input_tokens)      { [int]$usage.cache_read_input_tokens }      else { 0 }
                $sessionOutput      += if ($usage.output_tokens)                { [int]$usage.output_tokens }                else { 0 }
            }
        } catch {}
    }
}

# Gate agent tokens (read from existing agent logs if present)
$gateInput  = 0
$gateOutput = 0
foreach ($agentLog in @("reports/agent-performance.log", "reports/agent-security.log", "reports/agent-test.log")) {
    if (Test-Path $agentLog) {
        $tokenLine = Get-Content $agentLog | Select-String "TOKENS" | Select-Object -Last 1
        if ($tokenLine -match "input:\s*([\d,]+)\s+output:\s*([\d,]+)") {
            $gateInput  += [int]($matches[1] -replace ",", "")
            $gateOutput += [int]($matches[2] -replace ",", "")
        }
    }
}

$totalInput  = $sessionInput + $sessionCacheCreate + $sessionCacheRead + $gateInput
$totalOutput = $sessionOutput + $gateOutput
$totalAll    = $totalInput + $totalOutput

# Git data
$endCommit    = git rev-parse --short HEAD 2>$null
$changedFiles = git diff --name-status "$($state.start_commit)" HEAD 2>$null
if (-not $changedFiles) { $changedFiles = "(no commits since ticket started)" }

$formattedFiles = ($changedFiles -split "`n") | ForEach-Object {
    if     ($_ -match "^A\s+(.+)") { "  + $($matches[1])" }
    elseif ($_ -match "^M\s+(.+)") { "  ~ $($matches[1])" }
    elseif ($_ -match "^D\s+(.+)") { "  - $($matches[1])" }
    elseif ($_ -match "^R\S*\s+\S+\s+(.+)") { "  > $($matches[1])" }
    elseif ($_.Trim()) { "  ? $_" }
} | Where-Object { $_ }

# Write ticket log
$logLines = @(
    "--------------------------------------------------------------------",
    "[TICKET LOG] $TicketId",
    "--------------------------------------------------------------------",
    "Started  : $($state.start_time_ist) IST",
    "Stopped  : $endTimeIst IST",
    "Elapsed  : $elapsedStr",
    "Branch   : $($state.branch)",
    "Commits  : $($state.start_commit) -> $endCommit",
    "",
    "TOKEN USAGE  (source: API transcript JSONL - not estimated)",
    "  Session input tokens          : $sessionInput",
    "  Session cache-create tokens   : $sessionCacheCreate",
    "  Session cache-read tokens     : $sessionCacheRead",
    "  Session output tokens         : $sessionOutput",
    "  Gate agent input tokens       : $gateInput",
    "  Gate agent output tokens      : $gateOutput",
    "  -----------------------------------------",
    "  TOTAL input (all types)       : $totalInput",
    "  TOTAL output                  : $totalOutput",
    "  GRAND TOTAL                   : $totalAll",
    "",
    "CHANGED FILES  (source: git diff $($state.start_commit)..HEAD)"
) + $formattedFiles + @(
    "--------------------------------------------------------------------"
)

$logPath = "reports/ticket-$TicketId.log"
$logLines | Set-Content $logPath -Encoding utf8

# Append to dev-audit.log
$auditLines = @(
    "",
    "--------------------------------------------------------------------",
    "[TICKET CLOSED] $endTimeIst IST",
    "Ticket   : $TicketId",
    "Branch   : $($state.branch)",
    "Commits  : $($state.start_commit) -> $endCommit",
    "Elapsed  : $elapsedStr",
    "Tokens   : $totalInput input / $totalOutput output / $totalAll total",
    "Source   : JSONL transcript (ground truth) + git diff",
    "Log      : $logPath",
    "--------------------------------------------------------------------"
)
Add-Content "reports/dev-audit.log" ($auditLines -join "`n") -Encoding utf8

# Cleanup
Remove-Item $statePath -Force

Write-Host ""
Write-Host "[TICKET STOP] $TicketId"
Write-Host "  Elapsed : $elapsedStr"
Write-Host "  Tokens  : $totalAll total  ($totalInput in / $totalOutput out)"
Write-Host "  Log     : $logPath"
Write-Host ""

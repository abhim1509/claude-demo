param(
    [Parameter(Mandatory=$true)][string]$TicketId
)

$transcriptDir = "$env:USERPROFILE\.claude\projects\c--Users-shefa-OneDrive-Documents-Abhinav-claude-demo"

# Snapshot every JSONL file and its current line count
$snapshots = @()
Get-ChildItem $transcriptDir -Filter "*.jsonl" -Recurse | ForEach-Object {
    $count = (Get-Content $_.FullName -ErrorAction SilentlyContinue | Measure-Object -Line).Lines
    $snapshots += @{ path = $_.FullName; lines = $count }
}

$startTimeIst = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
$startTimeUtc = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
$branch       = git rev-parse --abbrev-ref HEAD 2>$null
$commit       = git rev-parse --short HEAD 2>$null

$state = [ordered]@{
    ticket_id      = $TicketId
    start_time_ist = $startTimeIst
    start_time_utc = $startTimeUtc
    branch         = $branch
    start_commit   = $commit
    jsonl_snapshots = $snapshots
}

if (-not (Test-Path "reports")) { New-Item -ItemType Directory -Path "reports" | Out-Null }
$state | ConvertTo-Json -Depth 5 | Set-Content "reports/.ticket-state.json" -Encoding utf8

Write-Host ""
Write-Host "[TICKET START] $TicketId"
Write-Host "  Time    : $startTimeIst IST"
Write-Host "  Branch  : $branch  ($commit)"
Write-Host "  Watching: $($snapshots.Count) JSONL transcript file(s)"
Write-Host "  State   : reports/.ticket-state.json"
Write-Host ""

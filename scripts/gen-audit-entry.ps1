param(
    [Parameter(Mandatory=$true)]
    [ValidateSet("feat","fix","refactor","test","chore","security","perf","docs")]
    [string]$Type,

    [string]$Summary = ""
)

$timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
$branch    = git rev-parse --abbrev-ref HEAD 2>$null
$commit    = git rev-parse --short HEAD 2>$null

# Use commit subject if no summary given
if (-not $Summary) {
    $Summary = git log -1 --pretty=%s 2>$null
}

# Changed files vs previous commit (ground truth from git)
$rawDiff = git diff --name-status HEAD~1 HEAD 2>$null
if (-not $rawDiff) {
    $rawDiff = git diff --name-status HEAD 2>$null
}

$fileLines = ($rawDiff -split "`n") | ForEach-Object {
    if     ($_ -match "^A\s+(.+)") { "  + $($matches[1])   <- created" }
    elseif ($_ -match "^M\s+(.+)") { "  ~ $($matches[1])   <- modified" }
    elseif ($_ -match "^D\s+(.+)") { "  - $($matches[1])   <- deleted" }
    elseif ($_ -match "^R\S*\s+\S+\s+(.+)") { "  > $($matches[1])   <- renamed" }
    elseif ($_.Trim()) { "  ? $_" }
} | Where-Object { $_ }

if (-not $fileLines) { $fileLines = @("  (no file diff available)") }

$entry = @(
    "",
    "--------------------------------------------------------------------",
    "[DEV AUDIT] $timestamp IST",
    "Type    : $Type",
    "Summary : $Summary",
    "Branch  : $branch",
    "Commit  : $commit",
    "Source  : git log + git diff (ground truth - not Claude-generated)",
    "--------------------------------------------------------------------",
    "Files changed:"
) + $fileLines + @(
    "--------------------------------------------------------------------"
)

if (-not (Test-Path "reports")) { New-Item -ItemType Directory -Path "reports" | Out-Null }
Add-Content "reports/dev-audit.log" ($entry -join "`n") -Encoding utf8

Write-Host "[AUDIT] Entry written - $Type`: $Summary  ($commit on $branch)"

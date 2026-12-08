<#
.SYNOPSIS
    Automatic 20-minute Git checkpoint script for MediSlot examination repository.
.DESCRIPTION
    Continuously monitors the repository every 1200 seconds (20 minutes).
    If tracked or untracked non-ignored changes exist, stages project files,
    creates a meaningful timestamped commit, and pushes to the configured origin branch.
    Stop safely anytime with Ctrl+C.
#>

$IntervalSeconds = 1200
$RepoRoot = Split-Path -Parent $PSScriptRoot

function Get-MeaningfulCommitMessage {
    param([string[]]$StatusLines)

    $joined = $StatusLines -join "`n"
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"

    if ($joined -match "backend[/\\]controllers[/\\]auth|backend[/\\]middleware[/\\](authGuard|authorize)") {
        return "feat(auth): update JWT authentication and authorization [$timestamp]"
    }
    elseif ($joined -match "backend[/\\]models|backend[/\\]scripts[/\\]seedDoctors|backend[/\\]config[/\\]db") {
        return "feat(database): update Mongoose schemas and seed setup [$timestamp]"
    }
    elseif ($joined -match "backend[/\\]events|backend[/\\]listeners") {
        return "feat(events): update asynchronous reminder listener [$timestamp]"
    }
    elseif ($joined -match "backend[/\\]controllers[/\\]doctor") {
        return "feat(performance): update doctor caching and availability [$timestamp]"
    }
    elseif ($joined -match "backend[/\\]") {
        return "feat(backend): update Express REST APIs and booking logic [$timestamp]"
    }
    elseif ($joined -match "frontend[/\\]src[/\\]pages[/\\]BookAppointmentPage") {
        return "feat(frontend): update appointment booking page [$timestamp]"
    }
    elseif ($joined -match "frontend[/\\]") {
        return "feat(frontend): update React UI and API integration [$timestamp]"
    }
    elseif ($joined -match "README\.md|\.env\.example") {
        return "docs: update project setup and examination analysis [$timestamp]"
    }
    else {
        return "chore: checkpoint project updates [$timestamp]"
    }
}

Set-Location $RepoRoot
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host " MediSlot Auto-Commit Checkpoint Service Started" -ForegroundColor Cyan
Write-Host " Repository: $RepoRoot" -ForegroundColor Gray
Write-Host " Interval  : $IntervalSeconds seconds (20 minutes)" -ForegroundColor Gray
Write-Host " Press Ctrl+C to stop safely." -ForegroundColor Yellow
Write-Host "==================================================" -ForegroundColor Cyan

while ($true) {
    try {
        $branch = (git rev-parse --abbrev-ref HEAD 2>$null).Trim()
        if (-not $branch) {
            Write-Warning "[$(Get-Date -Format 'HH:mm:ss')] Unable to detect current Git branch. Retrying next cycle."
        }
        else {
            $changes = git status --porcelain
            if (-not $changes) {
                Write-Host "[$(Get-Date -Format 'HH:mm:ss')] No project changes detected. Skipping empty commit." -ForegroundColor DarkGray
            }
            else {
                # Stage all non-ignored project files and ensure .env is never staged
                git add -A
                git reset -q HEAD -- .env frontend/.env backend/.env 2>$null

                $staged = git diff --cached --name-only
                if (-not $staged) {
                    Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Only ignored/secret files changed. Nothing committed." -ForegroundColor DarkGray
                }
                else {
                    $commitMsg = Get-MeaningfulCommitMessage -StatusLines $changes
                    git commit -m "$commitMsg"
                    if ($LASTEXITCODE -ne 0) {
                        Write-Warning "[$(Get-Date -Format 'HH:mm:ss')] git commit failed. Will retry next cycle."
                    }
                    else {
                        $sha = (git rev-parse --short HEAD).Trim()
                        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Committed [$sha]: $commitMsg" -ForegroundColor Green

                        git push origin $branch
                        if ($LASTEXITCODE -eq 0) {
                            Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Pushed commit [$sha] to origin/$branch." -ForegroundColor Green
                        }
                        else {
                            Write-Warning "[$(Get-Date -Format 'HH:mm:ss')] Push to origin/$branch failed. Local commit [$sha] is preserved (no force push)."
                        }
                    }
                }
            }
        }
    }
    catch {
        Write-Warning "[$(Get-Date -Format 'HH:mm:ss')] Recoverable error: $($_.Exception.Message)"
    }

    Start-Sleep -Seconds $IntervalSeconds
}

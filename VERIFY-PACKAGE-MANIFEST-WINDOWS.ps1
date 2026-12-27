$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Manifest = Join-Path $Root 'SOURCE-MANIFEST-SHA256.txt'

if (-not (Test-Path $Manifest)) {
    Write-Host '[ERROR] SOURCE-MANIFEST-SHA256.txt is missing.' -ForegroundColor Red
    exit 1
}

$missing = 0
$mismatch = 0
$count = 0

Get-Content -LiteralPath $Manifest -Encoding UTF8 | ForEach-Object {
    $line = $_
    if ([string]::IsNullOrWhiteSpace($line)) { return }
    if ($line.Length -lt 67) { return }
    $expected = $line.Substring(0,64).ToLowerInvariant()
    $relative = $line.Substring(66).Trim()
    $full = Join-Path $Root ($relative -replace '/', '\')
    $count++
    if (-not (Test-Path -LiteralPath $full -PathType Leaf)) {
        Write-Host "[MISSING] $relative" -ForegroundColor Red
        $missing++
        return
    }
    $actual = (Get-FileHash -Algorithm SHA256 -LiteralPath $full).Hash.ToLowerInvariant()
    if ($actual -ne $expected) {
        Write-Host "[CHANGED] $relative" -ForegroundColor Yellow
        $mismatch++
    }
}

Write-Host "Checked $count package files. Missing=$missing Changed=$mismatch"
if ($missing -gt 0 -or $mismatch -gt 0) {
    Write-Host 'Package manifest verification FAILED.' -ForegroundColor Red
    exit 1
}
Write-Host 'Package manifest verification PASSED.' -ForegroundColor Green
exit 0

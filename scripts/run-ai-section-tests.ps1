param([Parameter(Mandatory=$true)][string]$InstanceDirectory, [string]$ReviewSnapshot)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Security
$dir = (Resolve-Path -LiteralPath $InstanceDirectory).Path
$base = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../storage/app/private')).Path
if ((Split-Path $dir -Parent) -ne $base -or (Split-Path $dir -Leaf) -notmatch '^draft-backend-test-[a-f0-9]{32}$') {
    throw 'An explicit isolated draft test instance is required.'
}
$bytes = [Security.Cryptography.ProtectedData]::Unprotect(
    [IO.File]::ReadAllBytes((Join-Path $dir 'credentials.dpapi')), $null,
    [Security.Cryptography.DataProtectionScope]::CurrentUser)
$server = $null; $started = $false; $seeded = $false; $result = 1
$suffix = 'section-run-'+[guid]::NewGuid().ToString('N')
$storage = Join-Path $dir $suffix
Push-Location (Join-Path $PSScriptRoot '..')
try {
    $credentials = [Text.Encoding]::UTF8.GetString($bytes) | ConvertFrom-Json
    $env:DRAFT_TEST_DIR = $dir; $env:DRAFT_TEST_PASSWORD = $credentials.test
    $env:SECTION_TEST_SIMULATION = '1'; $env:DRAFT_SECTION_STORAGE = $suffix
    if ($ReviewSnapshot) { $env:UIG_EDITOR_REVIEW_SNAPSHOT = (Resolve-Path -LiteralPath $ReviewSnapshot).Path }
    $env:DRAFT_BROWSER_TOKEN = [guid]::NewGuid().ToString('N')
    $env:DRAFT_BROWSER_USER = 'USR-BROWSER-'+[guid]::NewGuid().ToString('N').Substring(0,12)
    & ./scripts/manage-multiple-draft-test-instance.ps1 -Action start -InstanceDirectory $dir
    if ($LASTEXITCODE -ne 0) { throw 'Isolated startup failed.' }
    $started = $true
    foreach ($sub in @('app','framework/sessions','framework/views','framework/cache/data','logs')) {
        New-Item -ItemType Directory -Force -Path (Join-Path $storage $sub) | Out-Null
    }
    & php tests/browser/ai-section-seed.php
    if ($LASTEXITCODE -ne 0) { throw 'Fixture setup failed.' }
    $seeded = $true
    $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback,0)
    $listener.Start(); $port = $listener.LocalEndpoint.Port; $listener.Stop()
    $env:DRAFT_BROWSER_URL = "http://127.0.0.1:$port"
    $server = Start-Process -FilePath (Get-Command php).Source -WindowStyle Hidden -PassThru -ArgumentList @(
        '-S',"127.0.0.1:$port",'-t','public','tests/browser/draft-router.php'
    ) -RedirectStandardOutput (Join-Path $storage 'server.out.log') -RedirectStandardError (Join-Path $storage 'server.err.log')
    Start-Sleep -Seconds 2
    if ($ReviewSnapshot) { & node tests/browser/ai-snapshot-review.cjs }
    else { & node tests/browser/ai-section-integration.cjs }
    $result = $LASTEXITCODE
    if ($result -ne 0) {
        Get-Content (Join-Path $storage 'server.err.log') | Select-String 'Section test router:' | ForEach-Object { $_.Line }
    }
} finally {
    if ($server -and !$server.HasExited) { Stop-Process -Id $server.Id }
    if ($seeded) {
        & php tests/browser/ai-section-seed.php cleanup
        if ($LASTEXITCODE -ne 0) { Write-Output 'Synthetic cleanup failed.'; $result = 1 }
    }
    if ($started) { & ./scripts/manage-multiple-draft-test-instance.ps1 -Action stop -InstanceDirectory $dir }
    [Array]::Clear($bytes,0,$bytes.Length)
    Remove-Item Env:DRAFT_TEST_DIR,Env:DRAFT_TEST_PASSWORD,Env:SECTION_TEST_SIMULATION,Env:DRAFT_SECTION_STORAGE,Env:DRAFT_BROWSER_TOKEN,Env:DRAFT_BROWSER_USER,Env:DRAFT_BROWSER_URL,Env:UIG_EDITOR_REVIEW_SNAPSHOT -ErrorAction SilentlyContinue
    $credentials = $null
    if (Test-Path -LiteralPath $storage) {
        $resolved = (Resolve-Path -LiteralPath $storage).Path
        if ((Split-Path $resolved -Parent) -eq $dir -and (Split-Path $resolved -Leaf) -match '^section-run-[a-f0-9]{32}$') {
            Remove-Item -LiteralPath $resolved -Recurse -Force -ErrorAction SilentlyContinue
        }
    }
    Pop-Location
}
exit $result

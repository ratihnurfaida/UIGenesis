param([Parameter(Mandatory=$true)][string]$InstanceDirectory, [switch]$Dashboard, [switch]$Final, [switch]$Lifecycle)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Security
$dir = (Resolve-Path -LiteralPath $InstanceDirectory).Path
$base = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../storage/app/private')).Path
if ((Split-Path $dir -Parent) -ne $base -or (Split-Path $dir -Leaf) -notmatch '^draft-backend-test-[a-f0-9]{32}$') {
    throw 'An isolated draft test instance is required.'
}
$bytes = [Security.Cryptography.ProtectedData]::Unprotect(
    [IO.File]::ReadAllBytes((Join-Path $dir 'credentials.dpapi')), $null,
    [Security.Cryptography.DataProtectionScope]::CurrentUser)
$server = $null
$started = $false
$result = 1
Push-Location (Join-Path $PSScriptRoot '..')
try {
    $credentials = [Text.Encoding]::UTF8.GetString($bytes) | ConvertFrom-Json
    & ./scripts/manage-multiple-draft-test-instance.ps1 -Action start -InstanceDirectory $dir
    if ($LASTEXITCODE -ne 0) { throw 'Cannot start isolated MySQL.' }
    $started = $true
    $env:DRAFT_TEST_DIR = $dir
    $env:DRAFT_TEST_PASSWORD = $credentials.test
    $env:DRAFT_BROWSER_TOKEN = [guid]::NewGuid().ToString('N')
    $env:DRAFT_BROWSER_USER = 'USR-BROWSER-' + [guid]::NewGuid().ToString('N').Substring(0,12)
    $env:DRAFT_BROWSER_PROFILE = Join-Path $dir ('browser-profile-' + [guid]::NewGuid().ToString('N'))
    if ($Final) {
        $env:DRAFT_BROWSER_PHASE = 'final'
        $env:DRAFT_BROWSER_SHOTS = Join-Path $PSScriptRoot '../docs/project-draft-implementation/final-testing/screenshots'
    } elseif ($Lifecycle) {
        $env:DRAFT_BROWSER_PHASE = 'lifecycle'
        $env:DRAFT_BROWSER_SHOTS = Join-Path $dir 'lifecycle-screenshots'
    } elseif ($Dashboard) { $env:DRAFT_BROWSER_PHASE = 'dashboard' }
    else { $env:DRAFT_BROWSER_SHOTS = Join-Path $dir 'regression-screenshots' }
    foreach ($sub in @('app','framework/sessions','framework/views','framework/cache/data','logs')) {
        New-Item -ItemType Directory -Force -Path (Join-Path $dir ('browser-storage/' + $sub)) | Out-Null
    }
    & php tests/browser/seed-draft-browser.php
    if ($LASTEXITCODE -ne 0) { throw 'Cannot seed isolated browser account.' }
    $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
    $listener.Start(); $port = $listener.LocalEndpoint.Port; $listener.Stop()
    $env:DRAFT_BROWSER_URL = "http://127.0.0.1:$port"
    $php = (Get-Command php).Source
    $server = Start-Process -FilePath $php -WindowStyle Hidden -PassThru -ArgumentList @(
        '-S', "127.0.0.1:$port", '-t', 'public', 'tests/browser/draft-router.php'
    ) -RedirectStandardOutput (Join-Path $dir 'browser-server.out.log') -RedirectStandardError (Join-Path $dir 'browser-server.err.log')
    $ready = $false
    for ($i=0; $i -lt 40; $i++) {
        Start-Sleep -Milliseconds 250
        $client = [Net.Sockets.TcpClient]::new()
        try { $client.Connect('127.0.0.1', $port); $ready = $true } catch {} finally { $client.Dispose() }
        if ($ready) { break }
    }
    if (-not $ready) { throw 'Isolated PHP server did not start.' }
    & node tests/browser/draft-browser.cjs
    $result = $LASTEXITCODE
} finally {
    if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id }
    if ($started) { & ./scripts/manage-multiple-draft-test-instance.ps1 -Action stop -InstanceDirectory $dir }
    [Array]::Clear($bytes,0,$bytes.Length)
    Remove-Item Env:DRAFT_TEST_DIR,Env:DRAFT_TEST_PASSWORD,Env:DRAFT_BROWSER_TOKEN,Env:DRAFT_BROWSER_USER,Env:DRAFT_BROWSER_PROFILE,Env:DRAFT_BROWSER_URL,Env:DRAFT_BROWSER_PHASE,Env:DRAFT_BROWSER_SHOTS -ErrorAction SilentlyContinue
    $credentials = $null
    Pop-Location
}
exit $result

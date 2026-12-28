param([Parameter(Mandatory=$true)][string]$InstanceDirectory)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Security
$dir = (Resolve-Path -LiteralPath $InstanceDirectory).Path
$base = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../storage/app/private')).Path
if ((Split-Path $dir -Parent) -ne $base -or (Split-Path $dir -Leaf) -notmatch '^draft-backend-test-[a-f0-9]{32}$') {
    throw 'An explicit isolated instance is required.'
}
$instance = Get-Content -Raw -LiteralPath (Join-Path $dir 'instance.json') | ConvertFrom-Json
$port = [int] $instance.port
if ($port -lt 1024 -or $port -eq 3306) { throw 'Invalid isolated port.' }
$client = [Net.Sockets.TcpClient]::new()
try { $client.Connect('127.0.0.1', $port); $wasRunning = $true } catch { $wasRunning = $false } finally { $client.Dispose() }
$bytes = [Security.Cryptography.ProtectedData]::Unprotect(
    [IO.File]::ReadAllBytes((Join-Path $dir 'credentials.dpapi')), $null,
    [Security.Cryptography.DataProtectionScope]::CurrentUser)
Push-Location (Join-Path $PSScriptRoot '..')
try {
    & ./scripts/manage-multiple-draft-test-instance.ps1 -Action start -InstanceDirectory $dir
    if ($LASTEXITCODE -ne 0) { throw 'Isolated instance verification failed.' }
    $env:QUOTA_TEST_INSTANCE = $dir
    $env:QUOTA_TEST_ROOT = ([Text.Encoding]::UTF8.GetString($bytes) | ConvertFrom-Json).root
    & php tests/quota-9b-mysql.php
    $result = $LASTEXITCODE
} finally {
    Remove-Item Env:QUOTA_TEST_INSTANCE,Env:QUOTA_TEST_ROOT,Env:QUOTA_TEST_DB,Env:QUOTA_TEST_USER,Env:QUOTA_TEST_PASSWORD -ErrorAction SilentlyContinue
    [Array]::Clear($bytes, 0, $bytes.Length)
    if (!$wasRunning) { & ./scripts/manage-multiple-draft-test-instance.ps1 -Action stop -InstanceDirectory $dir }
    Pop-Location
}
exit $result

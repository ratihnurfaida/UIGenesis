param([Parameter(Mandatory=$true)][string]$InstanceDirectory)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Security
$dir = (Resolve-Path -LiteralPath $InstanceDirectory).Path
$base = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../storage/app/private')).Path
if ((Split-Path $dir -Parent) -ne $base -or (Split-Path $dir -Leaf) -notmatch '^draft-backend-test-[a-f0-9]{32}$') {
    throw 'An explicit isolated instance is required.'
}
$port = [int](Get-Content -Raw -LiteralPath (Join-Path $dir 'instance.json') | ConvertFrom-Json).port
if ($port -lt 1024 -or $port -eq 3306) { throw 'Invalid isolated port.' }
$client = [Net.Sockets.TcpClient]::new()
try { $client.Connect('127.0.0.1', $port); $wasRunning = $true } catch { $wasRunning = $false } finally { $client.Dispose() }
$bytes = [Security.Cryptography.ProtectedData]::Unprotect(
    [IO.File]::ReadAllBytes((Join-Path $dir 'credentials.dpapi')), $null,
    [Security.Cryptography.DataProtectionScope]::CurrentUser)
$name = 'openverse-run-'+[guid]::NewGuid().ToString('N')
$scratch = Join-Path $dir $name
Push-Location (Join-Path $PSScriptRoot '..')
try {
    & ./scripts/manage-multiple-draft-test-instance.ps1 -Action start -InstanceDirectory $dir
    if ($LASTEXITCODE -ne 0) { throw 'Isolated startup failed.' }
    New-Item -ItemType Directory -Path $scratch | Out-Null
    $env:QUOTA_TEST_INSTANCE = $dir
    $env:QUOTA_TEST_ROOT = ([Text.Encoding]::UTF8.GetString($bytes) | ConvertFrom-Json).root
    $env:OPENVERSE_TEST_SCRATCH = $scratch
    & php tests/openverse-mysql.php
    $result = $LASTEXITCODE
} finally {
    Remove-Item Env:QUOTA_TEST_INSTANCE,Env:QUOTA_TEST_ROOT,Env:OPENVERSE_TEST_SCRATCH -ErrorAction SilentlyContinue
    [Array]::Clear($bytes, 0, $bytes.Length)
    if (!$wasRunning) { & ./scripts/manage-multiple-draft-test-instance.ps1 -Action stop -InstanceDirectory $dir }
    if (Test-Path -LiteralPath $scratch) {
        $resolved = (Resolve-Path -LiteralPath $scratch).Path
        if ((Split-Path $resolved -Parent) -eq $dir -and (Split-Path $resolved -Leaf) -match '^openverse-run-[a-f0-9]{32}$') {
            [IO.Directory]::Delete(('\\?\'+$resolved), $true)
        }
    }
    Pop-Location
}
exit $result

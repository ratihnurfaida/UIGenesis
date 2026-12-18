param([Parameter(Mandatory=$true)][string]$InstanceDirectory, [switch]$Inspect)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Security
$resolved = (Resolve-Path -LiteralPath $InstanceDirectory).Path
$base = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../storage/app/private')).Path
if ((Split-Path $resolved -Parent) -ne $base -or (Split-Path $resolved -Leaf) -notmatch '^draft-backend-test-[a-f0-9]{32}$') {
    throw 'An explicit isolated draft test instance is required.'
}
$bytes = [Security.Cryptography.ProtectedData]::Unprotect(
    [IO.File]::ReadAllBytes((Join-Path $resolved 'credentials.dpapi')), $null,
    [Security.Cryptography.DataProtectionScope]::CurrentUser)
try {
    $credentials = [Text.Encoding]::UTF8.GetString($bytes) | ConvertFrom-Json
    $env:DRAFT_TEST_DIR = $resolved
    $env:DRAFT_TEST_PASSWORD = $credentials.test
    Push-Location (Join-Path $PSScriptRoot '..')
    try {
        if ($Inspect) { & php tests/multiple-draft-backend.php --inspect }
        else { & php tests/multiple-draft-backend.php }
        $exitCode = $LASTEXITCODE
    } finally { Pop-Location }
} finally {
    [Array]::Clear($bytes, 0, $bytes.Length)
    Remove-Item Env:DRAFT_TEST_DIR,Env:DRAFT_TEST_PASSWORD -ErrorAction SilentlyContinue
    $credentials = $null
}
exit $exitCode

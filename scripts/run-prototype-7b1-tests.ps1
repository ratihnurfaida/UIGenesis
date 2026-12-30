param([Parameter(Mandatory=$true)][string]$InstanceDirectory, [string]$EditorReviewDirectory,
    [ValidateSet('all','hybrid','export')][string]$ReviewPart = 'all')
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Security
$dir = (Resolve-Path -LiteralPath $InstanceDirectory).Path
$base = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../storage/app/private')).Path
if ((Split-Path $dir -Parent) -ne $base -or (Split-Path $dir -Leaf) -notmatch '^draft-backend-test-[a-f0-9]{32}$') {
    throw 'An explicit isolated test instance is required.'
}
$bytes = [Security.Cryptography.ProtectedData]::Unprotect(
    [IO.File]::ReadAllBytes((Join-Path $dir 'credentials.dpapi')), $null, [Security.Cryptography.DataProtectionScope]::CurrentUser)
$token = [guid]::NewGuid().ToString('N')
$suffix = 'section-run-'+[guid]::NewGuid().ToString('N')
$storage = Join-Path $dir $suffix
$planStorage = Join-Path $dir ('plan-browser-'+$token)
$server = $null; $provisioned = $false; $started = $false; $result = 1
Push-Location (Join-Path $PSScriptRoot '..')
try {
    & ./scripts/manage-multiple-draft-test-instance.ps1 -Action start -InstanceDirectory $dir
    if ($LASTEXITCODE -ne 0) { throw 'Isolated instance verification failed.' }
    $started = $true
    $env:DRAFT_TEST_DIR = $dir
    $env:PLAN_TEST_ROOT = ([Text.Encoding]::UTF8.GetString($bytes) | ConvertFrom-Json).root
    $env:PLAN_TEST_PASSWORD = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
    $env:DRAFT_BROWSER_TOKEN = $token
    $env:DRAFT_BROWSER_USER = 'USR-BROWSER-'+[guid]::NewGuid().ToString('N').Substring(0,12)
    & php tests/browser/plan-policy-database.php
    if ($LASTEXITCODE -ne 0) { throw 'Isolated database provisioning failed.' }
    $provisioned = $true
    Remove-Item Env:PLAN_TEST_ROOT
    $env:UIG_PROTOTYPE_PLAN_TEST = '1'
    $env:SECTION_TEST_SIMULATION = '1'
    $env:DRAFT_SECTION_STORAGE = $suffix
    foreach ($root in @($storage, $planStorage)) {
        foreach ($sub in @('app','framework/sessions','framework/views','framework/cache/data','logs')) {
            New-Item -ItemType Directory -Force -Path (Join-Path $root $sub) | Out-Null
        }
    }
    & php tests/browser/prototype-schema.php
    if ($LASTEXITCODE -ne 0) { throw 'Isolated schema setup failed.' }
    & php tests/browser/interactive-prototype-seed.php
    if ($LASTEXITCODE -ne 0) { throw 'Isolated fixture setup failed.' }
    $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
    $listener.Start(); $port = $listener.LocalEndpoint.Port; $listener.Stop()
    $env:DRAFT_BROWSER_URL = "http://127.0.0.1:$port"
    $server = Start-Process -FilePath (Get-Command php).Source -WindowStyle Hidden -PassThru -ArgumentList @(
        '-S',"127.0.0.1:$port",'-t','public','tests/browser/draft-router.php'
    ) -RedirectStandardOutput (Join-Path $storage 'server.out.log') -RedirectStandardError (Join-Path $storage 'server.err.log')
    Start-Sleep -Seconds 2
    $result = 0
    if (!$EditorReviewDirectory -or $ReviewPart -eq 'all') {
        & node tests/browser/interactive-prototype.cjs
        $result = $LASTEXITCODE
    }
    if ($EditorReviewDirectory) {
        $review = (Resolve-Path -LiteralPath $EditorReviewDirectory).Path
        $temp = (Resolve-Path -LiteralPath ([IO.Path]::GetTempPath())).Path
        if ((Split-Path $review -Parent).TrimEnd([IO.Path]::DirectorySeparatorChar) -ne $temp.TrimEnd([IO.Path]::DirectorySeparatorChar) -or (Split-Path $review -Leaf) -notmatch '^uig-editor-review-[a-f0-9]{32}$') {
            throw 'An explicit temporary review directory is required.'
        }
        $env:IMAGE_TEST_INTEGRATION = '1'
        if ($ReviewPart -in @('all','hybrid')) {
            $env:UIG_FINAL_REPORT_DIR = Join-Path $review 'hybrid-tests'
            $env:EDITOR_HYBRID_TEST = '1'
            & node tests/browser/editor-viewport-integration.cjs
            if ($LASTEXITCODE -ne 0) { $result = 1 }
            Remove-Item Env:EDITOR_HYBRID_TEST
        }
        if ($ReviewPart -in @('all','export')) {
            $env:UIG_FINAL_MODE = 'export'
            $env:UIG_EXPORT_REVIEW_PRO = '1'
            $env:UIG_FINAL_REPORT_DIR = Join-Path $review 'export-tests'
            & node tests/browser/editor-viewport-integration.cjs
            if ($LASTEXITCODE -ne 0) { $result = 1 }
        }
    }
} finally {
    if ($server -and !$server.HasExited) { Stop-Process -Id $server.Id }
    if ($provisioned) {
        $env:PLAN_TEST_ROOT = ([Text.Encoding]::UTF8.GetString($bytes) | ConvertFrom-Json).root
        & php tests/browser/plan-policy-database.php cleanup
        if ($LASTEXITCODE -ne 0) { $result = 1 }
    }
    try {
    foreach ($root in @($storage, $planStorage)) {
        if (Test-Path -LiteralPath $root) {
            $resolved = (Resolve-Path -LiteralPath $root).Path
            if ((Split-Path $resolved -Parent) -ne $dir -or
                (Split-Path $resolved -Leaf) -notmatch '^(section-run-|plan-browser-)[a-f0-9]{32}$') { throw 'Unsafe cleanup target.' }
            for ($i=0; $i -lt 5; $i++) {
                try { [IO.Directory]::Delete(('\\?\' + $resolved), $true); break }
                catch { if ($i -eq 4) { throw }; Start-Sleep -Seconds 1 }
            }
        }
    }
    } finally {
    if ($started) { & ./scripts/manage-multiple-draft-test-instance.ps1 -Action stop -InstanceDirectory $dir }
    Remove-Item Env:DRAFT_TEST_DIR,Env:PLAN_TEST_ROOT,Env:PLAN_TEST_PASSWORD,Env:DRAFT_BROWSER_TOKEN,Env:DRAFT_BROWSER_USER,Env:DRAFT_BROWSER_URL,Env:SECTION_TEST_SIMULATION,Env:DRAFT_SECTION_STORAGE,Env:UIG_PROTOTYPE_PLAN_TEST,Env:UIG_FINAL_REPORT_DIR,Env:IMAGE_TEST_INTEGRATION,Env:EDITOR_HYBRID_TEST,Env:UIG_FINAL_MODE,Env:UIG_EXPORT_REVIEW_PRO -ErrorAction SilentlyContinue
    [Array]::Clear($bytes,0,$bytes.Length)
    Pop-Location
    }
}
exit $result

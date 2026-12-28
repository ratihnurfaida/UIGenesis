param([Parameter(Mandatory=$true)][string]$InstanceDirectory)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Security
$dir = (Resolve-Path -LiteralPath $InstanceDirectory).Path
$base = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../storage/app/private')).Path
if ((Split-Path $dir -Parent) -ne $base -or (Split-Path $dir -Leaf) -notmatch '^draft-backend-test-[a-f0-9]{32}$') { throw 'Isolated instance required.' }
$port = [int](Get-Content -Raw (Join-Path $dir 'instance.json') | ConvertFrom-Json).port
$client = [Net.Sockets.TcpClient]::new()
try { $client.Connect('127.0.0.1', $port); $running = $true } catch { $running = $false } finally { $client.Dispose() }
$bytes = [Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes((Join-Path $dir 'credentials.dpapi')), $null, [Security.Cryptography.DataProtectionScope]::CurrentUser)
$token = [guid]::NewGuid().ToString('N'); $storage = Join-Path $dir ('plan-browser-'+$token)
$server = $null; $provisioned = $false; $result = 1
Push-Location (Join-Path $PSScriptRoot '..')
try {
  & ./scripts/manage-multiple-draft-test-instance.ps1 -Action start -InstanceDirectory $dir
  if ($LASTEXITCODE -ne 0) { throw 'Isolated instance verification failed.' }
  $env:DRAFT_TEST_DIR = $dir
  $rootPassword = ([Text.Encoding]::UTF8.GetString($bytes) | ConvertFrom-Json).root
  $env:PLAN_TEST_PASSWORD = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
  $env:DRAFT_BROWSER_TOKEN = $token
  $env:DRAFT_BROWSER_USER = 'USR-BROWSER-'+[guid]::NewGuid().ToString('N').Substring(0,12)
  $env:DRAFT_BROWSER_PRO_USER = 'USR-BROWSER-'+[guid]::NewGuid().ToString('N').Substring(0,12)
  $env:PLAN_BROWSER_TEST = '1'; $env:SUBSCRIPTION_UI_TEST = '1'
  $env:PLAN_TEST_ROOT = $rootPassword
  & php tests/browser/plan-policy-database.php
  if ($LASTEXITCODE -ne 0) { throw 'Could not provision isolated database.' }; $provisioned = $true
  Remove-Item Env:PLAN_TEST_ROOT
  foreach ($sub in @('app','framework/sessions','framework/views','framework/cache/data','logs')) { New-Item -ItemType Directory -Force -Path (Join-Path $storage $sub) | Out-Null }
  & php tests/browser/plan-policy-fixtures.php
  if ($LASTEXITCODE -ne 0) { throw 'Could not seed isolated fixtures.' }
  $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0); $listener.Start(); $httpPort = $listener.LocalEndpoint.Port; $listener.Stop()
  $env:DRAFT_BROWSER_URL = "http://127.0.0.1:$httpPort"
  $env:DRAFT_BROWSER_PROFILE = Join-Path $storage 'chrome'
  $server = Start-Process -FilePath (Get-Command php).Source -WindowStyle Hidden -PassThru -ArgumentList @('-S',"127.0.0.1:$httpPort",'-t','public','tests/browser/draft-router.php') -RedirectStandardOutput (Join-Path $storage 'server.out') -RedirectStandardError (Join-Path $storage 'server.err')
  $ready = $false
  for ($i=0; $i -lt 40; $i++) { Start-Sleep -Milliseconds 250; $c=[Net.Sockets.TcpClient]::new(); try { $c.Connect('127.0.0.1',$httpPort); $ready=$true } catch {} finally {$c.Dispose()}; if ($ready) {break} }
  if (!$ready) { throw 'Isolated browser server did not start.' }
  & node tests/browser/plan-policy.cjs
  $result = $LASTEXITCODE
  if ($result -eq 0) {
    foreach ($method in @('qris','bank','wallet')) {
      $lines = & php ("tests/midtrans-"+$method+"-integration.php") 2>&1
      if ($LASTEXITCODE -ne 0) { $lines | Select-Object -Last 3 | Write-Output; $result=1; break }
      Write-Output ("PASS mocked Midtrans "+$method+" ("+@($lines | Where-Object { $_ -match '^PASS ' }).Count+" checks)")
    }
  }
} finally {
  if ($server -and !$server.HasExited) { Stop-Process -Id $server.Id }
  if ($provisioned) {
    $env:PLAN_TEST_ROOT = $rootPassword
    & php tests/browser/plan-policy-database.php cleanup
    if ($LASTEXITCODE -ne 0) { $result=1 }
  }
  if (Test-Path -LiteralPath $storage) {
    $resolved = (Resolve-Path -LiteralPath $storage).Path
    if ((Split-Path $resolved -Parent) -ne $dir -or (Split-Path $resolved -Leaf) -ne ('plan-browser-'+$token)) { throw 'Unsafe cleanup target.' }
    for ($i=0; $i -lt 5; $i++) { try { Remove-Item -LiteralPath $resolved -Recurse -Force; break } catch { if ($i -eq 4) { throw }; Start-Sleep -Seconds 1 } }
  }
  Remove-Item Env:DRAFT_TEST_DIR,Env:PLAN_TEST_ROOT,Env:PLAN_TEST_PASSWORD,Env:DRAFT_BROWSER_TOKEN,Env:DRAFT_BROWSER_USER,Env:DRAFT_BROWSER_PRO_USER,Env:DRAFT_BROWSER_URL,Env:DRAFT_BROWSER_PROFILE,Env:PLAN_BROWSER_TEST,Env:SUBSCRIPTION_UI_TEST -ErrorAction SilentlyContinue
  $rootPassword = $null
  [Array]::Clear($bytes,0,$bytes.Length)
  if (!$running) { & ./scripts/manage-multiple-draft-test-instance.ps1 -Action stop -InstanceDirectory $dir }
  Pop-Location
}
exit $result

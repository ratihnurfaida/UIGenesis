param(
    [Parameter(Mandatory=$true)][ValidateSet('start','stop')][string]$Action,
    [Parameter(Mandatory=$true)][string]$InstanceDirectory,
    [string]$MySqlBase = 'C:\laragon\bin\mysql\mysql-8.4.3-winx64'
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Security
$resolved = (Resolve-Path -LiteralPath $InstanceDirectory).Path
$base = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../storage/app/private')).Path
if ((Split-Path $resolved -Parent) -ne $base -or (Split-Path $resolved -Leaf) -notmatch '^draft-backend-test-[a-f0-9]{32}$') {
    throw 'An explicit isolated draft test instance is required.'
}
$data = (Resolve-Path -LiteralPath (Join-Path $resolved 'data')).Path
$instance = Get-Content -Raw -LiteralPath (Join-Path $resolved 'instance.json') | ConvertFrom-Json
$port = [int]$instance.port
if ($port -lt 1024 -or $port -eq 3306) { throw 'Invalid isolated port.' }
$client = [Net.Sockets.TcpClient]::new()
try { $client.Connect('127.0.0.1', $port); $listening = $true } catch { $listening = $false } finally { $client.Dispose() }
if ($Action -eq 'start' -and -not $listening) {
    $server = Join-Path $MySqlBase 'bin/mysqld.exe'
    if (-not (Test-Path -LiteralPath $server)) { throw 'MySQL server executable not found.' }
    $quote = [char]34
    Start-Process -FilePath $server -WindowStyle Hidden -ArgumentList @(
        '--no-defaults', ("--basedir="+$quote+$MySqlBase+$quote), ("--datadir="+$quote+$data+$quote),
        '--bind-address=127.0.0.1', "--port=$port", '--mysqlx=0', '--skip-log-bin',
        '--event-scheduler=OFF', ("--log-error="+$quote+$resolved+'\server.log'+$quote),
        ("--pid-file="+$quote+$resolved+'\server.pid'+$quote))
    for ($i=0; $i -lt 60; $i++) {
        Start-Sleep -Milliseconds 500
        $client = [Net.Sockets.TcpClient]::new()
        try { $client.Connect('127.0.0.1', $port); $listening = $true } catch {} finally { $client.Dispose() }
        if ($listening) { break }
    }
}
if (-not $listening) {
    if ($Action -eq 'stop') { Write-Output 'Instance is already stopped.'; exit 0 }
    throw 'Instance did not start.'
}
$bytes = [Security.Cryptography.ProtectedData]::Unprotect(
    [IO.File]::ReadAllBytes((Join-Path $resolved 'credentials.dpapi')), $null,
    [Security.Cryptography.DataProtectionScope]::CurrentUser)
try {
    $credentials = [Text.Encoding]::UTF8.GetString($bytes) | ConvertFrom-Json
    $env:DRAFT_INSTANCE_ROOT = $credentials.root
    $env:DRAFT_INSTANCE_DIR = $resolved
    $env:DRAFT_INSTANCE_PORT = "$port"
    $env:DRAFT_INSTANCE_ACTION = $Action
    $php = @'
<?php
try {
    $port = (int) getenv('DRAFT_INSTANCE_PORT');
    $dir = getenv('DRAFT_INSTANCE_DIR');
    $pdo = new PDO("mysql:host=127.0.0.1;port=$port;dbname=mysql", 'root', getenv('DRAFT_INSTANCE_ROOT'), [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $r = $pdo->query('SELECT DATABASE() db, @@datadir dir, @@port port, CURRENT_USER() account')->fetch(PDO::FETCH_ASSOC);
    if ($r['db'] !== 'mysql' || $r['account'] !== 'root@localhost' || (int) $r['port'] !== $port
        || realpath($r['dir']) !== realpath($dir.'/data')) throw new RuntimeException('Target mismatch');
    if (getenv('DRAFT_INSTANCE_ACTION') === 'stop') $pdo->exec('SHUTDOWN');
    echo "Isolated instance verified.\n";
} catch (Throwable $e) {
    fwrite(STDERR, "Instance verification or shutdown failed.\n");
    exit(1);
}
'@
    $php | & php
    if ($LASTEXITCODE -ne 0) { throw 'Instance verification failed.' }
} finally {
    [Array]::Clear($bytes, 0, $bytes.Length)
    Remove-Item Env:DRAFT_INSTANCE_ROOT,Env:DRAFT_INSTANCE_DIR,Env:DRAFT_INSTANCE_PORT,Env:DRAFT_INSTANCE_ACTION -ErrorAction SilentlyContinue
    $credentials = $null
}

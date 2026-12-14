$phpDirectory = 'C:\laragon\bin\php\php-8.4.28-Win32-vs17-x64'
$phpExecutable = Join-Path $phpDirectory 'php.exe'

if (-not (Test-Path -LiteralPath $phpExecutable)) {
    Write-Error "PHP 8.4.28 was not found at '$phpExecutable'. Install it through Laragon or update artisan.ps1 to your PHP 8.4 directory."
    exit 1
}

$env:Path = "$phpDirectory;$env:Path"
& $phpExecutable artisan @args
exit $LASTEXITCODE

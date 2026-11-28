param(
    [ValidateRange(1024, 65535)][int]$Port = 8000,
    [string]$HostAddress = '127.0.0.1',
    [switch]$Status,
    [switch]$Stop,
    [switch]$Foreground
)

$ErrorActionPreference = 'Stop'
$rimbaProjectRoot = $PSScriptRoot
Set-Location -LiteralPath $rimbaProjectRoot
$rimbaNode = Get-Command node -ErrorAction Stop
$rimbaSupervisor = Join-Path $rimbaProjectRoot 'resources/js/runtime/rimba-runtime.mjs'
if ($Status -and $Stop) { throw 'Pilih -Status atau -Stop.' }
if ($Status) { & $rimbaNode.Source $rimbaSupervisor status; return }
if ($Stop) { & $rimbaNode.Source $rimbaSupervisor stop; return }

if (-not (Test-Path -LiteralPath 'vendor/autoload.php')) {
    throw 'Dependensi PHP belum tersedia. Jalankan composer install terlebih dahulu.'
}

& php artisan migrate:status --no-interaction --quiet
if ($LASTEXITCODE -ne 0) {
    throw 'Koneksi database belum siap. Nyalakan MySQL melalui Laragon dan periksa pengaturan database pada .env.'
}

$rimbaProfileOutput = & php artisan rimba:runtime-config "--host=$HostAddress" "--port=$Port" --no-interaction
if ($LASTEXITCODE -ne 0) { throw 'Konfigurasi runtime tidak valid. Periksa pesan di atas.' }
$rimbaProfileJson = $rimbaProfileOutput | Out-String
$rimbaProfile = $rimbaProfileJson | ConvertFrom-Json
$rimbaStartupTimeoutSeconds = [Math]::Min(600, [Math]::Max(180, 120 * $rimbaProfile.services.Count))
$rimbaExistingJson = & $rimbaNode.Source $rimbaSupervisor status --json
$rimbaExisting = $rimbaExistingJson | ConvertFrom-Json
if ($rimbaExisting.running) {
    $rimbaRequestedServices = ($rimbaProfile.services | ForEach-Object { $_.id + '=' + $_.origin } | Sort-Object) -join '|'
    $rimbaExistingServices = ($rimbaExisting.services | ForEach-Object { $_.id + '=' + $_.origin } | Sort-Object) -join '|'
    if ($rimbaRequestedServices -ne $rimbaExistingServices) { throw 'Konfigurasi berubah. Jalankan Start-Rimba.ps1 -Stop, lalu mulai kembali.' }
    Write-Host 'Pengelola Rimba sudah berjalan. Memeriksa kesiapan layanan...'
    & $rimbaNode.Source $rimbaSupervisor wait $rimbaStartupTimeoutSeconds
    if ($LASTEXITCODE -ne 0) { throw 'Layanan belum siap. Jalankan Start-Rimba.ps1 -Status.' }
    return
}

$rimbaRuntimeDirectory = Join-Path $rimbaProjectRoot 'storage/app/private/runtime'
New-Item -ItemType Directory -Path $rimbaRuntimeDirectory -Force | Out-Null
[System.IO.File]::WriteAllText((Join-Path $rimbaRuntimeDirectory 'profile.json'), $rimbaProfileJson, (New-Object System.Text.UTF8Encoding($false)))
if ($Foreground) {
    Write-Host 'Pengelola berjalan di terminal ini. Ctrl+C menghentikan proses yang dikelolanya.'
    & $rimbaNode.Source $rimbaSupervisor run
    return
}
$rimbaArguments = @(('"' + $rimbaSupervisor + '"'), 'run')
Start-Process -FilePath $rimbaNode.Source -ArgumentList $rimbaArguments -WorkingDirectory $rimbaProjectRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $rimbaRuntimeDirectory 'supervisor.stdout.log') -RedirectStandardError (Join-Path $rimbaRuntimeDirectory 'supervisor.stderr.log') | Out-Null
Write-Host 'Menyiapkan Laravel dan renderer undangan di latar belakang...'
& $rimbaNode.Source $rimbaSupervisor wait $rimbaStartupTimeoutSeconds
if ($LASTEXITCODE -ne 0) { throw 'Layanan belum siap. Lihat Start-Rimba.ps1 -Status dan log storage/app/private/runtime.' }
Write-Host "Rimba siap: $($rimbaProfile.services[0].origin)"
Write-Host 'Terminal ini boleh ditutup. Gunakan Start-Rimba.ps1 -Status atau -Stop untuk mengelola layanan.'

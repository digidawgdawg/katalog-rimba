param(
    [ValidateSet('soft-bloom', 'noir-vow', 'insang-kencana', 'warm-narrative', 'prada-melati', 'pavilion-romance', 'twilight-castle')]
    [string]$Theme = 'soft-bloom',
    [ValidateRange(1024, 65535)]
    [int]$Port = 3101,
    [ValidateSet('Auto', 'npm', 'bun')]
    [string]$PackageManager = 'Auto',
    [switch]$Integrated,
    [switch]$CurrentSource,
    [switch]$PrepareOnly,
    [switch]$Build,
    [string]$StudioOrigins = 'http://127.0.0.1:8000,http://localhost:8000',
    [switch]$InstallDependencies
)

$ErrorActionPreference = 'Stop'
if ($CurrentSource -and ($Integrated -or $Build -or $Theme -ne 'noir-vow')) {
    throw 'Gunakan -CurrentSource hanya untuk preview mandiri Noir Vow, tanpa -Integrated atau -Build.'
}
$previewProjectRoot = $PSScriptRoot
$previewMasterRoot = Join-Path $previewProjectRoot 'resources/invitations'
$previewRoot = Join-Path $previewProjectRoot 'storage/app/private/theme-previews/original-4dad614'
$previewMarker = Join-Path $previewRoot '.preview-manifest.json'
if (-not (Test-Path -LiteralPath $previewMarker -PathType Leaf)) {
    throw 'Snapshot preview historis belum tersedia. Preview master aplikasi dapat dibangun dengan node resources/js/build/build-renderers.mjs lalu dibuka melalui Laravel. Snapshot historis tidak diperlukan saat hosting.'
}
$previewManifest = Get-Content -Raw -LiteralPath $previewMarker | ConvertFrom-Json
$previewCommit = [string]$previewManifest.commit
if ($previewCommit -ne '4dad61451ea70792d2e561dc67f5c74db0414066') {
    throw 'Identitas snapshot historis tidak valid. Snapshot tidak diubah.'
}
if (-not (Test-Path -LiteralPath $previewMasterRoot -PathType Container)) {
    throw 'Master undangan internal di resources/invitations tidak tersedia.'
}

$previewThemePaths = @{
    'soft-bloom' = 'floral/kenangan/soft-bloom'
    'noir-vow' = 'minimalist/kenangan/noir-vow'
    'insang-kencana' = 'adat/kenangan/insang-kencana'
    'warm-narrative' = 'adat/kenangan/warm-narrative'
    'prada-melati' = 'adat/kenangan/prada-melati'
    'pavilion-romance' = 'floral/kenangan/pavilion-romance'
    'twilight-castle' = 'dongeng/kisah/twilight-castle'
}
$previewRelativePath = 'invitation/themes/' + $previewThemePaths[$Theme]
$previewThemePath = Join-Path $previewRoot $previewRelativePath
$previewProtectedFiles = @('invitation.config.json', 'src/app/page.tsx', 'src/app/layout.tsx', 'package.json', 'bun.lock')
if (Test-Path -LiteralPath (Join-Path $previewThemePath 'package-lock.json')) {
    $previewProtectedFiles += 'package-lock.json'
}
foreach ($previewFilename in $previewProtectedFiles) {
    $previewFile = Join-Path $previewThemePath $previewFilename
    if (-not (Test-Path -LiteralPath $previewFile -PathType Leaf)) {
        throw "Berkas snapshot $previewFilename tidak tersedia. Snapshot tidak ditimpa."
    }
}
$previewVerifyPaths = @($previewProtectedFiles | ForEach-Object { $previewRelativePath + '/' + $_ })
& node (Join-Path $previewProjectRoot 'resources/js/runtime/original-preview-runtime.mjs') --verify-snapshot $previewRoot @previewVerifyPaths
if ($LASTEXITCODE -ne 0) { throw 'Pemeriksaan integritas snapshot gagal. Snapshot tidak ditimpa.' }

Write-Host "Tema asli: $Theme"
Write-Host "Sumber: $previewThemePath"
Write-Host "Commit: $previewCommit"
$previewNpmLock = Test-Path -LiteralPath (Join-Path $previewThemePath 'package-lock.json')
$previewManager = $PackageManager
if ($previewManager -eq 'Auto') {
    $previewManager = if ($CurrentSource -or $previewNpmLock -or ($Integrated -and $Theme -in @('prada-melati', 'insang-kencana', 'twilight-castle', 'noir-vow'))) { 'npm' } else { 'bun' }
}
if ($CurrentSource -and $previewManager -ne 'npm') {
    throw 'Preview -CurrentSource menggunakan runtime NPM yang sudah tersedia.'
}
if ($previewManager -eq 'npm' -and -not $previewNpmLock -and -not $CurrentSource -and -not ($Integrated -and $Theme -in @('prada-melati', 'insang-kencana', 'twilight-castle', 'noir-vow'))) {
    throw 'Tema ini tidak mempunyai package-lock.json asli. Gunakan Bun atau pilih warm-narrative untuk instalasi NPM.'
}
if ($previewManager -eq 'npm') {
    $previewRuntimeHelper = Join-Path $previewProjectRoot 'resources/js/runtime/original-preview-runtime.mjs'
    if ($CurrentSource) {
        $previewRuntimeOutput = & node $previewRuntimeHelper $previewRelativePath $previewCommit --current-source
    } elseif ($Integrated) {
        $previewRuntimeOutput = & node $previewRuntimeHelper $previewRelativePath $previewCommit --integrate
    } else {
        $previewRuntimeOutput = & node $previewRuntimeHelper $previewRelativePath $previewCommit
    }
    if ($LASTEXITCODE -ne 0) { throw 'Salinan runtime NPM gagal disiapkan. Snapshot asli tidak diubah.' }
    $previewThemePath = $previewRuntimeOutput.Trim()
    Write-Host "Runtime NPM: $previewThemePath"
    Write-Host 'Runtime memakai Next.js 16.2.6 agar kompatibel dengan adapter Cloudflare; sumber desain asli tetap utuh.'
}
if ($Build) {
    if (-not $Integrated -or $Theme -notin @('prada-melati', 'insang-kencana', 'twilight-castle')) { throw 'Build otomatis ini khusus master terintegrasi.' }
    $previewBuildParts = @($StudioOrigins, [Environment]::GetEnvironmentVariable('NEXT_PUBLIC_THEMES_CDN', 'Process'))
    foreach ($previewBuildFolder in @((Join-Path $previewThemePath 'src'), (Join-Path $previewThemePath 'public'), (Join-Path $previewProjectRoot 'resources/invitations/_shared'))) {
        foreach ($previewBuildFile in (Get-ChildItem -LiteralPath $previewBuildFolder -Recurse -File | Sort-Object FullName)) {
            $previewBuildParts += $previewBuildFile.FullName + ':' + (Get-FileHash -LiteralPath $previewBuildFile.FullName -Algorithm SHA256).Hash
        }
    }
    foreach ($previewBuildName in @('next.config.ts', 'invitation.config.json', 'template.manifest.json', 'package.json')) {
        $previewBuildParts += (Get-FileHash -LiteralPath (Join-Path $previewThemePath $previewBuildName) -Algorithm SHA256).Hash
    }
    $previewHashAlgorithm = [System.Security.Cryptography.SHA256]::Create()
    try { $previewBuildKey = [BitConverter]::ToString($previewHashAlgorithm.ComputeHash([Text.Encoding]::UTF8.GetBytes(($previewBuildParts -join '|')))).Replace('-', '') }
    finally { $previewHashAlgorithm.Dispose() }
    $previewBuildMarkerPath = Join-Path $previewThemePath '.preview-build.json'
    $previewBuildMarker = if (Test-Path -LiteralPath $previewBuildMarkerPath) { Get-Content -Raw -LiteralPath $previewBuildMarkerPath | ConvertFrom-Json } else { $null }
    $previewBuildIdPath = Join-Path $previewThemePath '.next/BUILD_ID'
    $previewCurrentBuildId = if (Test-Path -LiteralPath $previewBuildIdPath) { (Get-Content -Raw -LiteralPath $previewBuildIdPath).Trim() } else { $null }
    if (-not $previewCurrentBuildId -or $previewBuildMarker.fingerprint -ne $previewBuildKey -or $previewBuildMarker.buildId -ne $previewCurrentBuildId) {
        $previewPreviousOrigins = [Environment]::GetEnvironmentVariable('NEXT_PUBLIC_STUDIO_ORIGINS', 'Process')
        $previewPreviousValidation = [Environment]::GetEnvironmentVariable('RIMBA_VALIDATE_BUILD', 'Process')
        [Environment]::SetEnvironmentVariable('NEXT_PUBLIC_STUDIO_ORIGINS', $StudioOrigins, 'Process')
        [Environment]::SetEnvironmentVariable('RIMBA_VALIDATE_BUILD', $null, 'Process')
        Push-Location -LiteralPath $previewThemePath
        try {
            & node (Join-Path $previewThemePath 'node_modules/next/dist/bin/next') build --webpack
            if ($LASTEXITCODE -ne 0) { throw 'Build master gagal. Periksa log renderer.' }
            @{ fingerprint = $previewBuildKey; origins = $StudioOrigins; buildId = (Get-Content -Raw -LiteralPath $previewBuildIdPath).Trim() } | ConvertTo-Json | Set-Content -LiteralPath $previewBuildMarkerPath -Encoding UTF8
        } finally {
            Pop-Location
            [Environment]::SetEnvironmentVariable('NEXT_PUBLIC_STUDIO_ORIGINS', $previewPreviousOrigins, 'Process')
            [Environment]::SetEnvironmentVariable('RIMBA_VALIDATE_BUILD', $previewPreviousValidation, 'Process')
        }
    }
}
if ($PrepareOnly) { return }

$previewNext = Join-Path $previewThemePath 'node_modules/next/dist/bin/next'
$previewInstalledMarker = Join-Path $previewThemePath '.preview-dependencies-ready.json'
if (-not (Test-Path -LiteralPath $previewNext) -or ($previewManager -eq 'npm' -and -not (Test-Path -LiteralPath $previewInstalledMarker))) {
    if (-not $InstallDependencies) {
        throw 'Dependensi preview belum tersedia. Jalankan lagi dengan -InstallDependencies untuk memasang versi dari lockfile asli.'
    }
    Push-Location -LiteralPath $previewThemePath
    try {
        if ($previewManager -eq 'npm') {
            $previewNpm = Get-Command npm.cmd -ErrorAction SilentlyContinue
            if (-not $previewNpm) { throw 'NPM belum tersedia. Siapkan Node.js beserta NPM terlebih dahulu.' }
            $previewNpmCache = Join-Path $previewProjectRoot '.npm-cache'
            $previewNpmAction = if (Test-Path -LiteralPath $previewInstalledMarker) { 'ci' } else { 'install' }
            & $previewNpm.Source $previewNpmAction --ignore-scripts --no-audit --fund=false --cache $previewNpmCache --fetch-retries=0 --fetch-timeout=15000
        } else {
            $previewBun = Get-Command bun -ErrorAction SilentlyContinue
            if (-not $previewBun) {
                throw 'Bun belum terpasang. Siapkan Bun 1.3.5 atau gunakan -Theme warm-narrative -PackageManager npm.'
            }
            $previewBunVersion = (& $previewBun.Source --version).Trim()
            if ($previewBunVersion -ne '1.3.5') {
                throw "Bun $previewBunVersion tersedia; gunakan Bun 1.3.5 sesuai packageManager proyek asli."
            }
            & $previewBun.Source install --frozen-lockfile --ignore-scripts
        }
        if ($LASTEXITCODE -ne 0) { throw 'Dependensi preview gagal dipasang. Periksa akses registry.npmjs.org dan keluaran package manager.' }
        if ($previewManager -eq 'npm') {
            @{ installedAt = (Get-Date).ToString('o'); commit = $previewCommit } | ConvertTo-Json | Set-Content -LiteralPath $previewInstalledMarker -Encoding UTF8
        }
    } finally { Pop-Location }
}

$previewInstalled = Get-Content -Raw -LiteralPath (Join-Path $previewThemePath 'node_modules/next/package.json') | ConvertFrom-Json
$previewPackage = Get-Content -Raw -LiteralPath (Join-Path $previewThemePath 'package.json') | ConvertFrom-Json
if ($previewInstalled.version -ne $previewPackage.dependencies.next) {
    throw 'Versi Next.js terpasang berbeda dari sumber tema asli.'
}
$previewListeners = [System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
if ($previewListeners | Where-Object { $_.Port -eq $Port }) {
    throw "Port $Port sedang dipakai. Pilih port lain dengan -Port."
}

Write-Host "Preview akan tersedia di http://127.0.0.1:$Port/?to=Nama+Tamu"
if ($Integrated) {
    Write-Host 'Buka /preview/nama-tema di Laravel untuk data katalog. Editor dan RSVP undangan terbit terhubung melalui bridge Laravel.'
} else {
    Write-Host 'Ini demo tema asli. Data dan RSVP tidak terhubung ke akun pelanggan Laravel.'
}
Write-Host 'Biarkan terminal ini terbuka. Tekan Ctrl+C untuk menghentikan preview.'
$previewPreviousCdn = [Environment]::GetEnvironmentVariable('NEXT_PUBLIC_THEMES_CDN', 'Process')
$previewHasLocalImages = Test-Path -LiteralPath (Join-Path $previewThemePath 'public/images')
$previewWrangler = Get-Content -Raw -LiteralPath (Join-Path $previewThemePath 'wrangler.jsonc')
$previewCdnMatch = [regex]::Match($previewWrangler, '"NEXT_PUBLIC_THEMES_CDN"\s*:\s*"(https://[^"]+)"')
if ($previewHasLocalImages) {
    [Environment]::SetEnvironmentVariable('NEXT_PUBLIC_THEMES_CDN', $null, 'Process')
} elseif ($previewCdnMatch.Success) {
    [Environment]::SetEnvironmentVariable('NEXT_PUBLIC_THEMES_CDN', $previewCdnMatch.Groups[1].Value, 'Process')
    Write-Host 'Ornamen tema ini memakai CDN asli dan memerlukan koneksi internet.'
}
Push-Location -LiteralPath $previewThemePath
try {
    $previewServerMode = if ($Build) { 'start' } else { 'dev' }
    $previewServerArguments = @($previewServerMode, '--hostname', '127.0.0.1', '--port', [string]$Port)
    if (($Integrated -or $CurrentSource) -and -not $Build) {
        $previewServerArguments += '--webpack'
    }
    & node $previewNext @previewServerArguments
} finally {
    [Environment]::SetEnvironmentVariable('NEXT_PUBLIC_THEMES_CDN', $previewPreviousCdn, 'Process')
    Pop-Location
}

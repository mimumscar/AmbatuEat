param([string]$Python = 'python', [string]$Address, [switch]$Tunnel, [ValidateSet('expo', 'ngrok')][string]$TunnelProvider = 'expo')
$ErrorActionPreference = 'Stop'
$mobile = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$catalog = (Resolve-Path (Join-Path $mobile '../ambatueat-backend')).Path
if (!(Test-Path (Join-Path $mobile 'node_modules/expo/bin/cli'))) { throw 'Jalankan npm.cmd ci dari folder ambatueat-mobile terlebih dahulu.' }
$node = (Get-Command node).Source
$children = @()
$catalogPort = if ($Tunnel) { 8312 } else { 8310 }
$corePort = if ($Tunnel) { 8313 } else { 8311 }
$expoPort = if ($Tunnel) { 8094 } else { 8093 }
$env:AMBATUEAT_CATALOG_PORT = "$catalogPort"
$env:AMBATUEAT_CORE_PORT = "$corePort"
$catalogHealth = "http://127.0.0.1:$catalogPort/api/health"
$coreHealth = "http://127.0.0.1:$corePort/api/health"
function Test-AtlasApi($url, $service) {
    try {
        $json = Invoke-RestMethod $url -TimeoutSec 3
        return ($json.service -eq $service -or $json.data.service -eq $service)
    } catch { return $false }
}
try {
    if ($Tunnel) {
        foreach ($port in @($catalogPort, $corePort, $expoPort)) {
            if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) {
                throw "Port demo $port sedang dipakai. Hentikan sesi demo sebelumnya sebelum membuka tunnel."
            }
        }
        $demoId = [guid]::NewGuid().ToString('N')
        $env:AMBATUEAT_DEMO_DATABASE = Join-Path $env:TEMP "ambatueat-tunnel-core-$demoId.sqlite"
    }
    if (!(Test-AtlasApi $catalogHealth 'ambatueat-core')) {
        $env:PORT = "$catalogPort"
        $env:HOST = '127.0.0.1'
        $catalogDatabase = if ($Tunnel) { "ambatueat-tunnel-catalog-$demoId.sqlite" } else { 'ambatueat-atlas-catalog.sqlite' }
        $env:DATABASE_PATH = Join-Path $env:TEMP $catalogDatabase
        $env:SEED_DEMO = 'true'
        $children += Start-Process $node 'src/server.mjs' -WorkingDirectory $catalog -PassThru -WindowStyle Hidden
    }
    if (!(Test-AtlasApi $coreHealth 'AmbatuEat')) {
        & $Python -c 'import uvicorn, fastapi'
        if ($LASTEXITCODE -ne 0) { throw 'Pasang requirements API pada Python yang dipilih. Baca README.md.' }
        $children += Start-Process $Python 'scripts/start-core.py' -WorkingDirectory $mobile -PassThru -WindowStyle Hidden
    }
    for ($attempt=0; $attempt -lt 12; $attempt++) {
        if ((Test-AtlasApi $catalogHealth 'ambatueat-core') -and (Test-AtlasApi $coreHealth 'AmbatuEat')) { break }
        Start-Sleep -Seconds 1
    }
    if (!(Test-AtlasApi $coreHealth 'AmbatuEat') -or !(Test-AtlasApi $catalogHealth 'ambatueat-core')) { throw 'API gagal dimulai. Periksa Python dan port API.' }
    if ($Address -and !$Tunnel) { $env:REACT_NATIVE_PACKAGER_HOSTNAME=$Address }
    $hostMode = if ($Tunnel) { @('--tunnel', $TunnelProvider) } else { @('--lan') }
    Push-Location $mobile
    try { & $node 'node_modules/expo/bin/cli' start --go @hostMode --port $expoPort } finally { Pop-Location }
} finally {
    foreach ($child in $children) { if (!$child.HasExited) { $child.Kill() } }
}

param(
    [ValidateSet('Start', 'Stop')][string]$Action = 'Start',
    [int]$Port = 15432,
    [string]$BinaryDirectory = ''
)
$ErrorActionPreference = 'Stop'
$pgRoot = Split-Path -Parent $PSScriptRoot
$pgLocal = Join-Path $pgRoot '.local'
if (!$BinaryDirectory) { $BinaryDirectory = Join-Path $pgLocal 'postgresql/pgsql/bin' }
$pgServer = (Resolve-Path (Join-Path $BinaryDirectory 'postgres.exe')).Path
$pgCtl = Join-Path $BinaryDirectory 'pg_ctl.exe'
$pgData = Join-Path $pgLocal 'postgres-uas-data'
$pgState = Join-Path $pgLocal 'postgres-uas-process.json'
$pgLog = Join-Path $pgLocal 'postgres-uas.log'

if ($Action -eq 'Stop') {
    if (!(Test-Path -LiteralPath $pgState)) { throw 'Tidak ada catatan server PostgreSQL uji milik skrip ini.' }
    $saved = Get-Content -LiteralPath $pgState -Raw | ConvertFrom-Json
    $owned = Get-Process -Id $saved.processId -ErrorAction SilentlyContinue
    if (!$owned) { Write-Host 'PostgreSQL uji sudah berhenti.'; exit 0 }
    if ($owned.Path -ne $pgServer -or $owned.StartTime.ToUniversalTime().Ticks -ne $saved.startTicks) {
        throw 'Identitas proses berbeda; tidak menghentikan PostgreSQL lain.'
    }
    $stopped = Start-Process -FilePath $pgCtl -ArgumentList @('stop', '-D', "`"$pgData`"", '-m', 'fast', '-w', '-t', '30') -WindowStyle Hidden -PassThru
    if (!$stopped.WaitForExit(40000)) { throw 'Timeout menunggu pg_ctl stop.' }
    if ($stopped.ExitCode -ne 0) { throw 'Penghentian PostgreSQL uji gagal.' }
    Write-Host 'PostgreSQL uji dihentikan; data dipertahankan.'
    exit 0
}

$pgSocket = [System.Net.Sockets.TcpClient]::new()
try { $pgSocket.Connect('127.0.0.1', $Port); throw "Port $Port terpakai; layanan yang ada tidak diubah." }
catch [System.Net.Sockets.SocketException] { }
finally { $pgSocket.Dispose() }

if (!(Test-Path -LiteralPath (Join-Path $pgData 'PG_VERSION'))) {
    $init = Start-Process -FilePath (Join-Path $BinaryDirectory 'initdb.exe') -ArgumentList @('-D', "`"$pgData`"", '-U', 'postgres', '--encoding=UTF8', '--locale=C', '--auth-local=trust', '--auth-host=trust') -WindowStyle Hidden -Wait -PassThru -RedirectStandardOutput (Join-Path $pgLocal 'postgres-init.log') -RedirectStandardError (Join-Path $pgLocal 'postgres-init-error.log')
    if ($init.ExitCode -ne 0) { throw 'initdb gagal; lihat .local/postgres-init-error.log. Tidak menghapus data.' }
}
$started = Start-Process -FilePath $pgCtl -ArgumentList @('start', '-D', "`"$pgData`"", '-l', "`"$pgLog`"", '-o', "`"-p $Port -h 127.0.0.1 -c timezone=Asia/Jakarta -c max_connections=40 -c shared_buffers=64MB`"", '-w', '-t', '30') -WindowStyle Hidden -PassThru
# Start-Process -Wait menunggu seluruh turunan, termasuk server yang memang berjalan terus.
if (!$started.WaitForExit(40000)) { throw 'Timeout menunggu pg_ctl start; periksa log sebelum mencoba ulang.' }
if ($started.ExitCode -ne 0) { throw 'PostgreSQL uji gagal dinyalakan; periksa .local/postgres-uas.log.' }
$pgProcessId = [int](Get-Content -LiteralPath (Join-Path $pgData 'postmaster.pid') -TotalCount 1)
$pgProcess = Get-Process -Id $pgProcessId
if ($pgProcess.Path -ne $pgServer) { throw 'Path proses PostgreSQL tidak sesuai; tidak mencatat proses lain.' }
@{ processId=$pgProcess.Id; startTicks=$pgProcess.StartTime.ToUniversalTime().Ticks; port=$Port } | ConvertTo-Json | Set-Content -LiteralPath $pgState
Write-Host "PostgreSQL uji siap di 127.0.0.1:$Port. Trust hanya untuk instance uji loopback; bukan konfigurasi cloud."

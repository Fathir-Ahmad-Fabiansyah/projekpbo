param(
    [ValidateSet('Start', 'Stop')][string]$Action = 'Start',
    [int]$Port = 13317,
    [string]$BinaryDirectory = ''
)
$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path -Parent $PSScriptRoot
$taskLocal = Join-Path $taskRoot '.local'
New-Item -ItemType Directory -Path $taskLocal -Force | Out-Null
if (!$BinaryDirectory) {
    $mysqlPackage = Get-ChildItem (Join-Path $taskLocal 'mysql') -Directory | Select-Object -First 1
    if (!$mysqlPackage) { throw 'Sediakan MySQL 8.4 ZIP di .local/mysql atau isi -BinaryDirectory.' }
    $BinaryDirectory = Join-Path $mysqlPackage.FullName 'bin'
}
$mysqlServer = (Resolve-Path (Join-Path $BinaryDirectory 'mysqld.exe')).Path
$mysqlClient = (Resolve-Path (Join-Path $BinaryDirectory 'mysql.exe')).Path
$taskData = Join-Path $taskLocal 'mysql-uas-data'
$taskState = Join-Path $taskLocal 'mysql-uas-process.json'

if ($Action -eq 'Stop') {
    if (!(Test-Path -LiteralPath $taskState)) { throw 'Tidak ada catatan server uji milik script ini.' }
    $saved = Get-Content -LiteralPath $taskState -Raw | ConvertFrom-Json
    $owned = Get-Process -Id $saved.processId -ErrorAction SilentlyContinue
    if (!$owned) { Write-Host 'Server uji sudah berhenti.'; exit 0 }
    if ($owned.Path -ne $mysqlServer -or $owned.StartTime.ToUniversalTime().Ticks -ne $saved.startTicks) {
        throw 'Identitas proses berbeda; tidak menghentikan proses lain.'
    }
    & (Join-Path $BinaryDirectory 'mysqladmin.exe') --no-defaults --protocol=TCP '--host=127.0.0.1' "-P$($saved.port)" -uroot shutdown
    if ($LASTEXITCODE -ne 0) { throw 'Shutdown MySQL uji gagal.' }
    Write-Host 'MySQL uji dihentikan; data dipertahankan.'
    exit 0
}

$socket = [System.Net.Sockets.TcpClient]::new()
try {
    $socket.Connect('127.0.0.1', $Port)
    throw "Port $Port sudah digunakan; tidak mengubah layanan yang sedang berjalan."
} catch [System.Net.Sockets.SocketException] {
    # Port kosong, aman untuk instance khusus ini.
} finally { $socket.Dispose() }

if (!(Test-Path -LiteralPath $taskData)) {
    $initArgs = @('--no-defaults', '--initialize-insecure', "--basedir=`"$(Split-Path -Parent $BinaryDirectory)`"", "--datadir=`"$taskData`"")
    $init = Start-Process -FilePath $mysqlServer -ArgumentList $initArgs -WindowStyle Hidden -Wait -PassThru
    if ($init.ExitCode -ne 0) { throw 'Inisialisasi MySQL uji gagal; jangan pakai direktori data pengembangan.' }
}
$serverArgs = @('--no-defaults', "--datadir=`"$taskData`"", "--port=$Port", '--bind-address=127.0.0.1',
    '--mysqlx=OFF', '--innodb-buffer-pool-size=64M', '--max-connections=40', "--log-error=`"$(Join-Path $taskLocal 'mysql-uas.log')`"")
$server = Start-Process -FilePath $mysqlServer -ArgumentList $serverArgs -WindowStyle Hidden -PassThru
@{processId=$server.Id; startTicks=$server.StartTime.ToUniversalTime().Ticks; port=$Port} |
    ConvertTo-Json | Set-Content -LiteralPath $taskState
for ($attempt = 0; $attempt -lt 40; $attempt++) {
    & $mysqlClient --no-defaults --connect-timeout=3 --protocol=TCP '--host=127.0.0.1' "-P$Port" -uroot -N -e 'SELECT VERSION()' 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "MySQL uji siap di 127.0.0.1:$Port. Root tanpa password hanya pada instance uji loopback ini."
        exit 0
    }
    Start-Sleep -Milliseconds 500
}
throw 'MySQL uji belum siap; periksa .local/mysql-uas.log.'

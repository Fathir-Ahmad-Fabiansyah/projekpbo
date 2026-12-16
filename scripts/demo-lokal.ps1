param([ValidateSet('Start', 'Stop', 'Restart')][string]$Action = 'Start')
$ErrorActionPreference = 'Stop'
$demoRoot = Split-Path -Parent $PSScriptRoot
$demoLocal = Join-Path $demoRoot '.local'
$demoConfigPath = Join-Path $demoLocal 'postgres-demo-config.json'
$demoProcessPath = Join-Path $demoLocal 'backend-postgres-demo-process.json'
New-Item -ItemType Directory -Path $demoLocal -Force | Out-Null
$demoJdk = Get-ChildItem (Join-Path $demoLocal 'jdk21') -Directory | Select-Object -First 1
if (!$demoJdk) { throw 'Sediakan JDK 21 di .local/jdk21 atau gunakan perintah manual pada docs/uas/menjalankan.md.' }
$demoJava = (Resolve-Path (Join-Path $demoJdk.FullName 'bin/java.exe')).Path

if ($Action -in @('Stop', 'Restart') -and (Test-Path -LiteralPath $demoProcessPath)) {
    $savedProcess = Get-Content -LiteralPath $demoProcessPath -Raw | ConvertFrom-Json
    $ownedProcess = Get-Process -Id $savedProcess.processId -ErrorAction SilentlyContinue
    if ($ownedProcess) {
        if ($ownedProcess.Path -ne $demoJava -or $ownedProcess.StartTime.ToUniversalTime().Ticks -ne $savedProcess.startTicks) {
            throw 'Identitas proses berbeda; tidak menghentikan Java lain.'
        }
        $ownedProcess.Kill()
        $ownedProcess.WaitForExit(10000) | Out-Null
    }
}
if ($Action -eq 'Stop') { Write-Host 'Backend demo dihentikan. Database dipertahankan.'; exit 0 }

$portCheck = [System.Net.Sockets.TcpClient]::new()
try { $portCheck.Connect('127.0.0.1', 8081); throw 'Port 8081 terpakai. Tidak menghentikan layanan yang ada.' }
catch [System.Net.Sockets.SocketException] { }
finally { $portCheck.Dispose() }

$firstRun = !(Test-Path -LiteralPath $demoConfigPath)
if ($firstRun) {
    $demoConfig = @{
        database = 'foundly_uas_demo_' + [Guid]::NewGuid().ToString('N')
        postgresPort = 15432
        petugasEmail = 'petugas-uas@demo.foundly.local'
        petugasPassword = [Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(24))
    }
    $demoConfig | ConvertTo-Json | Set-Content -LiteralPath $demoConfigPath
} else { $demoConfig = Get-Content -LiteralPath $demoConfigPath -Raw | ConvertFrom-Json -AsHashtable }
if ($demoConfig.database -notmatch '^foundly_uas_demo_[a-z0-9]+$' -or $demoConfig.postgresPort -ne 15432) {
    throw 'Konfigurasi demo harus memakai database dan port instance uji khusus.'
}
if (!$demoConfig.ciriKey) {
    $demoConfig.ciriKey = [Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
    $demoConfig | ConvertTo-Json | Set-Content -LiteralPath $demoConfigPath
}
$demoPsql = Join-Path $demoLocal 'postgresql/pgsql/bin/psql.exe'
$demoDbExists = & $demoPsql -X -h 127.0.0.1 -p 15432 -U postgres -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$($demoConfig.database)'"
if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL uji belum aktif; jalankan scripts/test-postgres.ps1 Start.' }
if ($demoDbExists -ne '1') {
    & $demoPsql -X -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 15432 -U postgres -d postgres -c "CREATE DATABASE $($demoConfig.database)"
    if ($LASTEXITCODE -ne 0) { throw 'Pembuatan database demo PostgreSQL gagal.' }
}
$demoJar = Join-Path $demoRoot 'backend/target/foundly-0.0.1-SNAPSHOT.jar'
if (!(Test-Path -LiteralPath $demoJar)) { throw 'JAR belum tersedia. Jalankan clean verify backend terlebih dahulu.' }
$bootstrapNeeded = & $demoPsql -X -h 127.0.0.1 -p 15432 -U postgres -d $demoConfig.database -tAc "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public' AND table_name='pengguna'"
$demoArgs = @('-jar', "`"$demoJar`"", '--server.port=8081', '--debug=false',
    "--spring.datasource.url=jdbc:postgresql://127.0.0.1:15432/$($demoConfig.database)", '--spring.datasource.username=postgres', '--spring.datasource.password=',
    '--app.frontend-origin=http://localhost:5173,http://127.0.0.1:5173', '--logging.level.root=INFO',
    '--logging.level.org.springframework=INFO', '--logging.level.org.hibernate=INFO', '--server.servlet.session.cookie.secure=false')
$previousCiriKey = $env:FOUNDLY_CIRI_KEY
try {
    $env:FOUNDLY_CIRI_KEY = $demoConfig.ciriKey
    if ($bootstrapNeeded -eq '0') {
        $env:FOUNDLY_BOOTSTRAP_EMAIL = $demoConfig.petugasEmail
        $env:FOUNDLY_BOOTSTRAP_PASSWORD = $demoConfig.petugasPassword
        $env:FOUNDLY_BOOTSTRAP_NAMA = 'Petugas Demo UAS'
        $demoArgs += '--spring.profiles.active=bootstrap-petugas'
    }
    $backendProcess = Start-Process -FilePath $demoJava -ArgumentList $demoArgs -WindowStyle Hidden -WorkingDirectory $demoRoot -PassThru -RedirectStandardOutput (Join-Path $demoLocal 'backend-demo.log') -RedirectStandardError (Join-Path $demoLocal 'backend-demo-error.log')
    @{processId=$backendProcess.Id; startTicks=$backendProcess.StartTime.ToUniversalTime().Ticks} | ConvertTo-Json | Set-Content -LiteralPath $demoProcessPath
} finally {
    $env:FOUNDLY_CIRI_KEY = $previousCiriKey
    Remove-Item Env:FOUNDLY_BOOTSTRAP_EMAIL,Env:FOUNDLY_BOOTSTRAP_PASSWORD,Env:FOUNDLY_BOOTSTRAP_NAMA -ErrorAction SilentlyContinue
}
for ($attempt = 0; $attempt -lt 50; $attempt++) {
    Start-Sleep -Milliseconds 400
    if ($backendProcess.HasExited) { throw 'Backend demo gagal; lihat .local/backend-demo.log dan backend-demo-error.log.' }
    try {
        $health = Invoke-RestMethod http://127.0.0.1:8081/api/health -TimeoutSec 2
        if ($health.status -eq 'UP') {
            Write-Host 'Backend PostgreSQL siap di http://localhost:8081. Akun petugas ada di .local/postgres-demo-config.json (jangan unggah file ini).'
            exit 0
        }
    } catch [System.Net.Http.HttpRequestException] { }
    catch [System.Threading.Tasks.TaskCanceledException] { }
}
throw 'Backend belum siap. Periksa log lokal.'

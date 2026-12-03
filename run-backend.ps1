$ErrorActionPreference = 'Stop'
$projectRoot = $PSScriptRoot
$localJdk = Get-ChildItem (Join-Path $projectRoot '.local/jdk21') -Directory -ErrorAction SilentlyContinue | Select-Object -First 1
if ($localJdk) { $env:JAVA_HOME = $localJdk.FullName }
if (!$env:JAVA_HOME -or !(Test-Path -LiteralPath (Join-Path $env:JAVA_HOME 'bin/java.exe'))) {
    throw 'Atur JAVA_HOME ke JDK 21 atau sediakan .local/jdk21/<folder-JDK>.'
}
$jdkVersion = & (Join-Path $env:JAVA_HOME 'bin/java.exe') -version 2>&1 | Out-String
if ($jdkVersion -notmatch 'version "21\.') { throw 'Foundly memerlukan JDK 21 sesuai keputusan proyek.' }
$env:PATH = "$env:JAVA_HOME/bin;$env:PATH"
Write-Host 'Menjalankan Foundly dengan Java 21 dan PostgreSQL; konfigurasi ada di .env.'
Push-Location (Join-Path $projectRoot 'backend')
try { & .\mvnw.cmd spring-boot:run; $backendExitCode = $LASTEXITCODE }
finally { Pop-Location }
exit $backendExitCode

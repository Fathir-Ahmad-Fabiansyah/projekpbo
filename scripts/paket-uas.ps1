$ErrorActionPreference = 'Stop'
$sourceRoot = (Resolve-Path (Split-Path -Parent $PSScriptRoot)).Path
$packageLocal = Join-Path $sourceRoot '.local'
New-Item -ItemType Directory -Path $packageLocal -Force | Out-Null
$packagePath = Join-Path $packageLocal ('foundly-source-uas-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.zip')
$rootFiles = @('AGENTS.md', 'readme.md', '.gitignore', '.env.example', 'compose.yaml', 'render.yaml', 'run-backend.ps1', 'run-backend.bat', 'setup-mysql.sql')
$candidates = & git -C $sourceRoot ls-files --cached --others --exclude-standard
if ($LASTEXITCODE -ne 0) { throw 'Tidak dapat membaca daftar source Git.' }
$sourceFiles = $candidates | Where-Object {
    ($_ -in $rootFiles -or $_ -match '^(backend|frontend|docs|scripts|\.github)/') -and
    $_ -notmatch '(^|/)(target|node_modules|dist|playwright-report|test-results|\.git|\.local)/' -and
    ($_ -notmatch '(^|/)\.env($|\.)' -or $_ -match '(^|/)\.env\.example$') -and
    $_ -notmatch '\.log$'
} | Sort-Object -Unique
Add-Type -AssemblyName System.IO.Compression
$zip = [System.IO.Compression.ZipFile]::Open($packagePath, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($relativePath in $sourceFiles) {
        $absolutePath = (Resolve-Path (Join-Path $sourceRoot $relativePath)).Path
        if (!$absolutePath.StartsWith($sourceRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
            throw 'Berkas di luar workspace tidak diikutkan.'
        }
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $absolutePath, $relativePath,
            [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
    }
} finally { $zip.Dispose() }
Write-Host "Source ZIP: $packagePath"
Write-Host "$($sourceFiles.Count) berkas. Tidak ada commit, push atau upload. Video final tetap perlu dibuat kelompok."

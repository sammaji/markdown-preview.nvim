$ErrorActionPreference = 'Stop'
$fixture = Join-Path $env:TEMP ([guid]::NewGuid().ToString())
New-Item -Path $fixture -ItemType Directory | Out-Null
Push-Location $fixture
try {
  Copy-Item "$PSScriptRoot/../app/install.ps1" .
  $binary = "markdown-preview-win.exe"
  $asset = "markdown-preview-win.zip"
  Set-Content $binary "verified"
  Compress-Archive $binary $asset
  $digest = (Get-FileHash $asset -Algorithm SHA256).Hash
  Set-Content SHA256SUMS "$digest  $asset"

  function Invoke-WebRequest($Uri, $OutFile) {
    Copy-Item (Join-Path $fixture ([IO.Path]::GetFileName($Uri))) $OutFile
  }

  & ./install.ps1 v1.2.3
  if ((Get-Content "bin/$binary") -ne "verified") { throw "Installation failed" }
  Set-Content "bin/$binary" "previous"
  Add-Content $asset "modified"
  try {
    & ./install.ps1 v1.2.3
    throw "Modified archive accepted"
  } catch {
    if ($_.Exception.Message -ne "Checksum verification failed") { throw }
  }
  if ((Get-Content "bin/$binary") -ne "previous") { throw "Previous binary lost" }
} finally {
  Pop-Location
  Remove-Item $fixture -Recurse -Force
}

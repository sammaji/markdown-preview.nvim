Set-Location -LiteralPath $PSScriptRoot
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$proxy = @($env:HTTPS_PROXY, $env:HTTP_PROXY, $env:ALL_PROXY) | Where-Object { $_ -and $_ -notmatch '^socks' } | Select-Object -First 1
if ($proxy) { $PSDefaultParameterValues["Invoke-WebRequest:Proxy"] = $proxy }

$repo = "sammaji/markdown-preview.nvim"
$file = "markdown-preview-win.zip"

$PSDefaultParameterValues["Invoke-WebRequest:UseBasicParsing"] = $true
$tag = $args[0]
if (!$tag -and (Test-Path "../Cargo.toml")) {
  $version = Select-String -Path "../Cargo.toml" -Pattern '^version\s*=\s*"([^"]+)"' | Select-Object -First 1
  if ($version) { $tag = "v" + $version.Matches[0].Groups[1].Value }
}
if (!$tag) {
  $tag = (Invoke-RestMethod "https://api.github.com/repos/$repo/releases/latest").tag_name
}

if ($tag -cnotmatch '^v[0-9]+\.[0-9]+\.[0-9]+([.-][a-zA-Z0-9.-]+)?$') { throw "Invalid release tag" }
$base = "https://github.com/$repo/releases/download/$tag"
$dir = (New-Item -Path bin -ItemType directory -Force).FullName
$tmp = (New-Item -Path (Join-Path $dir ([guid]::NewGuid().ToString())) -ItemType directory).FullName
try {
  $zip = Join-Path $tmp $file
  Invoke-WebRequest "$base/$file" -OutFile $zip
  $manifest = Join-Path $tmp "SHA256SUMS"
  if ($tag -eq "v0.3.1") {
    Copy-Item v0.3.1.sha256 $manifest
  } else {
    Invoke-WebRequest "$base/SHA256SUMS" -OutFile $manifest
  }
  $hash = (Get-FileHash $zip -Algorithm SHA256).Hash
  if ((Get-Content $manifest) -notcontains "$hash  $file") { throw "Checksum verification failed" }
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $archive = [IO.Compression.ZipFile]::OpenRead($zip)
  $name = "markdown-preview-win.exe"
  $exe = Join-Path $tmp $name
  try {
    $entry = $archive.GetEntry($name)
    if (!$entry -or !$entry.Length) { throw "Missing executable" }
    [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $exe)
  } finally { $archive.Dispose() }
  Move-Item $exe (Join-Path $dir $name) -Force
} finally { Remove-Item -LiteralPath $tmp -Recurse -Force }

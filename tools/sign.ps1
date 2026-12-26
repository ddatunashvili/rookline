using namespace System.Security.Cryptography
param([switch]$Initialize)
$ErrorActionPreference = 'Stop'
[Diagnostics.Process]::GetCurrentProcess().PriorityClass = 'BelowNormal'
$name = 'Rookline.Release.v1'
if ($Initialize) {
  if ((Test-Path release-public.json) -or [CngKey]::Exists($name)) { throw 'Release identity already exists' }
  $key = [CngKey]::Create([CngAlgorithm]::ECDsaP256, $name)
} else {
  $key = [CngKey]::Open($name)
}
try {
  $blob = $key.Export([CngKeyBlobFormat]::EccPublicBlob)
  function ConvertTo-UrlBase64([byte[]]$data) {
    [Convert]::ToBase64String($data).TrimEnd('=').Replace('/','_').Replace('+','-')
  }
  $public = [ordered]@{ kty='EC'; crv='P-256'; x=(ConvertTo-UrlBase64 $blob[8..39]); y=(ConvertTo-UrlBase64 $blob[40..71]) }
  if ($Initialize) {
    $public | ConvertTo-Json | Set-Content release-public.json -Encoding Ascii
    return
  }
  $expected = Get-Content release-public.json -Raw | ConvertFrom-Json
  if ($public.x -cne $expected.x -or $public.y -cne $expected.y) { throw 'Wrong signing identity' }
  $version = (Get-Content package.json -Raw | ConvertFrom-Json).version
  $path = "release/Rookline-Setup-$version.exe"
  $hash = [SHA512]::Create()
  $stream = [IO.File]::OpenRead((Resolve-Path $path))
  try { $digest = [Convert]::ToBase64String($hash.ComputeHash($stream)) }
  finally { $stream.Dispose(); $hash.Dispose() }
  $manifest = Get-Content release/latest.yml -Raw
  if (!$manifest.Contains("version: $version") -or !$manifest.Contains("sha512: $digest") -or $manifest.Contains('rooklineSignature:')) {
    throw 'Build a fresh installer before signing'
  }
  $signer = [ECDsaCng]::new($key)
  $signer.HashAlgorithm = [CngAlgorithm]::Sha256
  $sig = $signer.SignData([Text.Encoding]::ASCII.GetBytes("Rookline/$version/$digest"))
  $signer.Dispose()
  Add-Content release/latest.yml ("`nrooklineSignature: " + [Convert]::ToBase64String($sig)) -Encoding Ascii
} finally { $key.Dispose() }

param([switch]$Release)
$ErrorActionPreference = 'Stop'
$archive = 'dist/sf17.zip'
$exe = 'dist/stockfish/stockfish-windows-x86-64.exe'
New-Item -ItemType Directory -Force -Path dist | Out-Null
if (!(Test-Path $archive)) {
  curl.exe -fsSL --retry 2 -o "$archive.part" https://github.com/official-stockfish/Stockfish/releases/download/sf_17/stockfish-windows-x86-64.zip
  if ($LASTEXITCODE) { throw 'Stockfish download failed' }
  Move-Item "$archive.part" $archive -Force
}
if ((Get-FileHash $archive).Hash -ne '641719D7B00CEB3B3A8927CB31A251BCD0688AB0F57D2C1DF5A18B4B61442024') {
  throw 'Stockfish archive checksum mismatch. Remove dist/sf17.zip and retry.'
}
tar.exe -xf $archive -C dist
if ($LASTEXITCODE -or (Get-FileHash $exe).Hash -ne '5AB5C8095EA3C17CAB5D67E1E5A1C6085F75BC46F8F8CD40B334527DF6A93E8C') {
  throw 'Invalid Stockfish executable'
}
if (!(Test-Path engine/stockfish.exe)) {
  New-Item -ItemType Directory -Force -Path engine | Out-Null
  Copy-Item $exe engine/stockfish.exe
}
if ($Release) {
  New-Item -ItemType Directory -Force -Path release | Out-Null
  Push-Location dist/stockfish/src
  try {
    'export_net','quit' | ..\stockfish-windows-x86-64.exe
    foreach ($id in '1111cefa1111','37f18f62d772') {
      if ((Get-FileHash "nn-$id.nnue").Hash.Substring(0,12) -ne $id) { throw 'Invalid engine network' }
    }
  } finally { Pop-Location }
  tar.exe -a -cf release/Stockfish-17-source.zip -C dist/stockfish src AUTHORS Copying.txt README.md
  if ($LASTEXITCODE) { throw 'Cannot archive engine source' }
}

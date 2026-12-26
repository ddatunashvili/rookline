param([string]$Mode)
$ErrorActionPreference = "Stop"
$proc = [Diagnostics.Process]::GetCurrentProcess()
$proc.PriorityClass = "BelowNormal"
$count = [math]::Max(1,[math]::Floor([Environment]::ProcessorCount * 0.65))
$proc.ProcessorAffinity = [intptr]([long][math]::Pow(2,[math]::Min(32,$count))-1)
$env:GOMAXPROCS = "2"
Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue
if ($Mode -eq 'dist' -or !(Test-Path engine/stockfish.exe)) {
  & "$PSScriptRoot/stockfish.ps1" -Release:($Mode -eq 'dist')
}
if ($Mode -ne "start") {
  node_modules\.bin\tsc.cmd --noEmit
  if ($LASTEXITCODE) { exit $LASTEXITCODE }
}
node tools/build.cjs
if ($LASTEXITCODE) { exit $LASTEXITCODE }
if ($Mode -eq "test") {
  node --test --test-concurrency=1 coach.test.cjs updates.test.cjs
  if ($LASTEXITCODE) { exit $LASTEXITCODE }
  node tools/verify.cjs
  if ($LASTEXITCODE) { exit $LASTEXITCODE }
  node_modules\.bin\electron.cmd . --smoke
  exit $LASTEXITCODE
}
if ($Mode -eq "dist") {
  $env:CSC_IDENTITY_AUTO_DISCOVERY = "false"
  $env:ELECTRON_BUILDER_COMPRESSION_LEVEL = "5"
  node_modules\.bin\electron-builder.cmd --win nsis --x64 --publish never
  exit $LASTEXITCODE
}
if ($Mode -eq "start") {
  node_modules\.bin\electron.cmd .
  exit $LASTEXITCODE
}

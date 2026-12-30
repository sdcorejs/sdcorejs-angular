param([string]$WorkPath = (Join-Path $PSScriptRoot '../run-245'))
$ErrorActionPreference = 'Stop'
if ((node -v) -ne 'v24.22.1') { throw 'Use Node 24.22.1' }
if (Test-Path -LiteralPath $WorkPath) { throw 'Select a new directory for this run' }
$null=New-Item -ItemType Directory -Path $WorkPath
$work=(Resolve-Path $WorkPath).Path
$env:NG_CLI_ANALYTICS='false'
$env:NG_BUILD_MAX_WORKERS='3'
$env:npm_config_registry='https://registry.npmjs.org/'
$env:NODE_OPTIONS='--max-old-space-size=8192'
foreach($name in 'repro','run.mjs','immediate.mjs','summary.mjs','proof.mjs','release.json'){
  Copy-Item -LiteralPath (Join-Path $PSScriptRoot $name) -Destination $work -Recurse
}
Push-Location $work
try {
  New-Item -ItemType Directory -Path npm | Out-Null
  foreach ($n in 19,20,21,22) {
    $pkg="@sdcorejs/angular@$n.3.15"
    $app="v$n/after"
    node repro/filter-setup.mjs $app
    if ($LASTEXITCODE) { throw "Fixture v$n" }
    foreach($name in 'package.json','package-lock.json','angular.json'){
      Copy-Item -LiteralPath (Join-Path $PSScriptRoot "$app/$name") -Destination $app
    }
    npm view $pkg name version dist.tarball dist.integrity dist.shasum dist-tags --prefer-online --json > "npm/$n.json"
    if ($LASTEXITCODE) { throw "View v$n" }
    npm pack $pkg --pack-destination npm --ignore-scripts --prefer-online --json > "npm/$n-pack.json"
    if ($LASTEXITCODE) { throw "Pack v$n" }
    Push-Location $app
    try {
      $flags=@('ci','--no-fund','--no-audit')
      if ($n -lt 22) { $flags+='--legacy-peer-deps' }
      npm @flags
      if ($LASTEXITCODE) { throw "Install v$n" }
      node node_modules/@angular/cli/bin/ng.js build --configuration production --stats-json
      if ($LASTEXITCODE) { throw "Build v$n" }
    } finally { Pop-Location }
  }
  node proof.mjs
  if ($LASTEXITCODE) { throw 'Packages' }
  foreach ($n in 19,20,21,22) {
    node run.mjs $n
    if ($LASTEXITCODE) { throw "Browser execution v$n" }
  }
  node immediate.mjs
  if ($LASTEXITCODE) { throw 'MutationObserver scenario' }
  node summary.mjs
  if ($LASTEXITCODE) { throw 'Summary' }
  $summary=Get-Content -LiteralPath summary.json -Raw -Encoding utf8|ConvertFrom-Json
  if ($summary.counts.failures -gt 0 -or $summary.counts.controls -ne $summary.counts.controlPass) {
    throw "Accessibility checks failed. See $work/summary.json"
  }
} finally { Pop-Location }

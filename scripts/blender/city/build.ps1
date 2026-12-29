param([string]$Blender = 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe')
$ErrorActionPreference = 'Stop'
Push-Location (Resolve-Path "$PSScriptRoot\..\..\..")
$prior = $env:NODE_ENV
try {
    if (-not (Test-Path -LiteralPath $Blender)) { throw "Blender introuvable. Utiliser -Blender pour préciser le chemin." }
    $cache = '.cache/ville-blender'
    New-Item -Type Directory -Force $cache | Out-Null
    if (-not (Test-Path -LiteralPath "$cache/node_modules/@napi-rs/canvas")) {
        npm install --prefix $cache --no-save --no-audit --no-fund @napi-rs/canvas@1.2.1
        if ($LASTEXITCODE) { throw 'Installation de Canvas impossible' }
    }
    $env:NODE_ENV = 'production'
    node -e "require('esbuild').buildSync({entryPoints:['scripts/blender/city/extract.tsx'],bundle:true,packages:'external',platform:'node',outfile:'.cache/ville-blender/extract.cjs'})"
    if ($LASTEXITCODE) { throw 'Compilation impossible' }
    node .cache/ville-blender/extract.cjs
    if ($LASTEXITCODE) { throw 'Extraction impossible' }
    $flags = @('-b','--factory-startup','--disable-autoexec','--offline-mode','--python-exit-code','1')
    foreach ($part in 'library','cities') {
        & $Blender @flags -P "$PSScriptRoot/build.py" '--' $part
        if ($LASTEXITCODE) { throw "Erreur Blender dans $part" }
    }
    & $Blender @flags -P "$PSScriptRoot/check.py"
    if ($LASTEXITCODE) { throw 'Validation impossible' }
    $output = 'out/blender/whatif-ville'
    Copy-Item -LiteralPath "$PSScriptRoot/Lire-moi.txt" -Destination $output
    Compress-Archive -LiteralPath $output -DestinationPath 'out/blender/WhatIf-Ville.zip' -Force
} finally {
    $env:NODE_ENV = $prior
    Pop-Location
}

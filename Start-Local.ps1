$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

# Reuse the isolated cluster prepared for this workspace, if present.
if (Test-Path -LiteralPath '.local/pgdata/PG_VERSION') {
    $pgControl = (Get-Command pg_ctl -ErrorAction SilentlyContinue).Source
    if (-not $pgControl) {
        $pgControl = 'C:\Program Files\PostgreSQL\19\bin\pg_ctl.exe'
    }
    if (-not (Test-Path -LiteralPath $pgControl)) {
        throw 'PostgreSQL pg_ctl was not found. Add your PostgreSQL bin directory to PATH.'
    }
    & $pgControl -D '.local/pgdata' status
    if ($LASTEXITCODE -ne 0) {
        & $pgControl -D '.local/pgdata' -l '.local/postgres.log' -o '-p 55439 -h 127.0.0.1' -w start
        if ($LASTEXITCODE -ne 0) { throw 'Could not start the workspace PostgreSQL database.' }
    }
}
if (-not (Test-Path -LiteralPath '.env')) { throw 'Configure .env using .env.example first.' }
npm run build
if ($LASTEXITCODE -ne 0) { throw 'The build failed.' }
Write-Host 'Open http://127.0.0.1:3010 after the server starts. Keep this terminal open.'
npm start


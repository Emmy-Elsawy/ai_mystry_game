# Starts backend (:8000) in a new window and frontend (:3000) here. Run the installs from README.md once first.
$root = $PSScriptRoot
$backendPython = Join-Path $root "backend\.venv\Scripts\python.exe"
if (-not (Test-Path -LiteralPath $backendPython)) { $backendPython = "py" }
Start-Process powershell -ArgumentList "-NoExit","-Command","Set-Location -LiteralPath '$root\backend'; & '$backendPython' -m uvicorn app.main:app --reload --port 8000"
Set-Location "$root\frontend"; npm run dev

$procs = Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" -ErrorAction SilentlyContinue |
  Where-Object { $_.CommandLine -match 'sim_uji_server2' }
foreach ($p in $procs) { Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Process -WindowStyle Hidden -FilePath 'powershell.exe' -ArgumentList @(
  '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'C:\Users\Bobogreen\AppData\Local\Temp\sim_uji_server2.ps1'
)
Start-Sleep -Seconds 3
try {
  $r = Invoke-WebRequest -Uri 'http://127.0.0.1:8788/' -Method POST -Body '{"action":"auth.config","token":"","payload":{}}' -ContentType 'text/plain;charset=utf-8' -UseBasicParsing -TimeoutSec 5
  Write-Output "mock OK $($r.StatusCode)"
} catch {
  Write-Output "mock FAIL $($_.Exception.Message)"
}
param(
  [string]$Base = 'https://prolink-api-gr9r.onrender.com/api/v1'
)

# Prueba de humo de la API desplegada: auth, finanzas, 50/30/20, sync
# idempotente, validaciones y aislamiento entre usuarios.
# Uso: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/e2e-api.ps1
# Requiere que la API y Atlas esten arriba. Crea dos usuarios qa.* de prueba.

$ErrorActionPreference = 'Stop'
$stamp = Get-Date -Format 'HHmmss'
$emailA = "qa.a.$stamp@prolink.test"
$emailB = "qa.b.$stamp@prolink.test"
$password = 'Clave12345!'
$script:results = @()

function Call($method, $path, $body, $token) {
  $headers = @{}
  if ($token) { $headers['Authorization'] = "Bearer $token" }
  $p = @{ Method = $method; Uri = "$Base$path"; Headers = $headers; TimeoutSec = 90 }
  if ($null -ne $body) {
    $p['ContentType'] = 'application/json'
    $p['Body'] = ($body | ConvertTo-Json -Depth 8 -Compress)
  }
  try {
    $data = Invoke-RestMethod @p
    return @{ ok = $true; status = 200; data = $data; error = $null }
  } catch {
    $code = 0
    if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode }
    $msg = $_.ErrorDetails.Message
    if (-not $msg) { $msg = $_.Exception.Message }
    return @{ ok = $false; status = $code; data = $null; error = $msg }
  }
}

function Check($name, $pass, $detail) {
  $script:results += [pscustomobject]@{
    Prueba    = $name
    Resultado = $(if ($pass) { 'PASS' } else { 'FAIL' })
    Detalle   = $detail
  }
}

$r = Call 'GET' '/health' $null $null
Check 'Health responde ok y db up' ($r.ok -and $r.data.status -eq 'ok' -and $r.data.db -eq 'up') "status=$($r.status) body=$($r.data | ConvertTo-Json -Compress)"

$r = Call 'POST' '/auth/register' @{ name = 'QA Demo A'; email = $emailA; password = $password } $null
Check 'Registro de usuario' ($r.ok -and $r.data.token) "status=$($r.status) email=$emailA"
$tokenA = $r.data.token

$r = Call 'GET' '/finance/transactions?month=2026-12' $null $null
Check 'Sin token devuelve 401' ($r.status -eq 401) "status=$($r.status)"

$incomeId = [guid]::NewGuid().ToString()
$r = Call 'POST' '/finance/transactions' @{ clientId = $incomeId; type = 'income'; amountCop = 2050000; description = 'Salario demo'; date = '2026-12-01T12:00:00.000Z' } $tokenA
Check 'Crear ingreso 2.050.000' ($r.ok -and $r.data.amountCop -eq 2050000) "status=$($r.status)"

$expenseId = [guid]::NewGuid().ToString()
$r = Call 'POST' '/finance/transactions' @{ clientId = $expenseId; type = 'expense'; bucket = 'needs'; amountCop = 200000; description = 'Arriendo demo'; date = '2026-12-01T12:00:00.000Z' } $tokenA
Check 'Crear gasto 200.000 en needs' ($r.ok -and $r.data.bucket -eq 'needs') "status=$($r.status)"

$r = Call 'GET' '/finance/summary?month=2026-12' $null $tokenA
$needs = $r.data.buckets | Where-Object { $_.bucket -eq 'needs' }
$wants = $r.data.buckets | Where-Object { $_.bucket -eq 'wants' }
$savings = $r.data.buckets | Where-Object { $_.bucket -eq 'savings' }
Check 'Ingreso del mes = 2.050.000' ($r.data.incomeCop -eq 2050000) "incomeCop=$($r.data.incomeCop)"
Check 'Meta needs = 1.025.000 (50%)' ($needs.targetCop -eq 1025000) "target=$($needs.targetCop)"
Check 'Meta wants = 615.000 (30%)' ($wants.targetCop -eq 615000) "target=$($wants.targetCop)"
Check 'Meta savings = 410.000 (20%)' ($savings.targetCop -eq 410000) "target=$($savings.targetCop)"
Check 'Gastado needs = 200.000' ($needs.spentCop -eq 200000) "spent=$($needs.spentCop)"
Check 'Saldo needs = 825.000' ($needs.remainingCop -eq 825000) "remaining=$($needs.remainingCop)"

$syncId = [guid]::NewGuid().ToString()
$batch = @{ transactions = @(
    @{ clientId = $syncId; type = 'expense'; bucket = 'wants'; amountCop = 50000; description = 'Cine demo'; date = '2026-12-01T12:00:00.000Z' }
  ) }
$r1 = Call 'POST' '/finance/transactions/sync' $batch $tokenA
Check 'Sync crea 1 movimiento' ($r1.ok -and $r1.data.created -eq 1) "created=$($r1.data.created)"
$r2 = Call 'POST' '/finance/transactions/sync' $batch $tokenA
Check 'Sync repetido no duplica' ($r2.ok -and $r2.data.created -eq 0 -and $r2.data.duplicates -eq 1) "created=$($r2.data.created) duplicates=$($r2.data.duplicates)"

$r = Call 'GET' '/finance/transactions?month=2026-12' $null $tokenA
Check 'Listado devuelve 3 movimientos' ($r.ok -and $r.data.items.Count -eq 3) "items=$($r.data.items.Count)"

$r = Call 'POST' '/finance/transactions' @{ clientId = [guid]::NewGuid().ToString(); type = 'expense'; amountCop = 1000; description = 'x'; date = '2026-12-01T12:00:00.000Z' } $tokenA
Check 'Gasto sin bucket = 400' ($r.status -eq 400) "status=$($r.status)"
$r = Call 'POST' '/finance/transactions' @{ clientId = [guid]::NewGuid().ToString(); type = 'income'; amountCop = 0; description = 'x'; date = '2026-12-01T12:00:00.000Z' } $tokenA
Check 'Monto 0 = 400' ($r.status -eq 400) "status=$($r.status)"
$r = Call 'GET' '/finance/summary?month=2026-13' $null $tokenA
Check 'Mes 2026-13 = 400' ($r.status -eq 400) "status=$($r.status)"
$many = @{ transactions = @(1..101 | ForEach-Object { @{ clientId = [guid]::NewGuid().ToString(); type = 'income'; amountCop = 1000; description = 'x'; date = '2026-12-01T12:00:00.000Z' } }) }
$r = Call 'POST' '/finance/transactions/sync' $many $tokenA
Check 'Lote de 101 = 400' ($r.status -eq 400) "status=$($r.status)"

$r = Call 'POST' '/auth/register' @{ name = 'QA Demo B'; email = $emailB; password = $password } $null
$tokenB = $r.data.token
$r = Call 'GET' '/finance/transactions?month=2026-12' $null $tokenB
Check 'Usuario B no ve datos de A' ($r.ok -and $r.data.items.Count -eq 0) "items=$($r.data.items.Count)"

$r = Call 'POST' '/auth/login' @{ email = $emailA; password = $password } $null
Check 'Login devuelve token' ($r.ok -and $r.data.token) "status=$($r.status)"

$script:results | Format-Table -AutoSize -Wrap | Out-String -Width 200 | Write-Host
$pass = ($script:results | Where-Object { $_.Resultado -eq 'PASS' }).Count
$fail = ($script:results | Where-Object { $_.Resultado -eq 'FAIL' }).Count
Write-Host "RESUMEN: $pass PASS / $fail FAIL de $($script:results.Count) pruebas"
Write-Host "Usuario QA: $emailA"
if ($fail -gt 0) { exit 1 }

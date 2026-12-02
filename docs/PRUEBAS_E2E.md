# Pruebas del sistema · ProLink

Registro de las pruebas ejecutadas sobre la API desplegada y la lógica del
cliente. Sirve como evidencia para la sustentación y como línea base de
regresión.

## Entorno

| Elemento | Valor |
|---|---|
| API | `https://prolink-api-gr9r.onrender.com/api/v1` (Render, plan free) |
| Base de datos | MongoDB Atlas · base `prolink_prod` |
| Commit desplegado | `479bb9d` |
| Fecha de ejecución | 2026-12-02 |
| Cliente | Expo SDK 58 / React Native 0.88 |

## Resultado general

| Suite | Comando | Resultado |
|---|---|---|
| API desplegada (E2E) | `scripts/e2e-api.ps1` | **20 / 20 PASS** |
| Lógica del cliente | `cd mobile && npm test` | **19 / 19 PASS** |
| Lógica de finanzas (backend) | `cd prolink-api && npm test` | **33 / 33 PASS** |

**Total: 72 pruebas automatizadas en verde.**

## 1. API desplegada

| # | Caso | Esperado | Obtenido |
|---|---|---|---|
| 1 | `GET /health` | `200` con `db: up` | PASS |
| 2 | Registro de usuario | `200` con token | PASS |
| 3 | Finanzas sin token | `401` | PASS |
| 4 | Crear ingreso de $2.050.000 | `200` y monto guardado | PASS |
| 5 | Crear gasto de $200.000 en `needs` | `200` y bucket correcto | PASS |
| 6 | Resumen del mes | ingreso = 2.050.000 | PASS |
| 7 | Meta `needs` (50%) | 1.025.000 | PASS |
| 8 | Meta `wants` (30%) | 615.000 | PASS |
| 9 | Meta `savings` (20%) | 410.000 | PASS |
| 10 | Gastado en `needs` | 200.000 | PASS |
| 11 | Saldo de `needs` | 825.000 | PASS |
| 12 | Sync crea 1 movimiento | `created: 1` | PASS |
| 13 | Sync repetido con el mismo `clientId` | `created: 0`, `duplicates: 1` | PASS |
| 14 | Listado del mes | 3 movimientos | PASS |
| 15 | Gasto sin `bucket` | `400` | PASS |
| 16 | Monto 0 | `400` | PASS |
| 17 | Mes `2026-13` | `400` | PASS |
| 18 | Lote de 101 movimientos | `400` | PASS |
| 19 | Usuario B no ve datos de A | 0 movimientos | PASS |
| 20 | Login del usuario A | token válido | PASS |

### Cómo reproducir

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/e2e-api.ps1
```

El script crea dos usuarios `qa.*@prolink.test` en la base de producción. Son
desechables; se pueden borrar desde Atlas cuando ya no se necesiten.

## 2. Lógica del cliente

`mobile/test/logic.test.ts` cubre las funciones puras que sostienen la demo:

| Área | Casos |
|---|---|
| Formato de montos | `1.025.000` → 1025000; `$ 200.000` → 200000; vacío y texto → 0 |
| Fechas | `DD/MM/AAAA` válido; `31/02/2026` inválido; `YYYY-MM-DD` rechazado |
| Meses | cambio de año en ambos sentidos; mes actual local |
| 50/30/20 | reparto exacto de 2.050.000; residuo en ahorro |
| Estados | `ok`, `warning` (80%), `exceeded`; sin división por cero |
| Resumen local | solo cuenta el mes pedido; incluye pendientes offline |
| Compatibilidad | 0 habilidades → 40%; todas → 100%; 4 de 5 → 88%; ignora mayúsculas y espacios |

## 3. Observaciones

1. **Fecha sin hora.** La API acepta `date` en ISO completo. Si un cliente envía
   solo `YYYY-MM-DD`, se interpreta como medianoche UTC y en hora Colombia cae
   el día anterior; el movimiento aparece en el mes equivocado. La app móvil
   siempre envía mediodía local (`todayAtNoonIso`), así que no le afecta. Se
   recomienda normalizar la fecha en el servidor.
2. **Plan free de Render.** La primera petición tras 15 minutos de inactividad
   tarda ~30 s. Para la demo, abrir la app con anticipación.
3. **Usuarios de prueba.** El script deja usuarios `qa.*` en `prolink_prod`.
   No afectan la demo, pero conviene limpiarlos.
4. **Cobertura pendiente.** No hay pruebas automáticas de UI (E2E con
   Playwright) ni de PDF en dispositivo físico; esos casos siguen siendo
   manuales.

# Guía de presentación de ProLink

> Cómo presentar el proyecto en **10–12 minutos**, qué decir en cada bloque, qué mostrar en la demo y qué hacer si algo falla.
>
> Documento complementario: [`GUIA_PROYECTO.md`](./GUIA_PROYECTO.md) (arquitectura, carpetas, flujos y glosario técnico).

---

## 0. Checklist 10 minutos antes

Marca cada punto antes de empezar:

- [ ] API levantada: `http://localhost:4000/api/v1/health` responde `{"status":"ok","db":"up"}`.
- [ ] `npm run check:db` (en `prolink-api`) confirma conexión a Atlas.
- [ ] La IP pública actual está autorizada en **Atlas → Security → Network Access**.
- [ ] Expo levantado y el celular conectado, o la versión web abierta en `http://localhost:8081`.
- [ ] Modo demo probado de principio a fin.
- [ ] Cuenta real probada (`edwin@test.com` / `Clave12345`) o una cuenta propia.
- [ ] Notificaciones del celular y del PC silenciadas.
- [ ] Tienes abierta esta guía y, si te preguntan por el código, `GUIA_PROYECTO.md`.
- [ ] Plan B listo: capturas o video corto de la demo por si falla la red.

Comandos útiles:

```powershell
# API
cd prolink-api
npm run dev

# App
cd mobile
npx expo start -c

# Salud de la API
Invoke-RestMethod http://localhost:4000/api/v1/health
```

---

## 1. Estructura recomendada (10–12 minutos)

| Tiempo | Bloque | Qué muestras |
|---|---|---|
| 0:00–1:00 | Problema y propuesta | Una diapositiva con el problema y los 3 módulos |
| 1:00–2:00 | Usuario y alcance | Estudiante universitario, ofertas, CV y finanzas |
| 2:00–3:30 | Arquitectura y stack | Diagrama app → API → Atlas y la estructura de carpetas |
| 3:30–5:30 | Demo: empleabilidad | Login, dashboard, ofertas, detalle y postulación |
| 5:30–7:00 | Demo: hoja de vida | Edición, completitud y PDF |
| 7:00–9:30 | Demo: finanzas y offline | 50/30/20, metas, nuevo movimiento y sincronización |
| 9:30–10:45 | Código y decisiones | Archivos clave y por qué se eligió cada tecnología |
| 10:45–12:00 | Cierre y preguntas | Lo que funciona, lo que sigue y preguntas |

Si solo tienes **5 minutos**, usa esta versión:

| Tiempo | Bloque |
|---|---|
| 0:00–0:45 | Problema, solución y módulos |
| 0:45–1:30 | Arquitectura en una frase + diagrama |
| 1:30–4:00 | Demo: ofertas → CV → finanzas → offline |
| 4:00–5:00 | Decisiones clave y cierre |

---

## 2. Guion por bloques

### 2.1 Apertura (1 minuto)

**Qué dices:**

> “ProLink es una app móvil para estudiantes universitarios que buscan su primera práctica. Resuelve tres problemas: las ofertas están dispersas, el estudiante no sabe qué habilidades le faltan y, cuando empieza a recibir un auxilio, no tiene un presupuesto claro.
>
> La app concentra ofertas con compatibilidad, hoja de vida y finanzas personales con la regla 50/30/20.”

**Qué muestras:** una diapositiva con el problema y los tres módulos. No abras la app todavía.

### 2.2 Usuario y alcance (1 minuto)

**Qué dices:**

> “El usuario principal es un estudiante de últimos semestres. En esta entrega el backend implementa autenticación y finanzas; ofertas, postulaciones y hoja de vida funcionan con datos locales para poder demostrar el flujo completo. La app está preparada para conectar esos módulos al backend después.”

**Por qué decirlo:** deja claro el alcance real y evita que una pregunta sobre “por qué ofertas no está en la base” parezca un olvido.

### 2.3 Arquitectura y stack (1.5 minutos)

**Qué dices:**

> “La app está hecha con Expo SDK 58, React Native y Expo Router. Las pantallas viven en `src/app`, el estado global en `src/context`, la infraestructura en `src/lib` y los datos de ejemplo en `src/data`.
>
> El backend es Express con TypeScript y MongoDB Atlas. Las rutas llaman a controladores, los controladores validan con Zod y usan servicios puros, y los modelos de Mongoose persisten en Atlas.
>
> La dirección de dependencias es siempre la misma: la pantalla llama a un hook, el hook habla con el contexto, y el contexto habla con la API o con AsyncStorage.”

**Qué muestras:** el diagrama de arquitectura de `GUIA_PROYECTO.md` o una diapositiva con:

```text
Expo Router → Context → lib/api → Express → MongoDB Atlas
```

**Frase clave:** “La pantalla no sabe cómo se guarda ni cómo se consulta; solo usa `useAuth`, `useFinance`, `useCV` o `useOffers`.”

### 2.4 Demo: empleabilidad (2 minutos)

| Paso | Qué haces | Qué dices |
|---|---|---|
| 1 | Abres la app en el login | “Al arrancar, la app restaura la sesión; si no hay token, Expo Router muestra el grupo `(auth)`.” |
| 2 | Pulsas **Explorar la app en modo demo** | “El modo demo usa un usuario local y datos de ejemplo, sin depender de Atlas ni de la API. Es ideal para presentar.” |
| 3 | Dashboard | “El inicio resume postulaciones activas, ofertas guardadas, mejor match y el estado del presupuesto.” |
| 4 | Ofertas → buscas “frontend” | “El buscador filtra por cargo, empresa, sector, ciudad y habilidades.” |
| 5 | Abres una oferta | “El match es 40% base por el perfil universitario y 60% por habilidades del CV. Aquí se ven las que ya tengo y las que me faltan.” |
| 6 | Guardas y te postulas | “Guardadas y postulaciones se persisten por usuario; no se puede postular dos veces a la misma oferta.” |
| 7 | Mis postulaciones | “Cada postulación tiene estado: enviada, en revisión, entrevista o no seleccionada.” |

**Resultado esperado:** la oferta queda guardada, la postulación aparece en la lista y el contador del dashboard cambia.

### 2.5 Demo: hoja de vida (1.5 minutos)

| Paso | Qué haces | Qué dices |
|---|---|---|
| 1 | Perfil → Mi hoja de vida | “La completitud se calcula con 9 verificaciones: datos personales, resumen, habilidades, experiencia y educación.” |
| 2 | Editas una sección | “Al guardar, el contexto actualiza el CV y recalcula el porcentaje.” |
| 3 | Descargas el PDF | “Se construye HTML con estilos inline, se genera el PDF con `expo-print` y se comparte con la hoja nativa del sistema.” |

**Si preguntan por el PDF en web:** “En web se imprime un iframe aislado para que el PDF sea el CV y no la app.”

### 2.6 Demo: finanzas y offline (2.5 minutos)

| Paso | Qué haces | Qué dices |
|---|---|---|
| 1 | Finanzas | “El resumen viene de la API si no hay pendientes; si hay movimientos locales, se calcula en el cliente.” |
| 2 | Regla 50/30/20 | “El ingreso se reparte en 50% necesidades, 30% deseos y 20% ahorro. El ahorro absorbe el residuo para que los tres sumen exactamente el ingreso.” |
| 3 | Metas | “Las metas son locales: nombre, objetivo, ahorrado y fecha límite.” |
| 4 | Nuevo movimiento | “Registro un gasto de $200.000 en necesidades.” |
| 5 | Activas modo avión y guardas otro | “El movimiento se guarda localmente con `pending: true`; la UI se actualiza de inmediato.” |
| 6 | Vuelves a Finanzas | “El badge muestra los pendientes y el resumen local incluye lo que aún no está en el servidor.” |
| 7 | Quitas modo avión y sincronizas | “Al volver la red, se envía el lote. El `clientId` UUID y el upsert hacen que reintentar no duplique.” |

**Resultado esperado:** el movimiento pendiente aparece, el badge lo indica y, al sincronizar, desaparece el aviso sin duplicarse.

### 2.7 Código y decisiones (1.5 minutos)

No leas línea por línea. Abre estos archivos y señala:

| Archivo | Qué explicas |
|---|---|
| `mobile/src/app/_layout.tsx` | Providers y `Stack.Protected` para proteger rutas |
| `mobile/src/context/FinanceContext.tsx` | `addTransaction`, `syncPending`, `mergeServerTransactions` |
| `mobile/src/lib/api.ts` | URL base, `ApiError`, token y timeout |
| `prolink-api/src/routes/index.ts` | Tabla de endpoints y `requireAuth` |
| `prolink-api/src/controllers/finance.controller.ts` | Validación con Zod y upsert idempotente |
| `prolink-api/src/services/budget.service.ts` | Regla 50/30/20 pura y testeable |
| `prolink-api/src/models/Transaction.ts` | Índice único `(userId, clientId)` |

**Frases clave:**

- “Expo Router convierte archivos en rutas; los grupos `(auth)` y `(tabs)` no cambian la URL.”
- “Cada contexto tiene una responsabilidad: auth, CV, ofertas o finanzas.”
- “El servidor es la fuente de verdad para lo sincronizado; lo pendiente vive en el dispositivo.”
- “El `clientId` hace la sincronización idempotente.”
- “La lógica 50/30/20 está separada de Express y de MongoDB para poder probarla sola.”

### 2.8 Cierre (30 segundos)

**Qué dices:**

> “Quedó implementado el flujo completo de empleabilidad, hoja de vida y finanzas, con autenticación real, API en Express, MongoDB Atlas y modo offline. Lo siguiente sería mover ofertas, postulaciones y CV al backend, agregar refresh tokens y pruebas E2E. ¿Qué les gustaría revisar?”

---

## 3. Plan B

| Si falla… | Qué haces | Qué dices |
|---|---|---|
| Atlas o la API | Muestras `/health` con `db: down` y pasas a modo demo | “La app está diseñada para seguir funcionando sin red; el modo demo usa datos locales.” |
| Expo Go o el celular | Abres la versión web en `http://localhost:8081` | “El mismo bundle de React Native corre en web para revisión rápida; las confirmaciones y la postulación también funcionan.” |
| El PDF en web | Explicas que en web se abre el diálogo de impresión y eliges “Guardar como PDF” | “En el celular el PDF se genera con `expo-print` y se comparte con la hoja del sistema; en web se usa la impresión del navegador.” |
| El PDF | Muestras el PDF ya generado o explicas el flujo | “La generación es local; si el sistema no tiene un visor, el archivo queda en caché.” |
| La sincronización | Explicas el flujo con el badge y el `clientId` | “No dependemos de que la red esté perfecta: primero se guarda y luego se sincroniza.” |
| Una pregunta que no sabes | La ubicas en el código | “Esa parte está en `FinanceContext`; si quieres la revisamos juntos.” |

**Regla de oro:** nunca te quedes esperando una petición de red en vivo. Si algo tarda más de 5 segundos, cambia al plan B y sigue.

---

## 4. Preguntas probables y respuestas cortas

| Pregunta | Respuesta corta |
|---|---|
| ¿Por qué Expo y no React Native CLI? | Menos configuración nativa, módulos listos y Expo Go para probar rápido. |
| ¿Por qué Expo Router? | Rutas por archivo, layouts anidados, deep links y protección de grupos con `Stack.Protected`. |
| ¿Por qué Context y no Redux? | El estado está separado por dominio y no es enorme; Context cubre la necesidad con menos boilerplate. |
| ¿Por qué AsyncStorage y no SQLite? | Los datos son JSON pequeños por usuario; SQLite sería útil con consultas complejas o más volumen. |
| ¿Dónde se guarda el token? | SecureStore en nativo y `localStorage` en web; nunca en AsyncStorage. |
| ¿Cómo evitan duplicados offline? | `clientId` UUID + upsert por `(userId, clientId)` + índice único. |
| ¿Qué pasa si la API está caída? | El movimiento se guarda local con `pending: true`, el resumen se calcula en el cliente y se sincroniza al volver la red. |
| ¿Cómo se calcula el 50/30/20? | 50% necesidades, 30% deseos, 20% ahorro; el ahorro absorbe el residuo. |
| ¿Por qué montos enteros? | El peso colombiano no usa centavos en la práctica y se evitan errores de punto flotante. |
| ¿Por qué fechas al mediodía? | Para que un cambio de zona horaria no mueva el gasto de día o de mes. |
| ¿Cómo se protege una ruta? | En el cliente con `Stack.Protected`; en el servidor con `requireAuth` y JWT. |
| ¿Cómo se separan los datos de dos usuarios? | Cada contexto usa un `scope` en la clave de almacenamiento. |
| ¿Cómo funciona el modo demo? | Usuario local `demo`, sin token, con datos de ejemplo y claves `:demo`. |
| ¿Cómo se calcula el match? | `40 + 60 * (habilidades coincidentes / requeridas)`, normalizando tildes y mayúsculas. |
| ¿Por qué ofertas y CV son locales? | El backend de esta entrega se enfocó en auth y finanzas; la app quedó preparada para conectarlos después. |
| ¿Qué mejorarían? | Backend de ofertas/CV, tipos compartidos, refresh tokens, pruebas E2E y CI/CD. |

Para respuestas más detalladas, usa la sección 13 de `GUIA_PROYECTO.md`.

---

## 5. Frases que conviene memorizar

1. “La pantalla no sabe cómo se guarda; solo llama a un hook.”
2. “Expo Router convierte archivos en rutas.”
3. “El servidor manda para lo sincronizado; lo pendiente vive en el dispositivo.”
4. “El `clientId` hace que reintentar no duplique.”
5. “El ahorro absorbe el residuo para que los tres buckets sumen el ingreso.”
6. “La app no espera a la red: guarda local, muestra y sincroniza después.”
7. “La lógica de negocio está separada de Express y de MongoDB para poder probarla.”

---

## 6. Qué no hacer

- No leas el código línea por línea; señala el archivo y explica la responsabilidad.
- No pidas disculpas por lo que falta; preséntalo como alcance y trabajo futuro.
- No muestres logs de error ni la terminal con warnings.
- No dependas de una sola conexión: ten el modo demo y la versión web como respaldo.
- No dejes notificaciones activas durante la demo.
- No prometas funciones que no están implementadas.

---

## 7. Si son varios expositores

Una distribución posible:

| Persona | Bloque |
|---|---|
| 1 | Problema, usuario y propuesta |
| 2 | Arquitectura, stack y estructura de carpetas |
| 3 | Demo de empleabilidad y CV |
| 4 | Demo de finanzas, offline y cierre |

Frases de transición:

- “Ahora que vieron el flujo de empleabilidad, pasemos a la hoja de vida.”
- “Con el CV actualizado, veamos cómo se conecta con las finanzas.”
- “Para cerrar, revisemos las decisiones técnicas y lo que sigue.”

---

## 8. Cierre de 30 segundos

> “ProLink demuestra un flujo completo: el estudiante encuentra una oferta, mide su compatibilidad, postula, actualiza su hoja de vida y organiza su auxilio con la regla 50/30/20. La app funciona incluso sin red y el backend usa autenticación real con MongoDB Atlas. Lo siguiente es llevar ofertas, postulaciones y CV al servidor y agregar pruebas E2E.”

---

## 9. Estado verificado de la entrega

Pruebas ejecutadas el **11 de noviembre de 2026**:

| Qué se probó | Resultado |
|---|---|
| `prolink-api`: `npm run typecheck` | Sin errores |
| `prolink-api`: `npm test` | 4/4 pruebas OK |
| `prolink-api`: `npm run check:db` | Conexión a Atlas OK (IPv4) |
| `GET /api/v1/health` | `{"status":"ok","db":"up"}` |
| Login real (`edwin@test.com`) | OK |
| `GET /finance/summary?month=2026-11` | OK |
| `POST /finance/transactions` | OK |
| Regla 50/30/20 con ingreso de $1.000.000 | 500.000 / 300.000 / 200.000 (suma exacta) |
| `POST /finance/transactions/sync` repetido | `created=1`, luego `duplicates=1` (idempotente) |
| Validaciones | 400 con monto 0 y con mes inválido; 401 sin token |
| App web: login, ofertas, búsqueda, postulación | OK |
| App web: edición de CV y guardado | OK |
| App web: registrar movimiento contra la API | OK |
| Cola offline desde la UI | Se guarda `pending: true`, badge de pendientes y sincroniza al volver la API |
| `mobile`: `npx tsc --noEmit` | Sin errores |
| `mobile`: `npx expo lint` | Sin errores |
| `mobile`: `npx expo-doctor` | 20/20 |
| `mobile`: `npx expo export --platform android` | Exportación OK |
| Limpieza | Sin usuarios ni movimientos de prueba en la base |

> Si `npx expo-doctor` falla con `Cannot find module '@expo/env'`, es un problema del paquete descargado por `npx`. Ejecutar `npx --yes expo-doctor@1.21.6`.

---

**Último consejo:** ensaya la demo una vez con cronómetro. Si a la primera pasas de 12 minutos, recorta la parte de código y deja más tiempo para las preguntas.

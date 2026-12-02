# Guion para 4 expositores — ProLink

> Reparto de la presentación de **10–12 minutos** entre 4 personas, con el código exacto que cada una debe mostrar.
>
> Complementos: [`GUIA_PRESENTACION.md`](./GUIA_PRESENTACION.md) (plan B y preguntas) y [`GUIA_PROYECTO.md`](./GUIA_PROYECTO.md) (arquitectura y detalle técnico).

---

## 1. Reparto y tiempos

| Tiempo | Persona | Bloque | Código que muestra |
|---|---|---|---|
| 0:00–1:30 | **1** | Problema, usuario y alcance | `AuthContext` (modo demo) |
| 1:30–3:30 | **2** | Arquitectura, stack y seguridad | `_layout.tsx`, `lib/api.ts`, `middleware/auth.ts` |
| 3:30–6:30 | **3** | Demo empleabilidad + hoja de vida | `offers.ts`, `OffersContext.tsx`, `cv/index.tsx` |
| 6:30–10:00 | **4** | Demo finanzas + offline | `budget.service.ts`, `finance.controller.ts`, `Transaction.ts`, `FinanceContext.tsx` |
| 10:00–11:00 | **4** | Cierre y trabajo futuro | — |
| 11:00–12:00 | **Todos** | Preguntas | Según la tabla de la sección 8 |

**Regla:** cada persona habla ~2.5 minutos y muestra **máximo 2 archivos**. No se lee código línea por línea; se señala el archivo y se explica la responsabilidad.

---

## 2. Antes de empezar (10 minutos antes)

```powershell
# Salud de la API en producción (hazlo 5 minutos antes)
Invoke-RestMethod https://prolink-api-gr9r.onrender.com/api/v1/health

# Solo si no hay internet en el aula: API local
cd prolink-api
npm run dev

# App
cd mobile
npx expo start -c
```

- [ ] `https://prolink-api-gr9r.onrender.com/api/v1/health` responde `{"status":"ok","db":"up"}`.
- [ ] Si usas la API local, `http://localhost:4000/api/v1/health` responde igual.
- [ ] La app abre en el APK instalado, en Expo Go o en `http://localhost:8081` (web).
- [ ] Cuenta real lista: `edwin@test.com` / `Clave12345`.
- [ ] **Sembrar la cuenta real antes de presentar:** iniciar sesión y pulsar **“Cargar datos de ejemplo”** una sola vez en Finanzas. Así la demo de finanzas arranca con datos y sin esperas.
- [ ] Modo demo probado (ofertas, CV, postulación).
- [ ] Dos pestañas abiertas en el navegador:
  - Pestaña A: modo demo (para la Persona 3).
  - Pestaña B: sesión real (para la Persona 4).
- [ ] Notificaciones del PC y del celular silenciadas.
- [ ] Terminales con warnings cerradas o minimizadas.

> **Importante:** en **modo demo** los movimientos pendientes **no se sincronizan** (no hay token). La demo de sincronización offline se hace con la **cuenta real**, en la pestaña B.

---

## 3. Persona 1 — Problema, usuario y alcance (1.5 min)

**Qué dice (memorizar, no leer):**

> “ProLink es una app móvil para estudiantes universitarios que buscan su primera práctica. Hoy las ofertas están dispersas, el estudiante no sabe qué habilidades le faltan y, cuando empieza a recibir un auxilio, no tiene un presupuesto claro.
>
> La app resuelve eso en tres módulos: ofertas con porcentaje de compatibilidad, hoja de vida exportable a PDF y finanzas personales con la regla 50/30/20.
>
> El usuario principal es un estudiante de últimos semestres. En esta entrega el backend implementa autenticación y finanzas; ofertas, postulaciones y hoja de vida funcionan con datos locales para demostrar el flujo completo, y la app quedó preparada para conectarlos después.”

**Qué muestra:** una diapositiva con el problema y los 3 módulos. Todavía no abre la app.

**Código (30 segundos, opcional):** `mobile/src/context/AuthContext.tsx`

```ts
// El modo demo es un usuario local: no hay token ni llamadas a la API.
const DEMO_USER: User = {
  id: 'demo',
  name: 'Laura Gómez',
  email: 'laura.gomez@uniajc.edu.co',
};
```

Y la idea clave: **cada usuario tiene su propio espacio de datos** (`prolink.*:${scope}`), así la demo nunca mezcla datos con la cuenta real.

**Pregunta que debe poder responder:** “¿Por qué ofertas y CV son locales?”
→ “El backend de esta entrega se enfocó en autenticación y finanzas; la app ya tiene la capa de contexto lista para mover esos módulos a la API.”

---

## 4. Persona 2 — Arquitectura, stack y seguridad (2 min)

**Qué dice:**

> “La app está hecha con Expo SDK 58, React Native y Expo Router. Las pantallas viven en `src/app`, el estado global en `src/context`, la infraestructura en `src/lib` y los datos de ejemplo en `src/data`.
>
> El backend es Express con TypeScript y MongoDB Atlas. Las rutas llaman a controladores, los controladores validan con Zod y usan servicios puros, y los modelos de Mongoose persisten en Atlas.
>
> La dirección de dependencias es siempre la misma: la pantalla llama a un hook, el hook habla con el contexto, y el contexto habla con la API o con AsyncStorage.”

**Diagrama para la diapositiva:**

```text
Expo Router → Context → lib/api → Express → MongoDB Atlas
```

**Código 1 — rutas protegidas:** `mobile/src/app/_layout.tsx`

```tsx
<Stack.Protected guard={!isAuthenticated}>
  <Stack.Screen name="(auth)" />
</Stack.Protected>
<Stack.Protected guard={isAuthenticated}>
  <Stack.Screen name="(tabs)" />
  <Stack.Screen name="ofertas/[id]" />
  <Stack.Screen name="finanzas/nuevo" options={{ presentation: 'modal' }} />
</Stack.Protected>
```

> “Expo Router convierte archivos en rutas y `Stack.Protected` decide qué grupo se puede ver según la sesión.”

**Código 2 — cliente HTTP:** `mobile/src/lib/api.ts`

```ts
const host = Constants.expoConfig?.hostUri?.split(':')[0];
if (host && host !== 'localhost' && host !== '127.0.0.1') {
  return `http://${host}:4000/api/v1`;
}
```

> “La URL de la API se deduce del host de Metro; por eso el celular encuentra el backend en la misma Wi-Fi sin configurar la IP a mano. `EXPO_PUBLIC_API_URL` tiene prioridad.”

**Código 3 — autenticación en el servidor:** `prolink-api/src/middleware/auth.ts`

```ts
if (!header?.startsWith('Bearer ')) throw new AppError(401, 'Token requerido');
const payload = jwt.verify(header.slice(7), env.JWT_SECRET, { algorithms: ['HS256'] });
res.locals.userId = payload.sub;
```

> “El token se guarda en SecureStore en el celular y en `localStorage` en web. En el servidor, `requireAuth` valida el JWT y deja el `userId` disponible; ninguna ruta de finanzas responde sin token.”

**Preguntas que debe poder responder:**
- ¿Por qué Expo? → Menos configuración nativa, módulos listos y Expo Go para probar rápido.
- ¿Por qué Context y no Redux? → Estado separado por dominio, sin boilerplate extra.
- ¿Dónde vive el token? → SecureStore en nativo, `localStorage` en web; nunca en AsyncStorage.

---

## 5. Persona 3 — Demo empleabilidad y hoja de vida (3 min)

**Demo (2 min), en modo demo:**

| Paso | Acción | Qué dice |
|---|---|---|
| 1 | Login → **Explorar la app en modo demo** | “El modo demo usa un usuario local y datos de ejemplo; no depende de Atlas.” |
| 2 | Dashboard | “Resume postulaciones activas, ofertas guardadas, mejor match y presupuesto.” |
| 3 | Ofertas → buscar `frontend` | “Filtra por cargo, empresa, sector, ciudad y habilidades.” |
| 4 | Abrir **Frontend Jr.** | “El match es 40% base por el perfil universitario y 60% por habilidades del CV.” |
| 5 | **Postularme** | “Se confirma, se guarda por usuario y no permite postularse dos veces.” |
| 6 | **Mis postulaciones** | “Cada postulación tiene estado: enviada, en revisión, entrevista o no seleccionada.” |
| 7 | Perfil → **Mi hoja de vida** → editar | “La completitud se calcula con 9 verificaciones.” |
| 8 | **Descargar PDF** (en web: Guardar como PDF) | “Se genera HTML con estilos inline y se comparte con la hoja del sistema.” |

**Código 1 — compatibilidad:** `mobile/src/data/offers.ts`

```ts
export function matchScore(offer: Offer, cvSkills: string[]): number {
  if (!offer.skills.length) return 100;
  const owned = new Set(cvSkills.map(normalizeSkill));
  const matched = offer.skills.filter((skill) => owned.has(normalizeSkill(skill))).length;
  return Math.round(40 + (matched / offer.skills.length) * 60);
}
```

> “`normalizeSkill` quita tildes y mayúsculas: ‘Node.js’ y ‘nodejs’ cuentan igual.”

**Código 2 — no duplicar postulaciones:** `mobile/src/context/OffersContext.tsx`

```ts
const applyToOffer = useCallback((offer: Offer, matchPct: number): boolean => {
  if (applications.some((application) => application.offerId === offer.id)) return false;
  const application: Application = {
    id: Crypto.randomUUID(),
    offerId: offer.id,
    status: 'en_revision',
    appliedAt: new Date().toISOString(),
    matchPct,
  };
  setApplications((prev) => [application, ...prev]);
  return true;
}, [applications]);
```

**Código 3 — PDF:** `mobile/src/app/cv/index.tsx`

```ts
const html = buildCVHtml(cv);
if (Platform.OS === 'web') {
  await printHtmlOnWeb(html); // iframe aislado + print()
  return;
}
const { uri } = await Print.printToFileAsync({ html });
```

> “En el celular el PDF se genera con `expo-print`; en web se imprime un iframe aislado para que el PDF sea el CV y no la app.”

**Preguntas que debe poder responder:**
- ¿Cómo evitan postularse dos veces? → Se compara `offerId` antes de insertar.
- ¿Cómo se calcula el match? → `40 + 60 × (habilidades coincidentes / requeridas)`.
- ¿Dónde se guardan las postulaciones? → AsyncStorage, con clave por usuario.

---

## 6. Persona 4 — Demo finanzas, offline y backend (3.5 min)

**Demo (2 min), en la pestaña con la cuenta real:**

| Paso | Acción | Qué dice |
|---|---|---|
| 1 | Finanzas | “El resumen viene de la API: `GET /finance/summary?month=2026-11`.” |
| 2 | Regla 50/30/20 | “50% necesidades, 30% deseos, 20% ahorro. El ahorro absorbe el residuo para que sumen exacto.” |
| 3 | Nuevo movimiento: gasto $200.000 en necesidades | “Se envía a la API y el servidor queda como fuente de verdad.” |
| 4 | DevTools → Network → **Offline** (o modo avión en el celular) | “Ahora simulo pérdida de red.” |
| 5 | Nuevo movimiento: gasto $50.000 | “Se guarda local con `pending: true`; la UI se actualiza al instante.” |
| 6 | Volver a Finanzas | “El badge muestra los pendientes y el resumen local los incluye.” |
| 7 | Quitar **Offline** → **Sincronizar ahora** | “Se envía el lote; el `clientId` y el upsert hacen que reintentar no duplique.” |

**Código 1 — regla 50/30/20:** `prolink-api/src/services/budget.service.ts`

```ts
export function computeTargets(incomeCop: number): Record<Bucket, number> {
  const needs = Math.floor((incomeCop * RULE.needs) / 100);
  const wants = Math.floor((incomeCop * RULE.wants) / 100);
  return { needs, wants, savings: incomeCop - needs - wants };
}
```

> “Es lógica pura, sin Express ni MongoDB, y por eso se puede probar sola: 4 pruebas automáticas.”

**Código 2 — sincronización idempotente:** `prolink-api/src/controllers/finance.controller.ts`

```ts
await Transaction.bulkWrite(
  transactions.map((t) => ({
    updateOne: {
      filter: { userId, clientId: t.clientId },
      update: { $setOnInsert: { ...t, userId } },
      upsert: true,
    },
  })),
  { ordered: false },
);
```

**Código 3 — garantía en la base:** `prolink-api/src/models/Transaction.ts`

```ts
txSchema.index({ userId: 1, clientId: 1 }, { unique: true });
```

> “Aunque dos reintentos lleguen a la vez, el índice único impide el duplicado.”

**Código 4 — guardar primero, sincronizar después:** `mobile/src/context/FinanceContext.tsx`

```ts
const transaction: Transaction = {
  clientId: Crypto.randomUUID(),
  ...
  pending: true,
};
setTransactions((prev) => [transaction, ...prev]);

if (token && !isDemo && !isOffline) {
  try {
    await api.createTransaction(token, transaction);
    // pending: false
  } catch {
    // queda pendiente y se sincroniza luego
  }
}
```

> “La app nunca espera a la red: guarda local, muestra y sincroniza cuando puede. El servidor manda para lo ya sincronizado; lo pendiente vive en el dispositivo.”

**Cierre (30 segundos):**

> “ProLink demuestra un flujo completo: el estudiante encuentra una oferta, mide su compatibilidad, postula, actualiza su hoja de vida y organiza su auxilio con la regla 50/30/20. Funciona incluso sin red y el backend usa autenticación real con MongoDB Atlas. Lo siguiente es llevar ofertas, postulaciones y CV al servidor y agregar pruebas E2E.”

**Preguntas que debe poder responder:**
- ¿Cómo evitan duplicados offline? → `clientId` UUID + upsert + índice único.
- ¿Qué pasa si la API está caída? → Se guarda local con `pending: true` y se sincroniza al volver.
- ¿Por qué montos enteros? → El peso no usa centavos y se evitan errores de punto flotante.
- ¿Por qué fechas al mediodía? → Un cambio de zona horaria no mueve el gasto de día o de mes.
- ¿Quién manda si hay conflicto? → El servidor para lo sincronizado; lo pendiente se conserva local.

---

## 7. Transiciones entre expositores

- Persona 1 → 2: “Con el problema claro, veamos cómo está construido.”
- Persona 2 → 3: “Esa arquitectura se ve mejor en la app. Vamos a usarla.”
- Persona 3 → 4: “Con el CV actualizado, veamos cómo se conecta con las finanzas.”
- Persona 4 → cierre: “Para cerrar, revisemos qué quedó y qué sigue.”

---

## 8. Preguntas: quién responde

| Tema | Responde |
|---|---|
| Problema, usuarios, alcance, trabajo futuro | Persona 1 |
| Expo, Expo Router, Context, JWT, SecureStore, API, Atlas, IP | Persona 2 |
| Ofertas, match, postulaciones, CV, PDF, AsyncStorage | Persona 3 |
| 50/30/20, offline, `clientId`, duplicados, fechas, montos | Persona 4 |

Si la pregunta es de otra área, la persona la redirige: “Eso lo hizo mi compañero, te responde él.”

---

## 9. Plan B (decidir en menos de 5 segundos)

| Si falla… | Qué hace | Quién |
|---|---|---|
| El APK no está listo | Abre Expo Go con el QR del proyecto | 2 |
| Render duerme | Espera una vez (~30 s) o pasa a modo demo | 4 |
| Atlas o la API | Pasa a modo demo y muestra `/health` con `db: down` | 4 |
| La sincronización | Explica el badge y el `clientId`; sigue con el cierre | 4 |
| Expo Go o el celular | Abre `http://localhost:8081` | 2 |
| El PDF en web | Usa “Guardar como PDF” del navegador | 3 |
| Una pantalla no carga | Recarga; si sigue, usa la pestaña A (demo) | 3 |
| No saben una respuesta | “Está en `FinanceContext`; si quieres lo revisamos en el código.” | Todos |

**Regla de oro:** nunca esperar más de 5 segundos una petición de red. Si tarda, se cambia de plan.

---

## 10. Frases que conviene memorizar

1. “La pantalla no sabe cómo se guarda; solo llama a un hook.”
2. “Expo Router convierte archivos en rutas.”
3. “El servidor manda para lo sincronizado; lo pendiente vive en el dispositivo.”
4. “El `clientId` hace que reintentar no duplique.”
5. “El ahorro absorbe el residuo para que los tres buckets sumen el ingreso.”
6. “La app no espera a la red: guarda local, muestra y sincroniza después.”
7. “La lógica de negocio está separada de Express y de MongoDB para poder probarla.”

---

## 11. Versión de 5 minutos (si el tiempo se reduce)

| Tiempo | Persona | Qué hace |
|---|---|---|
| 0:00–0:30 | 1 | Problema y los 3 módulos |
| 0:30–1:00 | 2 | Diagrama y una frase de arquitectura |
| 1:00–2:30 | 3 | Demo: oferta → match → postulación → CV |
| 2:30–4:30 | 4 | Demo: 50/30/20 → pendiente → sincronización |
| 4:30–5:00 | 4 | Cierre y trabajo futuro |

En esta versión **no se muestra código**: se nombran los archivos y se sigue.

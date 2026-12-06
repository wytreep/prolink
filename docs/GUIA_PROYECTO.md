# Guía técnica y glosario de ProLink

> Documento de apoyo para la sustentación del proyecto. Explica **cómo se construyó**, **por qué se eligió esta arquitectura de carpetas** y **cómo se conecta cada pieza**, desde un botón en la pantalla hasta MongoDB.
>
> Última actualización: 28 de octubre de 2026.

## Índice

1. [Resumen del proyecto](#1-resumen-del-proyecto)
2. [Arquitectura general](#2-arquitectura-general)
3. [Por qué esta estructura de carpetas](#3-por-qué-esta-estructura-de-carpetas)
4. [Mapa de carpetas comentado](#4-mapa-de-carpetas-comentado)
5. [Cómo arranca la app](#5-cómo-arranca-la-app)
6. [Autenticación paso a paso](#6-autenticación-paso-a-paso)
7. [Ofertas, postulaciones y hoja de vida](#7-ofertas-postulaciones-y-hoja-de-vida)
8. [Finanzas y modo offline](#8-finanzas-y-modo-offline)
9. [Cómo funciona el backend](#9-cómo-funciona-el-backend)
10. [Contrato de la API](#10-contrato-de-la-api)
11. [Decisiones de diseño y su justificación](#11-decisiones-de-diseño-y-su-justificación)
12. [Glosario](#12-glosario)
13. [Preguntas frecuentes de sustentación](#13-preguntas-frecuentes-de-sustentación)
14. [Guion sugerido para la demo](#14-guion-sugerido-para-la-demo)
15. [Comandos y verificación](#15-comandos-y-verificación)
16. [Dónde tocar el código](#16-dónde-tocar-el-código)
17. [Alcance actual y trabajo futuro](#17-alcance-actual-y-trabajo-futuro)

---

## 1. Resumen del proyecto

**ProLink** es una app móvil para estudiantes universitarios que buscan su primera práctica profesional. Resuelve tres problemas en una sola aplicación:

| Problema | Respuesta de ProLink |
|---|---|
| Ofertas dispersas y poco filtradas | Buscador y filtros por modalidad, guardado de ofertas y postulación con seguimiento |
| Brecha de habilidades invisible | Porcentaje de compatibilidad entre la hoja de vida y cada oferta, con habilidades que faltan |
| Finanzas desordenadas durante la práctica | Presupuesto mensual con la regla **50/30/20**, movimientos, metas e historial |

### Ficha técnica

| Elemento | Tecnología |
|---|---|
| App móvil | React Native 0.88 + **Expo SDK 58** + **Expo Router** |
| Lenguaje | TypeScript en modo `strict` |
| Estado global | React Context + hooks |
| Persistencia local | AsyncStorage (datos) y SecureStore (token) |
| API | Node.js + Express 5 + TypeScript |
| Base de datos | MongoDB Atlas con Mongoose |
| Autenticación | JWT (HS256) + bcrypt |
| Validación | Zod en el backend y validaciones de formulario en la app |
| Pruebas y calidad | `tsc --noEmit`, ESLint, `expo-doctor`, pruebas de la lógica 50/30/20 con `node:test` |

### Alcance real de esta entrega

El backend implementa **autenticación** y **finanzas**. Las ofertas, postulaciones y la hoja de vida funcionan con datos locales para que el flujo completo se pueda demostrar sin depender de más endpoints.

```text
Backend real:   /auth/*  y  /finance/*
Local (app):    ofertas, guardadas, postulaciones, CV y metas
```

---

## 2. Arquitectura general

ProLink usa una arquitectura en **tres capas**, con una **capa de caché local** en el dispositivo para el modo offline.

```text
┌──────────────────────────── App móvil (Expo) ────────────────────────────┐
│                                                                          │
│   src/app/  ──────────►  context/  ──────────►  lib/api.ts               │
│   (pantallas)            (estado)                (HTTP + JWT)            │
│       │                     │                         │                  │
│       ▼                     ▼                         │                  │
│   components/          lib/storage.ts                 │                  │
│   (UI reutilizable)    AsyncStorage / SecureStore     │                  │
│                                                       │                  │
└───────────────────────────────────────────────────────┼──────────────────┘
                                                        │ HTTPS + Bearer token
                                                        ▼
                                     ┌──────────────────────────────────┐
                                     │        API Express               │
                                     │  routes → middleware → controller│
                                     │        → service → model         │
                                     └───────────────┬──────────────────┘
                                                     │ Mongoose
                                                     ▼
                                            ┌──────────────────┐
                                            │  MongoDB Atlas   │
                                            │  users, transactions
                                            └──────────────────┘
```

### Las capas, en palabras simples

| Capa | Dónde vive | Responsabilidad |
|---|---|---|
| **Presentación** | `mobile/src/app`, `mobile/src/components` | Mostrar pantallas, capturar eventos del usuario, navegar |
| **Estado / aplicación** | `mobile/src/context` | Orquestar reglas de la app: sesión, ofertas, CV, finanzas |
| **Infraestructura del cliente** | `mobile/src/lib` | Hablar con la API, guardar en el dispositivo, formatear datos, calcular presupuesto |
| **Negocio del servidor** | `prolink-api/src/controllers`, `services` | Validar, autenticar, calcular resúmenes, decidir respuestas |
| **Datos** | `prolink-api/src/models` + MongoDB Atlas | Persistir usuarios y transacciones |
| **Caché local** | AsyncStorage / SecureStore | Permitir que la app funcione sin red y recordar la sesión |

### Principio que se repite en todo el proyecto

```text
La pantalla no sabe cómo se guarda ni cómo se consulta.
La pantalla solo llama a un hook: useAuth(), useFinance(), useCV(), useOffers().
El hook habla con el contexto.
El contexto habla con lib/api.ts o lib/storage.ts.
```

Esa dirección de dependencias es la que evita que el código se vuelva una telaraña: **las pantallas dependen de los contextos, los contextos de la infraestructura, y nadie hace dependencias hacia atrás**.

---

## 3. Por qué esta estructura de carpetas

### 3.1 En la app móvil: Expo Router

Expo Router usa **enrutamiento basado en archivos**: cada archivo dentro de `src/app/` es una ruta. Eso explica casi toda la organización:

```text
src/app/login.tsx          →  /login
src/app/ofertas/[id].tsx   →  /ofertas/:id
src/app/empresas/[id].tsx  →  /empresas/:id
src/app/(tabs)/index.tsx   →  /            (pestaña Inicio)
src/app/(tabs)/finanzas.tsx→  /finanzas    (pestaña Finanzas)
```

Ventajas frente a configurar la navegación a mano:

1. **La ruta se ve en el nombre del archivo.** No hay un archivo gigante de configuración de navegación.
2. **Los layouts se anidan.** `_layout.tsx` define el contenedor de una sección; las rutas hijas se renderizan dentro.
3. **Los grupos de rutas no cambian la URL.** `(auth)` y `(tabs)` agrupan pantallas y layouts sin agregar `/auth` ni `/tabs` a la dirección.
4. **Deep links gratis.** Un enlace `prolink://ofertas/frontend-jr` abre la pantalla correcta.
5. **Protección declarativa.** `Stack.Protected` muestra u oculta grupos completos según la sesión.

### Por qué `src/app` contiene solo rutas

Expo Router trata **todo archivo** dentro de `app/` como una ruta. Si se dejaran ahí `Button.tsx`, `api.ts` o `types.ts`, aparecerían como rutas invisibles o romperían el árbol de navegación. Por eso:

```text
src/app/        → solo pantallas y layouts (rutas)
src/components/ → UI que no es ruta
src/context/    → estado global
src/lib/        → infraestructura y lógica pura
src/data/       → datos estáticos y de demostración
```

Esta separación también permite **probar la lógica sin montar pantallas**: `lib/budget.ts` y `data/offers.ts` son funciones puras.

### Por qué hay `(auth)` y `(tabs)`

| Grupo | Qué agrupa | Por qué |
|---|---|---|
| `(auth)` | Login, registro y redirección raíz | Comparten un layout sin pestañas y solo se muestran sin sesión |
| `(tabs)` | Inicio, ofertas, finanzas y perfil | Comparten la barra inferior y solo se muestran con sesión |

La URL no cambia: `(tabs)/finanzas.tsx` sigue siendo `/finanzas`.

### Por qué el alias `@/`

`tsconfig.json` define:

```json
"paths": { "@/*": ["./src/*"] }
```

Así los imports no dependen de la profundidad del archivo:

```ts
import { useFinance } from '@/context/FinanceContext';
import { formatCOP } from '@/lib/format';
```

En lugar de `../../../context/FinanceContext`. Si un archivo se mueve de carpeta, el import sigue funcionando.

### 3.2 En el backend: MVC en capas

El backend sigue el patrón **MVC** pedido en el proyecto, con una separación adicional de la lógica de negocio:

```text
routes      →  define la URL y el método HTTP
middleware  →  autenticación, errores, límites de peticiones
controllers →  recibe la petición, valida con Zod, arma la respuesta
services    →  lógica pura (regla 50/30/20, rango de mes)
models      →  esquema y acceso a MongoDB
config      →  variables de entorno validadas
utils       →  helpers pequeños (errores, asyncHandler)
```

¿Por qué no poner todo en el controlador? Porque:

- **`budget.service.ts` no depende de Express ni de MongoDB.** Se puede probar sola y se replica igual en la app (`mobile/src/lib/budget.ts`).
- Los controladores quedan delgados: validan, llaman y responden.
- Cambiar la base de datos o la forma de responder no obliga a reescribir la regla de negocio.

### 3.3 La regla de oro de la estructura

```text
Una carpeta = una responsabilidad.
Una pantalla = composición de componentes + un hook.
Un contexto = una porción del estado de la app.
Un archivo de lib = una capacidad técnica concreta.
```

Eso es lo que permite responder preguntas como “¿dónde cambio el cálculo del presupuesto?” (en `lib/budget.ts` y `services/budget.service.ts`) o “¿dónde se guarda el token?” (en `lib/storage.ts`) sin buscar en todo el proyecto.

---

## 4. Mapa de carpetas comentado

### 4.1 `mobile/` (app Expo)

```text
mobile/
├── src/
│   ├── app/                        # RUTAS (Expo Router)
│   │   ├── _layout.tsx             # Layout raíz: providers + guardas de sesión
│   │   ├── +not-found.tsx          # Pantalla 404
│   │   ├── (auth)/
│   │   │   ├── _layout.tsx         # Stack de autenticación
│   │   │   ├── index.tsx           # Redirige / → /login
│   │   │   ├── login.tsx           # Inicio de sesión + modo demo
│   │   │   └── register.tsx        # Registro
│   │   ├── (tabs)/
│   │   │   ├── _layout.tsx         # Barra inferior (Inicio, Ofertas, Finanzas, Perfil)
│   │   │   ├── index.tsx           # Dashboard
│   │   │   ├── ofertas.tsx         # Listado + búsqueda + filtros
│   │   │   ├── finanzas.tsx        # Dashboard financiero
│   │   │   └── perfil.tsx          # Perfil y cierre de sesión
│   │   ├── ofertas/
│   │   │   ├── [id].tsx            # Detalle de oferta (ruta dinámica)
│   │   │   └── guardadas.tsx       # Ofertas guardadas
│   │   ├── postulaciones.tsx       # Seguimiento de postulaciones
│   │   ├── cv/
│   │   │   ├── index.tsx           # Vista previa + exportación a PDF
│   │   │   └── editar.tsx          # Edición por secciones
│   │   └── finanzas/
│   │       ├── nuevo.tsx           # Registrar ingreso/gasto (modal)
│   │       ├── movimientos.tsx     # Historial del mes
│   │       ├── regla.tsx           # Explicación 50/30/20
│   │       └── metas.tsx           # Metas de ahorro
│   ├── components/                 # Componentes de dominio
│   │   ├── BrandMark.tsx
│   │   ├── OfferCard.tsx
│   │   ├── BucketCard.tsx
│   │   ├── TransactionRow.tsx
│   │   └── ui/                     # Sistema de diseño base
│   │       ├── AppHeader.tsx
│   │       ├── Badge.tsx
│   │       ├── Banner.tsx
│   │       ├── Button.tsx
│   │       ├── Card.tsx
│   │       ├── Input.tsx
│   │       ├── ProgressBar.tsx
│   │       └── Screen.tsx
│   ├── context/                    # Estado global por dominio
│   │   ├── AuthContext.tsx         # Sesión, token, modo demo
│   │   ├── CVContext.tsx           # Hoja de vida + completitud
│   │   ├── OffersContext.tsx       # Guardadas + postulaciones
│   │   └── FinanceContext.tsx      # Movimientos, metas, resumen, offline
│   ├── data/
│   │   ├── offers.ts               # Ofertas, empresas y cálculo de match
│   │   └── demo.ts                 # Datos de ejemplo del modo demo
│   ├── lib/
│   │   ├── api.ts                  # Cliente HTTP, ApiError, URL base
│   │   ├── storage.ts              # AsyncStorage + SecureStore
│   │   ├── format.ts               # COP, fechas, meses
│   │   └── budget.ts               # Regla 50/30/20 en el cliente
│   ├── theme.ts                    # Colores, tipografía, espaciado, radios
│   └── types.ts                    # Tipos compartidos de la app
├── app.json                        # Configuración de Expo
├── .env.example                    # Ejemplo de EXPO_PUBLIC_API_URL
├── eslint.config.js
├── tsconfig.json                   # strict + alias @/*
└── package.json
```

### 4.2 `prolink-api/` (backend)

```text
prolink-api/
├── src/
│   ├── server.ts                   # Conecta a MongoDB y levanta Express
│   ├── app.ts                      # Middleware global y montaje de rutas
│   ├── config/
│   │   └── env.ts                  # Variables de entorno validadas con Zod
│   ├── routes/
│   │   └── index.ts                # Tabla de endpoints /api/v1
│   ├── controllers/
│   │   ├── auth.controller.ts      # Registro e inicio de sesión
│   │   └── finance.controller.ts   # Movimientos, sync y resumen
│   ├── services/
│   │   └── budget.service.ts       # Regla 50/30/20 y rango mensual
│   ├── models/
│   │   ├── User.ts                 # Usuario + hash de contraseña
│   │   └── Transaction.ts          # Movimiento financiero
│   ├── middleware/
│   │   ├── auth.ts                 # Verifica el JWT (Bearer)
│   │   └── errorHandler.ts         # Formato único de errores
│   └── utils/
│       ├── errors.ts               # AppError
│       └── asyncHandler.ts         # Envuelve controladores async
├── test/
│   └── budget.test.ts              # Pruebas de la regla 50/30/20
├── .env.example
├── tsconfig.json
└── package.json
```

### Cómo se leen juntos

```text
Pantalla /finanzas
   └─ useFinance()                    (context/FinanceContext.tsx)
        ├─ api.listTransactions()     (lib/api.ts)  ──► GET /finance/transactions
        ├─ api.summary()              (lib/api.ts)  ──► GET /finance/summary
        ├─ readJSON()/writeJSON()     (lib/storage.ts) ──► AsyncStorage
        └─ buildLocalSummary()        (lib/budget.ts)  ──► cálculo offline
```

Cada flecha tiene un solo responsable. Eso es lo que se debe mostrar al explicar el código.

---

## 5. Cómo arranca la app

### 5.1 Secuencia de arranque

```text
1. Expo lee package.json → "main": "expo-router/entry"
2. Expo Router carga src/app/_layout.tsx
3. RootLayout monta los providers:
      SafeAreaProvider
        └─ AuthProvider
             └─ CVProvider
                  └─ OffersProvider
                       └─ FinanceProvider
                            └─ SplashController + StatusBar + RootNavigator
4. AuthProvider lee el token y el usuario guardados
5. Mientras isLoading = true, se mantiene la splash screen
6. Al terminar la carga, SplashController oculta la splash
7. RootNavigator decide qué grupo mostrar:
      sin sesión  → (auth)
      con sesión  → (tabs) + pantallas internas
8. (auth)/index.tsx redirige / → /login
```

### 5.2 Por qué los providers están en ese orden

`CVProvider`, `OffersProvider` y `FinanceProvider` usan `useAuth()` para conocer el usuario y su `scope`. Por eso **AuthProvider debe envolverlos**. Si se invierte el orden, la app lanza el error “useAuth debe usarse dentro de `<AuthProvider>`”.

Además, los providers están **por fuera del navegador** (`RootNavigator`). Eso hace que el estado sobreviva al cambiar de pantalla: si el usuario va de Finanzas a Perfil y vuelve, no se pierden los movimientos cargados.

### 5.3 Protección de rutas

`_layout.tsx` usa `Stack.Protected`:

```tsx
<Stack.Protected guard={!isAuthenticated}>
  <Stack.Screen name="(auth)" />
</Stack.Protected>

<Stack.Protected guard={isAuthenticated}>
  <Stack.Screen name="(tabs)" />
  <Stack.Screen name="ofertas/[id]" />
  <Stack.Screen name="empresas/[id]" />
  <Stack.Screen name="cv/index" />
  ...
</Stack.Protected>
```

Ventaja: no hay que repetir `if (!user) router.replace('/login')` en cada pantalla. La navegación completa se bloquea desde un solo lugar.

### 5.4 La barra de pestañas

`(tabs)/_layout.tsx` define cuatro pestañas y consume `useFinance()` para mostrar el número de movimientos pendientes como badge en Finanzas:

```tsx
const { pendingCount } = useFinance();
...
tabBarBadge: pendingCount > 0 ? pendingCount : undefined
```

Ese es un ejemplo claro de conexión: un dato que nace en el contexto de finanzas se refleja en la navegación.

---

## 6. Autenticación paso a paso

### 6.1 Inicio de sesión

```text
LoginScreen
  └─ handleLogin()
       └─ useAuth().signIn(email, password)
            └─ api.login()                         (lib/api.ts)
                 └─ POST /api/v1/auth/login
                      └─ auth.controller.login()
                           ├─ Zod valida el cuerpo
                           ├─ User.findOne({ email })
                           ├─ bcrypt.compare(password, passwordHash)
                           └─ jwt.sign({ sub: userId }, JWT_SECRET, 1h)
            ◄── { token, user }
       ├─ setUser(), setToken(), setIsDemo(false)
       └─ persist(): SecureStore + AsyncStorage
```

El correo se normaliza a minúsculas **en la app y en el backend** para evitar cuentas duplicadas por mayúsculas.

### 6.2 Registro

Mismo flujo, pero el backend:

1. Valida nombre (2–80), correo y contraseña (8–72 caracteres; 72 es el límite real de bcrypt).
2. Comprueba que el correo no exista y responde `409` si ya está registrado.
3. Hashea con **bcrypt, 12 rondas**.
4. Crea el usuario y devuelve token + usuario.

### 6.3 Dónde se guarda la sesión

| Dato | Clave | Dónde | Por qué |
|---|---|---|---|
| Token JWT | `prolink.token` | **SecureStore** en Android/iOS, `localStorage` en web | Es la credencial; no debe quedar en texto plano en el almacenamiento normal |
| Usuario | `prolink.user` | AsyncStorage | Solo se usa para pintar nombre y correo |
| Bandera demo | `prolink.demo` | AsyncStorage | Permite restaurar el modo demo sin token |

`lib/storage.ts` encapsula la diferencia:

```ts
if (Platform.OS === 'web') {
  return localStorage.getItem(key);
}
return SecureStore.getItemAsync(key);
```

Así el resto de la app no sabe en qué plataforma corre.

### 6.4 Restauración de la sesión

Al abrir la app, `AuthProvider` lee los tres valores en paralelo:

- Si `demo = true` y hay usuario → entra en modo demo, sin token.
- Si hay token y usuario → sesión real.
- Si no hay nada → queda sin sesión y se muestra `(auth)`.

Mientras eso ocurre, `isLoading` es `true` y la splash permanece visible. Esa es la razón de `SplashScreen.preventAutoHideAsync()`.

### 6.5 Modo demo

```ts
const DEMO_USER = {
  id: 'demo',
  name: 'Laura Gómez',
  email: 'laura.gomez@uniajc.edu.co',
};
```

El modo demo:

- **No llama a la API** (`token = null`, `isDemo = true`).
- Usa datos de ejemplo: ofertas, postulaciones, CV, movimientos y metas.
- Guarda todo con claves terminadas en `:demo`, por lo que **no se mezcla** con la cuenta real.
- Permite presentar el proyecto sin Atlas ni backend.

### 6.6 Cierre de sesión y expiración

- `signOut()` limpia token, usuario y bandera demo.
- Si una llamada a finanzas responde **401**, `FinanceContext.handleApiError()` ejecuta `signOut()` automáticamente. El token expiró o es inválido, así que la app vuelve al login en lugar de quedar en un estado inconsistente.
- El token dura **1 hora** (`JWT_EXPIRES_IN=1h`).

### 6.7 Seguridad implementada en el backend

| Medida | Dónde | Para qué |
|---|---|---|
| bcrypt 12 rondas | `auth.controller.ts` | No almacenar contraseñas legibles |
| JWT HS256 con `sub` | `auth.controller.ts` | Identificar al usuario sin sesiones en servidor |
| `requireAuth` | `middleware/auth.ts` | Proteger todas las rutas `/finance` y `/applications` |
| Rol en el JWT (`role`, `company`) | `auth.controller.ts` | Saber si la cuenta es estudiante o empresa sin consultar la BD |
| `requireRole` + validación de empresa | `middleware/auth.ts`, `application.controller.ts` | Cada rol entra solo a lo suyo; una empresa no toca postulaciones ajenas |
| Zod | controladores | Rechazar datos mal formados antes de tocar la base |
| Rate limit global 300/15 min | `app.ts` | Mitigar abuso |
| Rate limit auth 20/15 min | `app.ts` | Mitigar fuerza bruta |
| Helmet | `app.ts` | Cabeceras HTTP seguras |
| Mensaje único de credenciales | `auth.controller.ts` | Evitar enumeración de cuentas |
| `passwordHash` con `select: false` | `models/User.ts` | No devolver el hash por accidente |

---

## 7. Ofertas, postulaciones y hoja de vida

### 7.1 Ofertas

Las ofertas viven en `mobile/src/data/offers.ts` como datos tipados (`Offer[]`). No vienen del backend en esta entrega.

**Búsqueda y filtros** (`(tabs)/ofertas.tsx`):

- Texto libre sobre cargo, empresa, sector, ciudad y habilidades.
- Filtros: Todas, Guardadas, Remoto, Híbrido, Presencial.
- Ordenadas de mayor a menor compatibilidad.

**Cálculo de compatibilidad** (`data/offers.ts`):

```ts
matchScore = 40 + (habilidadesCoincidentes / habilidadesRequeridas) * 60
```

- 40% es una base por ser estudiante universitario.
- 60% restante depende de las habilidades del CV.
- Si la oferta no pide habilidades, el match es 100%.
- Las habilidades se comparan **sin tildes ni mayúsculas** (`normalize('NFD')`), para que “Diseño UX” y “diseno ux” cuenten igual.

Se muestran tres listas: habilidades que ya tienes (`matchedSkills`), habilidades que faltan (`missingSkills`) y el porcentaje total.

### 7.2 Guardadas y postulaciones

`OffersContext` mantiene dos arreglos persistidos por usuario:

| Clave | Contenido |
|---|---|
| `prolink.saved:<scope>` | IDs de ofertas guardadas |
| `prolink.applications:<scope>` | Postulaciones con estado, fecha y match |

Reglas:

- Guardar/quitar es un `toggle` sobre el arreglo de IDs.
- `applyToOffer()` impide postularse dos veces a la misma oferta.
- Una postulación nueva entra como `en_revision`.
- Estados posibles: `enviada`, `en_revision`, `entrevista`, `no_seleccionada`.
- El contador de postulaciones activas excluye las `no_seleccionada`.
- Cada postulación también se copia a la API (`POST /applications`) para que la empresa la vea; si el servidor falla, la copia local sigue funcionando. Al iniciar sesión se refrescan los estados que la empresa cambió desde su panel.

### 7.3 Hoja de vida

`CVContext` guarda un único objeto `CVData` por usuario en `prolink.cv:<scope>`.

La completitud se calcula con **9 verificaciones**:

```text
nombre > 2 caracteres
headline > 3 caracteres
correo con formato válido
teléfono >= 7 caracteres
ciudad > 2 caracteres
resumen >= 40 caracteres
>= 3 habilidades
>= 1 experiencia
>= 1 educación
```

`completeness = (checks cumplidos / 9) * 100`.

### 7.4 Exportación a PDF

El flujo está en `cv/index.tsx`:

```text
buildCVHtml(cv)
  └─ HTML con estilos inline y datos escapados
       ├─ Nativo: Print.printToFileAsync({ html })
       │    ├─ renombrar a hoja-de-vida-<nombre>.pdf
       │    └─ Sharing.shareAsync(...)
       └─ Web: iframe oculto + print()
```

Detalles importantes para la sustentación:

- **`escapeHtml()`** evita que un nombre con `<` o `&` rompa el HTML.
- En **iOS** se pasa `UTI: 'com.adobe.pdf'`; en **Android**, `mimeType: 'application/pdf'`. Así se evita que iOS agregue una extensión doble.
- En **web**, `Print.printAsync` imprime la página actual, no el HTML recibido. Por eso se crea un **iframe oculto** con el CV y se llama `print()` sobre ese documento. Esa fue una corrección real durante el desarrollo.
- El PDF se genera en la caché y se comparte con la hoja nativa; si el renombrado falla, se usa la URI original.

### 7.5 Compatibilidad con web

La app también corre en navegador (`npx expo start --web`), que es el plan B de la demo. Dos detalles que se corrigieron durante las pruebas:

- **`Alert.alert` no hace nada en React Native Web.** Por eso existe `src/lib/alert.ts` con `showAlert()`: en nativo delega en `Alert.alert` y en web usa `window.confirm` / `window.alert`. Sin esto, acciones como **Postularme**, **Cerrar sesión** o **Eliminar meta** se quedaban en silencio al revisar la app en web.
- **El editor del CV espera a que el CV esté cargado.** Si se abre `cv/editar` por enlace directo o se recarga la página, el contexto todavía no leyó AsyncStorage; el formulario se monta después de `isLoaded` para no inicializar un borrador vacío.

---

## 8. Finanzas y modo offline

### 8.1 Endpoints que usa

| Acción | Método y ruta | Cuándo |
|---|---|---|
| Listar movimientos del mes | `GET /finance/transactions?month=YYYY-MM` | Al entrar a Finanzas o cambiar de mes |
| Resumen 50/30/20 | `GET /finance/summary?month=YYYY-MM` | Junto con el listado |
| Crear movimiento | `POST /finance/transactions` | Al guardar con conexión |
| Sincronizar pendientes | `POST /finance/transactions/sync` | Al recuperar conexión o pulsar “Sincronizar” |

Todas requieren `Authorization: Bearer <token>`.

### 8.2 Modelo local de un movimiento

```ts
type Transaction = {
  clientId: string;   // UUID generado en el dispositivo
  type: 'income' | 'expense';
  bucket?: 'needs' | 'wants' | 'savings'; // solo gastos
  amountCop: number;  // entero, sin centavos
  description: string;
  date: string;       // ISO al mediodía local
  pending: boolean;   // true = aún no confirmado por la API
  createdAt: string;
};
```

`pending` **no se envía al servidor**: es un estado local que indica si falta sincronizar.

### 8.3 Registrar un movimiento (camino feliz)

```text
Nuevo movimiento
  └─ addTransaction()
       ├─ crea clientId = Crypto.randomUUID()
       ├─ agrega el movimiento al estado con pending = true
       ├─ si hay token, no es demo y hay red:
       │    ├─ POST /finance/transactions
       │    ├─ marca pending = false
       │    └─ refresca el mes
       └─ si falla:
            └─ deja pending = true y muestra un aviso
```

La UI se actualiza **de inmediato** (actualización optimista): el usuario no espera a la red para ver su gasto. Si la API falla, el movimiento no se pierde.

### 8.4 Sincronización sin duplicados

El problema clásico del offline es enviar dos veces el mismo gasto. ProLink lo resuelve con un **UUID generado en el dispositivo** y un **upsert idempotente**:

```text
POST /finance/transactions/sync
{ "transactions": [ { "clientId": "uuid-...", ... } ] }
```

En MongoDB:

```js
Transaction.bulkWrite([
  {
    updateOne: {
      filter: { userId, clientId },
      update: { $setOnInsert: { ...tx, userId } },
      upsert: true,
    },
  },
]);
```

Y el esquema tiene un índice único:

```js
txSchema.index({ userId: 1, clientId: 1 }, { unique: true });
```

Resultado:

- Si el `clientId` no existe → se crea.
- Si ya existe → no se duplica.
- Reintentar la sincronización es seguro.
- La respuesta informa `{ received, created, duplicates }`.

### 8.5 Cuándo se sincroniza

1. **Manual:** botón “Sincronizar” en Inicio o Finanzas.
2. **Automático al recuperar conexión:** `useNetInfo()` detecta el cambio de offline a online; si había pendientes, llama a `syncPending()`.
3. **Al registrar con red:** se intenta `POST` inmediato y, si falla, queda pendiente.

`FinanceContext` usa `wasOffline` para no sincronizar en cada render, solo cuando realmente se pasó de sin red a con red.

### 8.6 Fusión de datos locales y del servidor

Al refrescar el mes, `mergeServerTransactions()`:

- Toma los movimientos del servidor como fuente de verdad para los ya sincronizados.
- Si un movimiento ya sincronizado no aparece en la respuesta del servidor, se descarta localmente.
- Conserva los **pendientes**.
- Conserva movimientos locales de **otros meses**.
- Deduplica por `clientId`.
- Ordena por fecha descendente.

Así no desaparece un gasto recién creado mientras la API aún no lo confirma.

### 8.7 Resumen 50/30/20

La regla se calcula sobre los **ingresos del mes**:

| Bucket | % | Ejemplos |
|---|---:|---|
| `needs` (necesidades) | 50% | Arriendo, transporte, mercado, servicios |
| `wants` (deseos) | 30% | Salidas, suscripciones, gustos |
| `savings` (ahorro) | 20% | Metas, imprevistos, fondo de emergencia |

Implementación (`lib/budget.ts` y `services/budget.service.ts`, idéntica a propósito):

```ts
needs = floor(income * 50 / 100)
wants = floor(income * 30 / 100)
savings = income - needs - wants   // absorbe el residuo del redondeo
```

El ahorro absorbe el residuo para que **la suma de los tres buckets sea exactamente el ingreso**, sin perder pesos por `floor`.

Estados de cada bucket:

- `exceeded`: gastado > meta.
- `warning`: usado >= 80% de la meta.
- `ok`: el resto.

### 8.8 ¿Qué resumen se muestra?

```text
Si hay movimientos pendientes → resumen local (incluye lo no sincronizado)
Si no hay pendientes y hay resumen del servidor del mes actual → resumen del servidor
En cualquier otro caso → resumen local
```

Esto evita que la pantalla “pierda” un gasto recién agregado solo porque el servidor todavía no lo tiene.

### 8.9 Meses y zona horaria

- El mes viaja como `YYYY-MM`.
- La app guarda fechas **al mediodía local** (`todayAtNoonIso`) para que un cambio de zona horaria no mueva el gasto al día anterior o siguiente.
- El backend calcula el rango del mes en **hora de Colombia (UTC-5)**:

```ts
start = new Date('2026-10-01T00:00:00-05:00')
end   = new Date('2026-11-01T00:00:00-05:00')
```

Así el mes es el mismo para el usuario y para la base de datos.

### 8.10 Metas de ahorro

Las metas son **locales** (`prolink.finance.goals:<scope>`):

- Nombre, objetivo, ahorrado y fecha límite opcional.
- Aportar suma al ahorrado, con límite en el objetivo.
- Eliminar quita la meta.
- Se pueden crear desde `finanzas/metas.tsx`.

---

## 9. Cómo funciona el backend

### 9.1 Ciclo de una petición

```text
Petición HTTP
  │
  ├─ app.ts
  │   ├─ helmet()                 cabeceras seguras
  │   ├─ cors()                   permite clientes web
  │   ├─ express.json()           cuerpo JSON (máx. 100 kb)
  │   └─ rateLimit()              límite global
  │
  ├─ routes/index.ts              elige el endpoint
  │
  ├─ requireAuth (solo /finance)  valida Bearer + JWT
  │   └─ deja res.locals.userId
  │
  ├─ controller
  │   ├─ Zod.parse()              valida y transforma
  │   ├─ consulta/actualiza Mongo
  │   └─ res.status().json()
  │
  └─ errorHandler
      ├─ ZodError → 400 + details
      ├─ AppError → status + mensaje
      └─ desconocido → 500 sin stack
```

### 9.2 Endpoints

| Método | Ruta | Auth | Descripción |
|---|---|:-:|---|
| GET | `/api/v1/health` | No | Estado del servidor y de la base (`db: up/down`) |
| POST | `/api/v1/auth/register` | No | Crear cuenta |
| POST | `/api/v1/auth/login` | No | Iniciar sesión |
| POST | `/api/v1/auth/forgot-password` | No | Enviar código de 6 dígitos al correo |
| POST | `/api/v1/auth/reset-password` | No | Cambiar la contraseña con el código |
| POST | `/api/v1/applications` | Estudiante | Copiar una postulación al servidor |
| GET | `/api/v1/applications/me` | Estudiante | Postulaciones propias |
| GET | `/api/v1/applications/company` | Empresa | Postulantes de la empresa |
| PATCH | `/api/v1/applications/:id/status` | Empresa | Mover estado (entrevista / no seleccionada) |
| GET | `/api/v1/finance/transactions?month=YYYY-MM` | Sí | Movimientos del mes |
| POST | `/api/v1/finance/transactions` | Sí | Crear movimiento |
| POST | `/api/v1/finance/transactions/sync` | Sí | Sincronizar lote offline |
| GET | `/api/v1/finance/summary?month=YYYY-MM` | Sí | Resumen 50/30/20 |

### 9.3 Validaciones del movimiento

```ts
clientId: UUID
type: 'income' | 'expense'
bucket: 'needs' | 'wants' | 'savings' | undefined
amountCop: entero > 0, máximo 10.000.000.000
description: 1–120 caracteres
date: fecha convertible
```

Regla adicional: **los gastos requieren bucket; los ingresos no lo admiten**. Si no se cumple, Zod responde `400`.

### 9.4 Índices de MongoDB

| Índice | Para qué |
|---|---|
| `{ userId: 1, clientId: 1 }` único | Evitar duplicados en la sincronización |
| `{ userId: 1, date: -1 }` | Listar rápido los movimientos recientes del usuario |

### 9.5 Variables de entorno

`config/env.ts` valida al arrancar con Zod:

```env
NODE_ENV=development
PORT=4000
MONGODB_URI=mongodb+srv://...
JWT_SECRET=<mínimo 32 caracteres>
JWT_EXPIRES_IN=1h
SMTP_HOST=<opcional: servidor de correo>
SMTP_PORT=587
SMTP_USER=<opcional>
SMTP_PASS=<opcional>
MAIL_FROM=<opcional: remitente>
```

Si falta o es inválida, el servidor **no arranca**. Eso evita desplegar con configuración insegura.

Sin `SMTP_*` en desarrollo, `forgot-password` devuelve el código en `devCode` y la app lo muestra como aviso de prueba. En producción, sin SMTP el endpoint responde `503`.

### 9.6 Formato de error

```json
{ "error": "Datos invalidos", "details": [{ "path": "amountCop", "message": "..." }] }
```

La app lo convierte en `ApiError` y muestra el mensaje al usuario. Nunca se devuelve el stack al cliente.

---

## 10. Contrato de la API

### Registro

```http
POST /api/v1/auth/register
Content-Type: application/json

{ "name": "Edwin", "email": "edwin@test.com", "password": "Clave12345" }
```

```json
201 Created
{
  "token": "eyJhbGciOi...",
  "user": { "id": "6710...", "name": "Edwin", "email": "edwin@test.com", "role": "estudiante" }
}
```

Para una cuenta de empresa se envía `"role": "empresa"` y `"company": "Nexora Labs"`; la respuesta incluye ambos campos. Si el APK viejo no envía `role`, la cuenta queda como estudiante.

### Login

```http
POST /api/v1/auth/login

{ "email": "edwin@test.com", "password": "Clave12345" }
```

```json
200 OK
{ "token": "...", "user": { "id": "...", "name": "Edwin", "email": "edwin@test.com" } }
```

### Recuperar contraseña

```http
POST /api/v1/auth/forgot-password

{ "email": "edwin@test.com" }
```

```json
200 OK
{ "message": "Si el correo está registrado, enviamos un código de recuperación.", "devCode": "075073" }
```

`devCode` solo aparece en desarrollo sin SMTP. La respuesta es idéntica exista o no la cuenta (evita enumerar correos).

```http
POST /api/v1/auth/reset-password

{ "email": "edwin@test.com", "code": "075073", "password": "ClaveNueva9" }
```

```json
200 OK
{ "message": "Contraseña actualizada. Inicia sesión con tu nueva clave." }
```

El código vence a los 15 minutos, se guarda hasheado y se bloquea a los 5 intentos fallidos.

### Crear movimiento

```http
POST /api/v1/finance/transactions
Authorization: Bearer <token>

{
  "clientId": "3f0c9a2e-...",
  "type": "expense",
  "bucket": "needs",
  "amountCop": 650000,
  "description": "Arriendo",
  "date": "2026-10-02T17:00:00.000Z"
}
```

### Sincronizar lote

```http
POST /api/v1/finance/transactions/sync
Authorization: Bearer <token>

{ "transactions": [ { "clientId": "...", "type": "expense", ... } ] }
```

```json
200 OK
{ "received": 2, "created": 2, "duplicates": 0 }
```

### Resumen

```http
GET /api/v1/finance/summary?month=2026-10
Authorization: Bearer <token>
```

```json
200 OK
{
  "month": "2026-10",
  "incomeCop": 2050000,
  "buckets": [
    { "bucket": "needs", "targetCop": 1025000, "spentCop": 950000, "remainingCop": 75000, "usedPct": 92.7, "status": "warning" },
    { "bucket": "wants", "targetCop": 615000, "spentCop": 139900, "remainingCop": 475100, "usedPct": 22.7, "status": "ok" },
    { "bucket": "savings", "targetCop": 410000, "spentCop": 0, "remainingCop": 410000, "usedPct": 0, "status": "ok" }
  ]
}
```

---

## 11. Decisiones de diseño y su justificación

Esta tabla es la que conviene tener a mano si preguntan “¿por qué así y no de otra forma?”.

| Decisión | Por qué se tomó | Alternativa descartada |
|---|---|---|
| **Expo SDK 58** en lugar de React Native CLI | Menos configuración nativa, Expo Go para probar rápido, módulos listos (SecureStore, Print, Sharing) y builds con EAS | RN CLI puro: más control, pero más tiempo de configuración para el alcance del curso |
| **Expo Router** | Rutas por archivo, layouts anidados, deep links y protección de grupos con `Stack.Protected` | React Navigation configurado a mano: más código repetitivo y un archivo central difícil de mantener |
| **Context API** | El estado es pequeño y por dominio; no se necesita una librería externa. Cada contexto tiene una responsabilidad clara | Redux: más boilerplate para el tamaño actual; Zustand: válido, pero Context ya cubre la necesidad |
| **AsyncStorage** | Guarda JSON simple por usuario y es suficiente para ofertas, CV, metas y caché de movimientos | SQLite: más potencia, pero innecesaria para estos volúmenes y agrega complejidad |
| **SecureStore para el token** | Es una credencial; SecureStore usa el almacenamiento seguro del sistema | Guardar el token en AsyncStorage: más fácil, pero menos seguro |
| **`clientId` UUID + upsert** | Permite reintentar la sincronización sin duplicar. El servidor es idempotente | Autoincremental del servidor: el cliente no puede generar el ID antes de tener red |
| **Actualización optimista** | El usuario ve su gasto al instante; la red se resuelve después | Esperar la respuesta del servidor: la app se siente lenta y bloquea sin conexión |
| **Montos enteros en COP** | El peso colombiano no usa centavos en la práctica; evita errores de punto flotante | `float`: puede producir `0.30000000000000004` y descuadres |
| **Fechas al mediodía + mes UTC-5** | Evita que un cambio de zona horaria mueva un gasto de día o de mes | Guardar solo `YYYY-MM-DD`: se pierde la hora; guardar UTC puro: el mes puede cambiar |
| **Zod en el backend** | Valida en tiempo de ejecución y devuelve errores claros por campo | Validar a mano: más código y más fácil de olvidar un caso |
| **Servicio separado para 50/30/20** | La regla es lógica pura, testeable y replicable en el cliente | Calcular dentro del controlador: difícil de probar y duplicar |
| **Ofertas y CV locales** | El backend de esta entrega solo cubre auth y finanzas; así el flujo completo se puede demostrar | Bloquear la demo hasta tener todos los endpoints |
| **Modo demo aislado** | Permite presentar sin Atlas ni API y sin mezclar datos reales | Usar la misma cuenta demo siempre: se contamina con datos de pruebas |
| **TypeScript `strict`** | Detecta errores antes de ejecutar y documenta los contratos con tipos | JavaScript suelto: más rápido al inicio, más frágil al crecer |
| **Cliente API único** | Timeout, `ApiError`, token y URL base se manejan en un solo lugar | `fetch` disperso en cada pantalla: duplicación y manejos distintos |
| **URL de API automática** | En desarrollo toma el host de Metro; en producción se define `EXPO_PUBLIC_API_URL` | Pedir la IP a mano en cada dispositivo |

---

## 12. Glosario

### A

**API (Application Programming Interface)**: conjunto de endpoints que la app consume. En ProLink vive en `prolink-api/` y se expone bajo `/api/v1`.

**`ApiError`**: clase de `lib/api.ts` que normaliza los errores HTTP. Guarda mensaje, código de estado y detalles de validación.

**AsyncStorage**: almacenamiento clave-valor del dispositivo, usado para datos no sensibles (usuario, CV, ofertas, movimientos en caché). Es asíncrono.

**Autenticación**: verificar *quién* es el usuario (login). **Autorización**: verificar *qué puede hacer* (por ejemplo, acceder a `/finance` con un JWT válido).

### B

**bcrypt**: algoritmo de hash de contraseñas con “sal”. ProLink usa 12 rondas. No se puede revertir; solo comparar.

**Bearer token**: forma de enviar el JWT en la cabecera `Authorization: Bearer <token>`.

**Bucket**: cada uno de los tres bloques del presupuesto: `needs` (50%), `wants` (30%) y `savings` (20%).

**Bundler**: herramienta que empaqueta el código de la app. En Expo es **Metro**.

### C

**Caché**: copia local de datos para responder rápido o sin red. En ProLink, AsyncStorage cumple ese papel.

**`clientId`**: UUID que genera la app para cada movimiento. Es la clave de la idempotencia: el mismo movimiento conserva su ID aunque se reintente.

**Context**: mecanismo de React para compartir estado sin pasar props por todos los niveles. ProLink tiene `AuthContext`, `CVContext`, `OffersContext` y `FinanceContext`.

**COP**: peso colombiano. Se maneja como entero, sin centavos.

**CORS**: política del navegador para permitir peticiones entre orígenes distintos. El backend usa `cors()` para el cliente web.

**CRUD**: crear, leer, actualizar y borrar. ProLink implementa creación y lectura de movimientos; las metas se crean, actualizan y borran localmente.

**CV**: hoja de vida. En el código es `CVData` y se edita por secciones.

### D

**Deep link**: enlace que abre una pantalla específica, por ejemplo `prolink://ofertas/frontend-jr`. Expo Router lo resuelve por la ruta del archivo.

**DTO (Data Transfer Object)**: objeto que se envía entre cliente y servidor. En ProLink los tipos `ApiTransaction`, `ApiSummary` y `AuthResponse` cumplen ese papel.

**Development build**: compilación nativa de la app (no Expo Go) que incluye los módulos nativos del proyecto. Se genera con `npx expo run:android` o EAS.

### E

**Endpoint**: URL concreta de la API, por ejemplo `POST /api/v1/auth/login`.

**EAS (Expo Application Services)**: servicios en la nube de Expo para compilar, firmar y publicar la app.

**Expo**: plataforma y conjunto de herramientas para construir apps React Native.

**Expo Go**: app contenedora que ejecuta proyectos Expo sin compilar. Debe coincidir con la versión del SDK.

**Expo Router**: enrutador de Expo basado en archivos. Cada archivo en `src/app/` es una ruta.

**Estado**: datos que cambian con el tiempo y hacen que la UI se vuelva a renderizar (`useState`, contextos).

**`escapeHtml`**: función que convierte `<`, `>`, `&` y `"` en entidades seguras antes de insertar texto en el HTML del PDF.

### F

**`fetch`**: API del navegador/React Native para hacer peticiones HTTP. `lib/api.ts` la envuelve con timeout y manejo de errores.

**Formulario controlado**: inputs cuyo valor vive en el estado de React (`value` + `onChangeText`), como en Login y Nuevo movimiento.

### G

**Guard**: condición que protege una ruta o grupo. En ProLink, `Stack.Protected guard={isAuthenticated}`.

**GUID / UUID**: identificador único de 128 bits. Se usa `Crypto.randomUUID()` para `clientId` y para IDs de metas/postulaciones.

### H

**Hermes**: motor de JavaScript optimizado para React Native. Expo lo usa para generar el bundle.

**Hash**: resultado irreversible de una función criptográfica. bcrypt produce el hash de la contraseña.

**Hook**: función de React que empieza con `use` y permite usar estado o contexto. Ejemplos: `useAuth`, `useFinance`, `useNetInfo`.

**HTTP**: protocolo de comunicación. Métodos usados: `GET` (leer) y `POST` (crear).

### I

**Idempotencia**: propiedad de una operación que puede repetirse sin cambiar el resultado. Sincronizar dos veces el mismo `clientId` no duplica el movimiento.

**Índice**: estructura de MongoDB que acelera búsquedas y puede imponer unicidad. ProLink tiene un índice único `(userId, clientId)`.

**ISO 8601**: formato estándar de fecha, por ejemplo `2026-10-28T12:00:00.000Z`.

### J

**JWT (JSON Web Token)**: token firmado que contiene la identidad del usuario (`sub`). El servidor lo verifica en cada petición protegida.

**JSON**: formato de texto para intercambiar datos.

### L

**Layout**: componente que envuelve un grupo de rutas. `_layout.tsx` define navegadores y elementos comunes.

**`localStorage`**: almacenamiento del navegador. Se usa solo en web, porque SecureStore no existe allí.

### M

**Match / compatibilidad**: porcentaje entre el CV y una oferta. Fórmula: `40 + 60 * (habilidades coincidentes / requeridas)`.

**Metro**: bundler de React Native/Expo. Sirve el bundle en desarrollo y lo empaqueta para producción.

**Middleware**: función que se ejecuta entre la petición y el controlador. En ProLink: `requireAuth`, `errorHandler`, `helmet`, `cors`, `rateLimit`.

**Mock**: dato simulado. `data/demo.ts` contiene mocks para el modo demo.

**Mongoose**: ODM (Object Document Mapper) para MongoDB. Define esquemas, modelos y validaciones.

**MVC**: patrón Modelo–Vista–Controlador. En el backend: `models`, `controllers` y las rutas como punto de entrada.

### N

**NetInfo**: librería que informa si el dispositivo tiene conexión. `FinanceContext` la usa para detectar el regreso de la red.

### O

**Offline-first**: diseñar pensando en que la red puede fallar. La app guarda primero y sincroniza después.

**Optimistic UI**: actualizar la interfaz antes de confirmar con el servidor, y corregir si falla.

**ODM**: ver Mongoose.

### P

**Path alias**: atajo de importación. En ProLink, `@/` apunta a `src/`.

**Payload**: cuerpo de una petición o respuesta.

**PDF**: formato de la hoja de vida exportada con `expo-print`.

**Persistencia**: guardar datos para que sobrevivan al cierre de la app.

**Provider**: componente de React que entrega un contexto a sus hijos (`AuthProvider`, `FinanceProvider`).

### R

**Rate limit**: límite de peticiones por ventana de tiempo. Evita abuso y fuerza bruta.

**React Native**: framework para apps móviles con React.

**Regla 50/30/20**: distribución del ingreso en necesidades (50%), deseos (30%) y ahorro (20%).

**REST**: estilo de API basado en recursos y métodos HTTP.

**Ruta**: pantalla asociada a una URL. En Expo Router, una ruta es un archivo.

**Route group**: carpeta entre paréntesis que agrupa rutas sin cambiar la URL: `(auth)`, `(tabs)`.

### S

**Scope**: identificador del usuario usado en las claves de almacenamiento (`prolink.cv:<scope>`). Evita mezclar datos entre cuentas.

**Schema**: definición de la forma de los datos. En Mongoose describe campos, tipos e índices; en Zod valida la entrada.

**SDK**: kit de desarrollo. Expo SDK 58 agrupa las versiones compatibles de React Native y módulos.

**SecureStore**: almacenamiento cifrado del sistema, usado para el token.

**Seed**: datos iniciales de ejemplo. `data/demo.ts` actúa como seed del modo demo.

**Sincronización**: enviar los cambios locales pendientes al servidor y actualizar el estado local.

**Splash screen**: pantalla de carga inicial. Se oculta cuando termina de restaurarse la sesión.

**Stack**: navegador de pantallas apiladas (una encima de otra).

**State**: ver Estado.

**`strict`**: modo de TypeScript que prohíbe `any` implícito y exige manejo de `null`/`undefined`.

### T

**Tab**: pestaña de la barra inferior.

**Token**: credencial que identifica la sesión. En ProLink es un JWT.

**TypeScript**: superconjunto de JavaScript con tipos estáticos.

### U

**Upsert**: operación que actualiza si existe o inserta si no existe. Es la base de la sincronización idempotente.

**UUID**: ver GUID.

### V

**Validación**: comprobar que los datos cumplen reglas antes de usarlos. En el backend la hace Zod; en la app, los formularios.

**Variable de entorno**: configuración externa al código (`MONGODB_URI`, `JWT_SECRET`, `EXPO_PUBLIC_API_URL`).

### Z

**Zod**: librería de validación de esquemas en TypeScript. Se usa en el backend y en `config/env.ts`.

---

## 13. Preguntas frecuentes de sustentación

**1. ¿Por qué usaron Expo y no React Native CLI?**
Porque el alcance del proyecto prioriza el producto y la demostración. Expo resuelve la configuración nativa, ofrece módulos listos (SecureStore, Print, Sharing, NetInfo) y permite probar en Expo Go. Con RN CLI habríamos gastado tiempo en Android Studio/Xcode antes de tener pantallas.

**2. ¿Por qué Expo Router en lugar de React Navigation manual?**
Expo Router deriva las rutas de los archivos. Eso reduce configuración, permite layouts anidados y da deep links. Además `Stack.Protected` bloquea grupos completos según la sesión sin repetir validaciones en cada pantalla.

**3. ¿Por qué Context API y no Redux?**
El estado está separado por dominio y no es enorme. Context + hooks cubre la necesidad con menos boilerplate. Si el proyecto creciera (mensajería, notificaciones, múltiples empresas), Zustand o Redux Toolkit serían una evolución natural.

**4. ¿Por qué no usaron SQLite?**
Los datos son JSON pequeños y por usuario. AsyncStorage es suficiente, más simple y multiplataforma. SQLite tendría sentido con consultas complejas o volúmenes grandes.

**5. ¿Por qué el token va en SecureStore?**
Porque es una credencial. SecureStore usa el keystore del sistema. En web se usa `localStorage` porque SecureStore no existe allí; es una limitación conocida del entorno web.

**6. ¿Cómo evitan duplicados al sincronizar?**
Cada movimiento nace con un `clientId` UUID. El backend hace `upsert` por `(userId, clientId)` y tiene un índice único. Reintentar no crea duplicados.

**7. ¿Qué pasa si la API está caída?**
La app sigue funcionando: el movimiento se guarda localmente con `pending: true`, el resumen se calcula en el cliente y se muestra un aviso. Al volver la red, `NetInfo` dispara la sincronización.

**8. ¿Cómo se calcula el 50/30/20?**
Sobre los ingresos del mes: 50% necesidades, 30% deseos, 20% ahorro. El ahorro absorbe el residuo del redondeo para que la suma sea exacta.

**9. ¿Por qué el ahorro absorbe el residuo?**
Porque `floor` en necesidades y deseos puede perder pesos. Asignar el resto al ahorro garantiza que `needs + wants + savings = ingreso`.

**10. ¿Por qué los montos son enteros?**
El peso colombiano no usa centavos en la práctica. Los enteros evitan errores de punto flotante y simplifican la base de datos.

**11. ¿Por qué guardan las fechas al mediodía?**
Para que un cambio de zona horaria no mueva el movimiento al día anterior o siguiente. El backend además calcula el mes en UTC-5.

**12. ¿Cómo protegen las rutas?**
En el cliente, `Stack.Protected` según `isAuthenticated`. En el servidor, `requireAuth` valida el Bearer y deja `userId` en `res.locals` antes de llegar al controlador.

**13. ¿Qué pasa si el token expira?**
La API responde `401`. `FinanceContext` detecta ese código y ejecuta `signOut()`, devolviendo al usuario al login.

**14. ¿Cómo separan los datos de dos usuarios en el mismo celular?**
Cada contexto usa un `scope` (el ID del usuario) en la clave: `prolink.cv:<scope>`, `prolink.saved:<scope>`, etc. Al cambiar de cuenta cambian las claves.

**15. ¿Cómo funciona el modo demo?**
Es un usuario local (`id: 'demo'`) sin token. Usa datos de ejemplo y claves `:demo`. No llama a la API, así que se puede presentar sin backend.

**16. ¿Cómo se calcula el match de una oferta?**
`40 + 60 * (habilidades del CV que coinciden / habilidades requeridas)`. Las habilidades se normalizan sin tildes ni mayúsculas. Si la oferta no pide habilidades, el match es 100%.

**17. ¿Por qué ofertas y CV no están en el backend?**
Porque el backend de esta entrega se enfocó en autenticación y finanzas (EPIC-07). El frontend se diseñó para que esos módulos se puedan conectar después sin reescribir las pantallas.

**18. ¿Cómo se genera el PDF?**
Se construye HTML con estilos inline, se escapa el texto, se genera el archivo con `expo-print` y se comparte con `expo-sharing`. En web se imprime un iframe aislado para que el PDF sea el CV y no la app.

**19. ¿Qué pasa si el usuario abre la app sin red?**
Puede entrar si ya tenía sesión guardada. Verá los datos en caché, podrá registrar movimientos y estos quedarán pendientes hasta que vuelva la conexión.

**20. ¿Qué mejoraría si tuvieran más tiempo?**
Mover ofertas, postulaciones y CV al backend; compartir los tipos entre app y API; agregar refresh tokens; pruebas E2E; notificaciones; y un pipeline de CI/CD con EAS.

---

## 14. Guion sugerido para la demo

Duración objetivo: **7–8 minutos**.

| Paso | Qué hacer | Qué decir |
|---|---|---|
| 1 | Abrir la app y mostrar el login | “La app arranca restaurando la sesión; si no hay token, Expo Router muestra el grupo `(auth)`.” |
| 2 | Pulsar **Explorar la app en modo demo** | “El modo demo usa un usuario local y datos de ejemplo, sin depender de Atlas ni de la API.” |
| 3 | Dashboard | “El inicio resume postulaciones activas, ofertas guardadas, mejor match y el estado del presupuesto.” |
| 4 | Ofertas → buscar “frontend” → abrir una oferta | “El match combina un 40% base con las habilidades del CV. Aquí se ven las que ya tengo y las que me faltan.” |
| 5 | Guardar y postularse | “Guardadas y postulaciones se persisten por usuario con AsyncStorage; no se puede postular dos veces.” |
| 6 | Perfil → Mi hoja de vida → editar una sección | “La completitud se calcula con 9 verificaciones. Al editar, el contexto guarda y el porcentaje se recalcula.” |
| 7 | Descargar CV (PDF) | “Se genera el HTML, se convierte a PDF y se comparte con la hoja nativa del sistema.” |
| 8 | Finanzas | “El resumen viene de la API si no hay pendientes; si hay movimientos locales, se calcula en el cliente.” |
| 9 | Regla 50/30/20 y metas | “El ahorro absorbe el residuo para que los tres buckets sumen exactamente el ingreso.” |
| 10 | Nuevo movimiento → activar modo avión → guardar | “El movimiento queda pendiente y se refleja de inmediato. Al recuperar la red, se sincroniza sin duplicarse por el `clientId`.” |
| 11 | Volver a Finanzas y sincronizar | “El badge de la pestaña muestra los pendientes; el botón fuerza la sincronización.” |
| 12 | Cerrar sesión | “Se limpian token, usuario y bandera demo; las claves por `scope` evitan mezclar datos.” |

**Consejo:** antes de la demo, ejecutar `npx expo start -c` y probar el modo demo completo. Si hay backend, verificar `/api/v1/health` y que Atlas tenga la IP autorizada.

Para el guion completo, el plan B y las preguntas de sustentación, ver [`GUIA_PRESENTACION.md`](./GUIA_PRESENTACION.md).

---

## 15. Comandos y verificación

### App móvil

```powershell
cd mobile
npm install
npm start          # QR para Expo Go o teclas a / w
npm run android    # emulador o dispositivo
npm run web        # revisión rápida en navegador
```

### Backend

```powershell
cd prolink-api
npm install
copy .env.example .env   # completar MONGODB_URI y JWT_SECRET
npm run dev              # http://localhost:4000
```

### Calidad

```powershell
cd mobile
npx tsc --noEmit
npx expo lint
npx expo-doctor

cd ..\prolink-api
npm run typecheck
npm test
```

### Problemas comunes

| Síntoma | Causa probable | Solución |
|---|---|---|
| “Project is incompatible with this version of Expo Go” | Expo Go desactualizado | Actualizar Expo Go desde Play Store/App Store |
| “Tried to register two views with the same name…” | Expo Go reabrió el proyecto sin cerrarse | Cerrar Expo Go por completo (`adb shell am force-stop host.exp.exponent`) y abrir de nuevo |
| “Could not connect to any servers in your MongoDB Atlas cluster” | IP no autorizada o cluster pausado | Agregar la IP en **Network Access** y verificar que el cluster esté activo |
| La API responde `503 Base de datos no disponible` | Atlas rechazó la IP pública o el cluster está pausado | Revisar `GET /health` (`db: down`), agregar la IP actual en Atlas y reiniciar la API |
| La IP pública cambió y Atlas vuelve a bloquear | La conexión del hogar usa IP dinámica | Agregar la nueva IP o usar temporalmente `0.0.0.0/0` y revertirlo al terminar la demo |
| La app no conecta con la API en el celular | IP distinta o firewall | Crear `mobile/.env` con `EXPO_PUBLIC_API_URL=http://IP-LAN:4000/api/v1` y reiniciar con `npx expo start -c` |
| El puerto 8081 está ocupado | Otro Metro corriendo | Cerrar el proceso o usar `npx expo start --port 8082` |
| En web, “Postularme” o “Cerrar sesión” no hacen nada | `Alert.alert` es un no-op en React Native Web | Usar `showAlert()` de `src/lib/alert.ts` (ya aplicado en todas las pantallas) |
| El formulario del CV aparece vacío al recargar en web | El borrador se montó antes de cargar AsyncStorage | Abrir `cv/editar` desde la app; la pantalla ya espera a `isLoaded` |

#### Diagnóstico rápido: IP pública vs IP local

Atlas autoriza la **IP pública del PC** que ejecuta el backend. No autoriza la IP del celular ni la IP LAN.

| IP | Para qué sirve | Cómo verla |
|---|---|---|
| Pública (ISP) | Entrar a MongoDB Atlas | `(Invoke-RestMethod https://api.ipify.org?format=json).ip` |
| Local / LAN | Que el celular llegue a la API en la misma Wi-Fi | `ipconfig` (por ejemplo `10.42.159.61`) |
| Del celular | No se usa para Atlas | — |

Comprobaciones, en orden:

```powershell
# 1. Diagnóstico completo: IP pública, DNS del cluster, TCP y conexión real
cd prolink-api
npm run check:db

# 2. ¿La API ve la base?
Invoke-RestMethod http://localhost:4000/api/v1/health
# Esperado: {"status":"ok","db":"up"}
```

`npm run check:db` muestra la IP pública IPv4/IPv6, resuelve el SRV del cluster, prueba TCP contra cada shard e intenta una conexión real. Si falla, imprime la lista de causas en orden. No muestra credenciales.

Si la IP del paso 1 es distinta a la que está en **Atlas → Security → Network Access**, agrega la nueva con `/32`. Si el error es `tlsv1 alert internal error` o `MongooseServerSelectionError`, Atlas está rechazando la conexión: IP no autorizada, cluster pausado o host de otro proyecto. Si `/health` devuelve `db: down`, la API está arriba pero sin base.

> **Para futuros fixes:** no perder tiempo revisando pantallas ni el cliente HTTP. Ejecutar `npm run check:db`, comparar la IP con Atlas y revisar `/health`. La IP pública del hogar cambia con frecuencia y también puede cambiar entre IPv4 e IPv6.

---

## 16. Dónde tocar el código

| Quiero… | Archivo |
|---|---|
| Cambiar colores, tipografía o espaciados | `mobile/src/theme.ts` |
| Agregar una pantalla nueva | Crear archivo en `mobile/src/app/...` |
| Cambiar la protección de rutas | `mobile/src/app/_layout.tsx` |
| Agregar una pestaña | `mobile/src/app/(tabs)/_layout.tsx` |
| Cambiar el login o el registro | `mobile/src/app/(auth)/login.tsx`, `register.tsx` |
| Cambiar la lógica de sesión | `mobile/src/context/AuthContext.tsx` |
| Cambiar la URL o el manejo de errores de la API | `mobile/src/lib/api.ts` |
| Cambiar dónde se guardan los datos | `mobile/src/lib/storage.ts` |
| Cambiar el cálculo 50/30/20 en la app | `mobile/src/lib/budget.ts` |
| Cambiar el cálculo 50/30/20 en el servidor | `prolink-api/src/services/budget.service.ts` |
| Agregar un endpoint | `prolink-api/src/routes/index.ts` + controlador |
| Cambiar validaciones del backend | Controlador correspondiente (Zod) |
| Cambiar el esquema de movimientos | `prolink-api/src/models/Transaction.ts` |
| Cambiar el texto del PDF | `mobile/src/app/cv/index.tsx` (`buildCVHtml`) |
| Cambiar el match de ofertas | `mobile/src/data/offers.ts` (`matchScore`) |
| Cambiar datos de ejemplo | `mobile/src/data/demo.ts` |

---

## 17. Alcance actual y trabajo futuro

### Lo que ya está implementado

- Registro, login, restauración de sesión y modo demo.
- Dashboard con métricas reales del estado local.
- Ofertas con búsqueda, filtros, guardado y detalle.
- Ficha de empresa con sector, sede, equipo, sitio web y sus ofertas activas.
- Postulaciones con seguimiento y prevención de duplicados.
- Roles estudiante/empresa con permisos en la API y panel de postulantes para la empresa.
- Recuperación de contraseña con código de 6 dígitos enviado por correo.
- Hoja de vida editable, completitud y exportación a PDF.
- Finanzas con API, resumen 50/30/20, metas, historial y modo offline.
- Sincronización idempotente con `clientId`.
- Validación, manejo de errores y seguridad básica en el backend.

### Extensiones naturales

1. **Backend de ofertas y CV**: mover los datos locales a MongoDB y reutilizar los contextos.
2. **Paquete compartido de tipos/contratos**: evitar duplicar `Transaction` entre app y API.
3. **Refresh tokens**: sesiones más largas sin obligar a volver a iniciar sesión.
4. **Pruebas E2E** con Detox o Maestro para los flujos críticos.
5. **Notificaciones** de nuevas ofertas y recordatorios de presupuesto.
6. **CI/CD** con GitHub Actions + EAS Build/Update.
7. **Accesibilidad y modo oscuro** usando los tokens de `theme.ts`.

---

> **Resumen para cerrar la sustentación:** ProLink separa pantallas, estado, infraestructura y datos; usa Expo Router para que la navegación sea declarativa; concentra la comunicación con el servidor en `lib/api.ts`; y resuelve el offline con `clientId` + upsert idempotente. Esa combinación es la que permite explicar el código carpeta por carpeta y flujo por flujo.

# Despliegue de ProLink

Guía de DevOps para dejar la API pública, la base de datos en producción y un
APK instalable. Responsable: **Edwin**.

## Resumen

| Pieza | Servicio | Estado |
|---|---|---|
| API | Render (plan free) | Pendiente de crear el servicio |
| Base de datos | MongoDB Atlas (M0) | Pendiente de crear `prolink_prod` |
| App Android | EAS Build (perfil `preview`) | Pendiente de `eas init` |
| CI | GitHub Actions | Configurado en `.github/workflows/ci.yml` |

```
Expo / APK  ──HTTPS──▶  Render (prolink-api)  ──TLS──▶  Atlas (prolink_prod)
```

---

## 0. Requisitos

- Cuenta en [Render](https://render.com) con acceso al repositorio de GitHub.
- Cuenta en [MongoDB Atlas](https://cloud.mongodb.com) con permisos de owner.
- Cuenta en [Expo](https://expo.dev) con acceso al proyecto.
- `npm` y `npx` instalados.
- Rama con estos cambios mergeada en `main` (Render despliega desde `main`).

---

## 1. MongoDB Atlas de producción

1. **Crear el proyecto** `prolink` si no existe.
2. **Crear el cluster** M0 (free) en la región más cercana (`AWS / us-east-1` o
   `GCP / us-central1`).
3. **Crear la base separada**: en *Database Access* no se crea la base, se crea
   al primer insert. Usa el nombre `prolink_prod` en la cadena de conexión.
   La base de desarrollo (`prolink`) se queda intacta.
4. **Usuario de aplicación** en *Database Access* → *Add New Database User*:
   - Username: `prolink_app`
   - Password: generada de 32+ caracteres, guardada en el gestor de secretos.
   - *Built-in Role*: `Read and write to any database` **solo si** no puedes
     limitar por base; lo ideal es *Specific Privilege* → `readWrite` sobre
     `prolink_prod`.
5. **Network Access** → *Add IP Address*:
   - Render no ofrece IP fija en el plan free, así que hay que permitir
     `0.0.0.0/0`.
   - Mitigación: usuario limitado a `prolink_prod`, contraseña fuerte, TLS
     obligatorio y rate limit en la API.
   - Si más adelante se pasa a un plan con IP fija o Private Endpoint, se
     restringe a esa IP.
6. **Cadena de conexión** → *Connect* → *Drivers* → Node.js:

   ```
   mongodb+srv://prolink_app:<password>@<cluster>.mongodb.net/prolink_prod?retryWrites=true&w=majority
   ```

7. **Backups**: M0 no incluye backups automáticos. Dos opciones:
   - Subir a M2 (backups continuos), o
   - Ejecutar `mongodump` manual antes de cada entrega:

     ```powershell
     mongodump --uri "mongodb+srv://prolink_app:<password>@<cluster>.mongodb.net/prolink_prod" --out .\backups\prolink_prod
     ```

     Los backups van a `backups/`, que **no** se versiona.

---

## 2. API en Render

1. Render Dashboard → **New** → **Blueprint**.
2. Conectar el repositorio `wytreep/prolink`.
3. Render detecta `prolink-api/render.yaml` y propone el servicio `prolink-api`.
   Si creas el servicio a mano, el **Build Command** debe ser
   `npm ci --include=dev && npm run build`: sin `--include=dev`, npm omite
   `typescript` y `@types/*` porque `NODE_ENV=production`.
4. Completar las variables marcadas como secretas:
   - `MONGODB_URI` → cadena de Atlas del paso 1.
   - `JWT_SECRET` → generar con:

     ```powershell
     node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
     ```

   - `CORS_ORIGIN` → solo si se publica la versión web (por ejemplo
     `https://prolink.expo.app`). Vacío para apps nativas.
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` y `MAIL_FROM` →
     opcionales; habilitan el envío real del código de recuperación de
     contraseña. Sin ellos, `/auth/forgot-password` responde `503` en
     producción.
5. **Apply**. El primer deploy tarda unos minutos.
6. Copiar la URL pública, con forma `https://prolink-api.onrender.com`.
   Si el nombre ya está ocupado, Render pedirá otro; en ese caso hay que
   actualizar `mobile/eas.json` y `mobile/.env.production`.

### Verificar

```powershell
curl https://prolink-api.onrender.com/api/v1/health
```

Respuesta esperada:

```json
{ "status": "ok", "db": "up" }
```

Si devuelve `503` con `"db":"down"`, revisar `MONGODB_URI` y la lista de IP de
Atlas.

> El plan free **duerme** el servicio tras 15 minutos sin tráfico. La primera
> petición tarda ~30 s. Para la sustentación, abrir la app 5 minutos antes o
> usar el plan Starter.

---

## 3. App móvil apuntando a producción

1. Reemplazar la URL de ejemplo por la real en:
   - `mobile/eas.json` → perfiles `preview` y `production`.
   - `mobile/.env.production`.
2. Verificar que la URL termina en `/api/v1`.

---

## 4. APK con EAS

1. Instalar el CLI (una vez):

   ```powershell
   npm install -g eas-cli
   eas login
   ```

2. Inicializar el proyecto (una vez, desde `mobile/`):

   ```powershell
   cd mobile
   eas init
   ```

   Esto agrega `extra.eas.projectId` en `app.json`. **Ese cambio sí se
   versiona.**

3. Generar el APK de distribución interna:

   ```powershell
   eas build --platform android --profile preview
   ```

4. Al terminar, EAS entrega un enlace de descarga y un QR. Ese enlace es el que
   se comparte con el profesor y los compañeros.

5. Para publicar en Play Store (opcional):

   ```powershell
   eas build --platform android --profile production
   eas submit --platform android --profile production
   ```

> El perfil `preview` genera **APK**; `production` genera **AAB**.
> Si el build falla por `expo-doctor`, usar `npx --yes expo-doctor@1.21.6`
> (la 1.21.7 tiene un bug con `@expo/env`).

---

## 5. Integración continua

`.github/workflows/ci.yml` corre en cada push y Pull Request hacia `main`:

| Job | Pasos |
|---|---|
| `api` | `npm ci`, `typecheck`, `test`, `build` |
| `mobile` | `npm ci`, `typecheck`, `lint` |

Si un job falla, el PR queda marcado en rojo y no se mergea.

---

## 6. Rollback

**API (Render):**

1. Render → servicio `prolink-api` → *Deploys*.
2. Elegir el deploy anterior → **Redeploy**.

**Base de datos:**

1. Restaurar el `mongodump` más reciente:

   ```powershell
   mongorestore --uri "mongodb+srv://prolink_app:<password>@<cluster>.mongodb.net/prolink_prod" .\backups\prolink_prod
   ```

**App:**

- Los APK ya descargados siguen funcionando.
- Para volver a una versión anterior, rebuild desde el commit anterior:

  ```powershell
  git switch main
  git log --oneline -5
  eas build --platform android --profile preview
  ```

---

## 7. Checklist de entrega

- [ ] Cluster de Atlas creado con base `prolink_prod`.
- [ ] Usuario `prolink_app` con permisos mínimos.
- [ ] `0.0.0.0/0` agregado en Network Access (o IP fija si hay plan pago).
- [ ] `JWT_SECRET` de 48 bytes generado y guardado.
- [ ] Servicio de Render desplegado y en estado *Live*.
- [ ] `GET /api/v1/health` responde `200` con `"db":"up"`.
- [ ] Registro y login funcionan contra la API pública.
- [ ] Un gasto creado desde la app aparece en Atlas.
- [ ] `EXPO_PUBLIC_API_URL` apunta a Render en `eas.json` y `.env.production`.
- [ ] `eas init` ejecutado y `projectId` en `app.json`.
- [ ] APK generado y enlace compartido.
- [ ] CI en verde en `main`.
- [ ] Backup manual ejecutado antes de la sustentación.

---

## 8. Problemas comunes

| Síntoma | Causa probable | Solución |
|---|---|---|
| `503` con `"db":"down"` | IP no permitida o URI mal formada | Revisar Network Access y la cadena de Atlas |
| `MongooseServerSelectionError` | Cluster pausado | Reanudar el cluster en Atlas |
| `JWT_SECRET debe tener al menos 32 caracteres` | Variable vacía o corta | Regenerar el secreto |
| `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` | Falta `trust proxy` | Ya resuelto en `app.ts` cuando `NODE_ENV=production` |
| `TS7016: Could not find a declaration file for module 'express'` | `npm ci` omitió las `devDependencies` por `NODE_ENV=production` | Build Command debe ser `npm ci --include=dev && npm run build` |
| La app no conecta en el APK | URL con `localhost` o sin `/api/v1` | Corregir `EXPO_PUBLIC_API_URL` y rebuild |
| Primera petición tarda 30 s | Servicio free dormido | Abrir la app antes de la demo o subir de plan |
| `Cannot find module '@expo/env'` | Bug de `expo-doctor` 1.21.7 | Usar `expo-doctor@1.21.6` |

# Guía del día 1: montar el proyecto y desplegarlo

Objetivo de hoy: que el repositorio exista, que **todos** podáis arrancar la app en vuestro ordenador, que esté **publicada en Render** y que la rama `main` esté protegida.

El zip incluye tres specs ya implementadas y probadas:
- `sdd/specs/features/001-esqueleto.md`: repo, esqueleto, seguridad base, CI y despliegue.
- `sdd/specs/features/002-login.md`: login, sesión en cookie y rutas protegidas.
- `sdd/specs/features/003-ssrf-guard.md`: guard anti-SSRF para el futuro escaneo.

Hoy no se programa: se revisan las specs, se monta, se entiende y se despliega.

---

## Reparto

| Quién | Qué |
|---|---|
| **Persona A** (una sola) | Pasos 1 a 6: crea el repo, sube el código, protege `main` y despliega en Render |
| **Resto del equipo** | Paso 0 mientras tanto; cuando A termine el paso 3, pasos 7 y 8 en su ordenador |
| **Todos** | Leer `sdd/README.md` y las specs 002 y 003 (20 minutos), paso 9: leer el código (30 minutos), y llevar las preguntas a Data y a Ciber (`sdd/specs/decisiones/abiertas.md`) |

---

## Paso 0. Preparar el ordenador (todos)

1. **Node 24.** Comprueba la versión con `node -v`. Tiene que empezar por `v24`. Si no, instala la versión **24 LTS** desde nodejs.org.
2. **Git**: comprueba con `git --version`.
3. **PostgreSQL 16** en local (lo habéis usado en el bootcamp). Comprueba con `psql --version`. Crea un usuario y **dos** bases de datos: una para desarrollar y otra solo para los tests (los tests la vacían cada vez):

   ```sql
   -- Ejecutar en psql como administrador (usuario postgres). Elige tu propia contraseña.
   CREATE USER hornet WITH PASSWORD 'elige-una-contraseña-local';
   CREATE DATABASE hornet_app OWNER hornet;
   CREATE DATABASE hornet_test OWNER hornet;
   ```
4. **Navegador:** Chrome, Edge o Firefox. La cookie de sesión es `Secure` y Safari no la acepta en `http://localhost`.
5. **gitleaks** (busca contraseñas antes de cada commit):
   - Windows: `winget install Gitleaks.Gitleaks` o `scoop install gitleaks`
   - macOS: `brew install gitleaks`
   - Linux: descarga el binario desde la página de *releases* de gitleaks en GitHub.

   Comprueba con `gitleaks version`. Si no lo consigues instalar, no bloquea: el CI lo comprueba igualmente.

> **Por qué gitleaks:** si una contraseña llega a GitHub, aunque borres el commit sigue en el historial. Hay que rotarla y avisar a Ciber. Es mucho mejor que no llegue nunca.

---

## Paso 1. Crear el repositorio (persona A)

1. En GitHub: **New repository** → nombre `hornet-app` → **sin** README, sin `.gitignore` y sin licencia (ya los traemos).
   - **Público o privado:** pregúntalo al mentor. Si es privado, el análisis CodeQL no funciona gratis (ver paso 5).
2. Descomprime el zip del esqueleto en una carpeta `hornet-app` y abre una terminal **dentro** de ella.

---

## Paso 2. Primer commit en `main` (persona A)

Es la **única vez** que se escribe directamente en `main`: hace falta una rama `main` para poder abrir PR contra ella. Se sube solo lo mínimo.

```bash
git init -b main
git add .gitignore README.md
git commit -m "chore: commit inicial"
git remote add origin https://github.com/ORGANIZACION/hornet-app.git
git push -u origin main
```

(Cambia `ORGANIZACION` por vuestro usuario u organización de GitHub.)

---

## Paso 3. Subir el esqueleto en una rama y abrir la PR (persona A)

```bash
git checkout -b feat/esqueleto-login-ssrf
npm ci
cp .env.example .env        # en Windows (cmd): copy .env.example .env
```

Rellena el `.env` (ver el paso 7: `DATABASE_URL`, `TEST_DATABASE_URL` y `JWT_SECRET`).

`npm ci` instala las dependencias **exactamente** con las versiones del `package-lock.json`, y además activa husky (las comprobaciones automáticas de antes de cada commit).

Antes de subir nada, comprueba que todo está en verde:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Deben terminar sin errores. En los tests verás `90 passed`. Si no has rellenado `TEST_DATABASE_URL`, verás `79 passed | 11 skipped`: los tests del login se saltan en local sin base de datos de pruebas, pero en el CI se ejecutan siempre. Entonces:

```bash
git add .
git commit -m "feat: esqueleto, login con sesión en cookie y guard anti-SSRF"
git push -u origin feat/esqueleto-login-ssrf
```

> **Una PR o tres:** la norma es una PR por spec. Como el código de las specs 001, 002 y 003 llega junto, lo más sencillo es una sola PR. Decídselo a Ciber en la descripción y enlazad las tres specs. Si prefieren tres PR, se pueden separar por carpetas.

Al hacer `git commit` verás que se ejecutan solas dos cosas:
- **pre-commit:** ESLint y Prettier sobre lo que cambias, y gitleaks si lo tienes instalado.
- **commit-msg:** si el mensaje no sigue el formato `tipo: descripción`, el commit se cancela. Tipos válidos: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `ci`, `build`, `perf`, `revert`.

En GitHub aparecerá el botón **Compare & pull request**: ábrela. La plantilla de PR se rellena sola; marca la checklist de seguridad. En la sección "Dependencias nuevas" pega la tabla de herramientas de `sdd/specs/proyecto/02-arquitectura-y-estructura.md`: es la primera PR y Ciber tiene que ver todo.

---

## Paso 4. Dar acceso a Ciberseguridad y configurar CODEOWNERS (persona A)

1. **Settings → Collaborators** (o *Manage access*): invita a vuestro equipo y a los de Ciberseguridad con permiso **Write**.
2. Edita `.github/CODEOWNERS` en la rama de la PR: cambia `@usuario-ciber-1 @usuario-ciber-2` por los usuarios reales de GitHub de Ciberseguridad. Commit:

   ```bash
   git add .github/CODEOWNERS
   git commit -m "chore: añadir a Ciberseguridad como revisores obligatorios"
   git push
   ```

> **Qué es CODEOWNERS:** un archivo que le dice a GitHub quién tiene que revisar cada carpeta. Con `*` le decimos que Ciber revisa todo.

---

## Paso 5. Proteger la rama `main` (persona A)

**Settings → Branches → Add branch ruleset** (o *Add rule*) para `main`:

- [x] **Require a pull request before merging**
  - [x] Require approvals: **1**
  - [x] **Require review from Code Owners** (así la aprobación tiene que ser de Ciber)
- [x] **Require status checks to pass**: añade `Lint, tipos, tests y build` y `Búsqueda de secretos (gitleaks)`. Aparecen en la lista cuando el CI se ha ejecutado al menos una vez en la PR.
- [x] **Block force pushes**
- [x] Restrict deletions

Si el repo es **privado** y CodeQL falla, borrad `.github/workflows/codeql.yml` en esta misma PR y preguntad a Ciber qué herramienta prefieren (pregunta C4).

En **Settings → Code security**, activa **Dependabot alerts** y **Secret scanning** si aparecen: avisan de dependencias vulnerables y de secretos subidos.

Cuando Ciber apruebe y el CI esté en verde: **Merge**.

---

## Paso 6. Desplegar en Render (persona A, después del merge)

1. En Render: **New → Blueprint** → conecta tu cuenta de GitHub → elige `hornet-app`.
2. Render lee el archivo `render.yaml` y te propone crear dos cosas:
   - **hornet-app**: el servicio web (back + front juntos).
   - **hornet-db**: la base de datos PostgreSQL 16.
3. Pulsa **Apply** y espera a que termine el build (unos minutos). Al arrancar, la app aplica sola las migraciones (`npm start` ejecuta primero `migrate`).
4. Abre `https://TU-SERVICIO.onrender.com/api/v1/health`: debe responder `{"status":"ok"}`.
5. Abre `https://TU-SERVICIO.onrender.com`: debe aparecer la pantalla de **login**.

### Crear el primer usuario en Render

La base de datos no acepta conexiones desde Internet. Para crear usuarios hay que abrirla **un momento** solo a tu IP:

1. En Render, abre **hornet-db → Info → Networking / Access Control** y añade tu IP pública (Render suele ofrecer el botón para añadir la tuya).
2. Copia la **External Database URL** de esa misma página. **Es un secreto:** no la pegues en el chat del equipo ni en el repo.
3. En tu terminal, en la carpeta del proyecto (sustituye el texto entre comillas por la URL):

   ```bash
   DATABASE_URL="pega-aquí-la-external-url" npm run user:create -w apps/api -- tu-email@dominio.test sales
   ```
   En PowerShell: `$env:DATABASE_URL="..."; npm run user:create -w apps/api -- tu-email@dominio.test sales`

   Esto usa tu `.env` para el resto de variables, pero la `DATABASE_URL` de la terminal tiene prioridad.
4. **Quita tu IP** de la lista de acceso. La lista debe quedar vacía otra vez.

Qué hace `render.yaml`, línea a línea, en lo importante:
- `buildCommand: npm ci --include=dev && npm run build`: instala también las herramientas de desarrollo porque TypeScript y Vite se necesitan para compilar.
- `startCommand: npm start`: arranca el backend, que también sirve el frontend.
- `healthCheckPath`: Render llama a `/api/v1/health` para saber si la app está viva.
- `TRUST_PROXY=1`: Render pone un proxy delante. Sin esto, el rate limit pensaría que todas las peticiones vienen de la misma IP.
- `JWT_SECRET` con `generateValue: true`: Render genera la clave de las sesiones. Nunca está en el repo.
- `ipAllowList: []`: la base de datos **no** acepta conexiones desde Internet.

**A tener en cuenta:**
- Con el plan gratuito, el servicio se duerme tras 15 minutos sin visitas y tarda en despertar. **Abrid la app 2 minutos antes de la presentación.**
- Cada merge a `main` vuelve a desplegar automáticamente.
- Pega la URL en el canal del equipo y en `README.md`.

---

## Paso 7. Arrancar el proyecto en local (resto del equipo)

```bash
git clone https://github.com/ORGANIZACION/hornet-app.git
cd hornet-app
npm ci
cp .env.example .env        # en Windows (cmd): copy .env.example .env
```

Rellena tu `.env` (es tuyo, **nunca** se sube a Git):

| Variable | Qué poner |
|---|---|
| `DATABASE_URL` | `postgres://hornet:TU-CONTRASEÑA@localhost:5432/hornet_app` |
| `TEST_DATABASE_URL` | `postgres://hornet:TU-CONTRASEÑA@localhost:5432/hornet_test` |
| `JWT_SECRET` | Genera uno con `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"` |

Crea las tablas y tu usuario. La contraseña se pide sin mostrarse en pantalla y debe tener mínimo 12 caracteres:

```bash
npm run migrate -w apps/api
npm run user:create -w apps/api -- tu-email@dominio.test sales
```

Para deshacer la última migración: `npm run migrate:down -w apps/api`.

Abre **dos terminales** en la carpeta del proyecto:

```bash
# Terminal 1: backend en http://localhost:3000
npm run dev:api

# Terminal 2: frontend en http://localhost:5173
npm run dev:web
```

Abre http://localhost:5173: te lleva a `/login`. Entra con tu usuario y verás el mapa con **"API conectada"**.

> **Por qué dos puertos y no hay problema de CORS:** Vite (5173) reenvía todo lo que empieza por `/api` al backend (3000). El navegador cree que todo viene del mismo sitio. En producción es literalmente el mismo sitio.

---

## Paso 8. Comprobar que entiendes las herramientas de seguridad (todos, 15 min)

Con el backend arrancado, prueba en otra terminal. Si estás en Windows, usa Git Bash, o en PowerShell escribe `curl.exe` en lugar de `curl`.

```bash
# 1. Ruta de salud: solo dice "ok", nada de versiones
curl -i http://localhost:3000/api/v1/health
```
Fíjate en las cabeceras: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Request-Id`, `RateLimit`… y que **no** aparece `X-Powered-By: Express`. Eso es helmet.

```bash
# 2. Cualquier ruta de la API sin sesión: 401 con formato único y requestId
curl -i http://localhost:3000/api/v1/no-existe
```

```bash
# 3. POST sin la cabecera anti-CSRF: 403
curl -i -X POST http://localhost:3000/api/v1/auth/login -H "Content-Type: application/json" -d "{}"
```

```bash
# 4. JSON roto (con la cabecera): 400 sin stacktrace
curl -i -X POST http://localhost:3000/api/v1/auth/login -H "X-Requested-With: hornet-app" -H "Content-Type: application/json" -d "{roto"
```

```bash
# 5. Login incorrecto: mismo mensaje exista o no el email. Repítelo 11 veces y verás el 429 (rate limit).
curl -i -X POST http://localhost:3000/api/v1/auth/login -H "X-Requested-With: hornet-app" -H "Content-Type: application/json" -d "{\"email\":\"nadie@dominio.test\",\"password\":\"x\"}"
```

```bash
# 6. Una web que no está en la lista de CORS: no recibe Access-Control-Allow-Origin
curl -i http://localhost:3000/api/v1/health -H "Origin: https://web-mala.example"
```

```bash
# 7. Variables de entorno: cambia PORT=abc en tu .env y arranca el backend.
#    No arranca y dice qué variable está mal. Después vuelve a poner PORT=3000.
```

En el navegador, después de entrar: abre las herramientas de desarrollo (F12) → **Application → Cookies**. Verás `hornet_session` marcada como `HttpOnly`, `Secure` y `SameSite Strict`. En **Local Storage** no hay nada.

Y para ver ESLint de seguridad en acción, escribe temporalmente en cualquier componente del front:

```tsx
localStorage.setItem('token', 'x');
```

`npm run lint` lo marcará como error: **está prohibido guardar tokens en el navegador**. Borra la línea.

---

## Paso 9. Leer el código (todos, 30 min)

En este orden, porque cada archivo usa el anterior:

| Archivo | Qué aprendes |
|---|---|
| `apps/api/src/config/env.ts` | Cómo Zod valida las variables de entorno al arrancar |
| `apps/api/src/lib/appError.ts` | Errores "controlados", cuyo mensaje sí puede ver el usuario |
| `apps/api/src/middleware/security.ts` | helmet, cors, hpp y los dos rate limits, con comentarios |
| `apps/api/src/middleware/errorHandler.ts` | El formato único de errores y por qué nunca se envía el stacktrace |
| `apps/api/src/app.ts` | **El orden de los middlewares importa**: id de petición → seguridad → lectura del cuerpo → rutas → errores |
| `apps/api/src/server.ts` | Arranque con `async` + `try/catch`, y cierre limpio |
| `apps/api/migrations/001_create_users.up.sql` y `.down.sql` | Una migración y cómo se deshace |
| `apps/api/src/modules/auth/` | Las cuatro capas: `routes` → `controller` → `service` → `repository` |
| `apps/api/src/middleware/auth.ts` y `csrf.ts` | Cómo se protege todo por defecto |
| `apps/api/src/security/ssrfGuard.ts` | Cómo se bloquean las IPs internas antes de cualquier petición |
| `apps/api/test/` | Cómo se prueba una API sin abrir ningún puerto (supertest), y la tabla de casos del SSRF |
| `apps/web/src/lib/apiClient.ts` | El único sitio por donde el front habla con el back |
| `apps/web/src/app/App.tsx` | Rutas con carga diferida (`lazy`) y protegidas con `RequireAuth` |
| `apps/web/src/app/AuthContext.tsx` | La sesión se pregunta al servidor (`/auth/me`): el navegador no guarda tokens |
| `apps/web/src/styles.css` | Mobile first: primero móvil, después `@media (min-width: 768px)` |

**Dos cosas de TypeScript que os van a sorprender:**
1. En el backend los imports llevan `.js` aunque el archivo sea `.ts`: `import { AppError } from '../lib/appError.js'`. Node trabaja con el archivo ya compilado (`.js`) y TypeScript lo entiende así.
2. Está prohibido `any`. Si no sabes el tipo de algo, usa `unknown` y compruébalo antes de usarlo (mira `isBodyParserError` en `errorHandler.ts`).

---

## Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| `No se pudo arrancar la API: Variables de entorno inválidas o ausentes: X` | Revisa la variable `X` en tu `.env` |
| `node: .env: not found` al hacer `npm run dev:api` | No has creado el `.env`: `cp .env.example .env` |
| `EADDRINUSE: address already in use :::3000` | Ya tienes algo en el puerto 3000. Ciérralo o cambia `PORT` en `.env` (y el proxy en `apps/web/vite.config.ts`) |
| El front dice "No se puede conectar con la API" | El backend no está arrancado (terminal 1) |
| `No se pudo arrancar la API` + `ECONNREFUSED` o `password authentication failed` | PostgreSQL no está arrancado o la `DATABASE_URL` del `.env` no es correcta |
| Haces login y vuelves a la pantalla de login | Estás en Safari (no acepta cookies `Secure` en `localhost`): usa Chrome, Edge o Firefox |
| `relation "users" does not exist` | Falta `npm run migrate -w apps/api` |
| `Ejecuta este script en una terminal interactiva` | `user:create` necesita una terminal normal (no la consola integrada de algunos editores) |
| `npm ci` falla con `EBADENGINE` | Necesitas Node 24 (24.11.0 o superior): instálalo desde nodejs.org |
| El commit se cancela con "Mensaje de commit no válido" | Usa el formato `tipo: descripción`, por ejemplo `docs: corregir el README` |
| En Render el build falla con `tsc: not found` | El `buildCommand` debe llevar `--include=dev` (ya está en `render.yaml`) |

---

## Qué toca mañana (viernes 11)

Ya está hecho lo que estaba previsto para el viernes (login y `ssrfGuard`). Lo que queda sin depender de nadie:

1. **Revisar las specs 002 y 003 en equipo** y conseguir la aprobación de Ciber en la PR.
2. **Tabla `provinces`** con las 52 provincias (código INE, nombre, latitud y longitud). Antes de escribirla, acordad de qué fuente oficial sacáis las coordenadas.
3. **Empresas de prueba propias** con dominios `.test`, solo para avanzar con la lista y el mapa hasta que lleguen las de Data. Ojo: la tabla `companies` depende de las preguntas D1 y D3, así que creadla cuando haya respuesta.

Cada tarea empieza escribiendo su spec en `sdd/specs/features/` copiando `_plantilla.md`.

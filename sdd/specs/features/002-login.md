## Feature 002: Login de vendedor y rutas protegidas

### Problema
Solo el equipo de ventas puede usar la herramienta. Todo endpoint, salvo `/health` y `/auth/login`, exige autenticación (`sdd/rules/backend/03-seguridad-backend.md`), así que el login es la base del resto de funcionalidades.

### Solución
Login con email y contraseña; la sesión vive en una cookie que el navegador no puede leer.

#### Backend
- Tabla `users` en PostgreSQL, creada con una migración SQL reversible.
- Contraseñas guardadas con bcrypt (coste 12).
- Al hacer login se crea un JWT de vida corta que va **solo** dentro de una cookie `httpOnly` + `Secure` + `SameSite=Strict`.
- Un middleware protege por defecto todas las rutas de `/api/v1`, salvo las públicas.
- **No hay registro público.** `sdd/specs/proyecto/03-contratos-api.md` no define ningún endpoint de registro, así que los usuarios se crean con un script de terminal.

#### Frontend
- Pantalla de login, sesión leída desde `/auth/me`, botón de salir y redirección a `/login` si no hay sesión.

### Restricciones
- Reglas comunes: `comun/01-stack.md`, `comun/02-arquitectura.md` (routes → controller → service → repository), `comun/06-seguridad-y-checklist-pr.md`.
- Reglas de backend: `backend/01-validacion-y-errores.md`, `backend/02-base-de-datos.md`, `backend/03-seguridad-backend.md`.
- Reglas de frontend: `frontend/01-requisitos-frontend.md`, `frontend/02-seguridad-frontend.md`.
- No crear tablas que dependan de Data (`companies`, `scores`…) hasta tener respuesta a D1 y D3.
- No guardar el JWT en el cuerpo de la respuesta, ni en `localStorage`, ni en `sessionStorage`.
- No revelar si un email existe o no (mismo error y tiempo de respuesta parecido).

### Contrato
```
POST /api/v1/auth/login    cuerpo { email, password }
  200 { user: { id, email, role } } + Set-Cookie: hornet_session=<JWT>; HttpOnly; Secure; SameSite=Strict; Path=/
  400 VALIDATION_ERROR       cuerpo inválido
  401 INVALID_CREDENTIALS    email o contraseña incorrectos, o usuario desactivado
  429 TOO_MANY_REQUESTS      más de 10 intentos en 15 minutos desde la misma IP

POST /api/v1/auth/logout   → 204 y borra la cookie (requiere sesión)
GET  /api/v1/auth/me       → 200 { user: { id, email, role } } | 401 UNAUTHENTICATED
```

**Defensa adicional contra CSRF** (fila "Sesión" de la checklist de `comun/06-seguridad-y-checklist-pr.md`): toda petición `POST`, `PATCH`, `PUT` o `DELETE` a `/api` debe llevar la cabecera `X-Requested-With: hornet-app`. Sin ella → `403 CSRF_HEADER_MISSING`. Un formulario de otra web no puede añadir cabeceras propias.

**Tabla** (según `sdd/specs/backend/01-modelo-de-datos.md`):
```
users (id uuid PK DEFAULT gen_random_uuid(), email text UNIQUE NOT NULL, password_hash text NOT NULL,
       role user_role NOT NULL DEFAULT 'sales', is_active boolean NOT NULL DEFAULT true,
       created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())
user_role ENUM ('sales', 'admin')
```
El email se guarda en minúsculas. Hay un `CHECK` que lo comprueba en la base de datos.

**Variables de entorno nuevas:** `DATABASE_URL` (pasa a ser obligatoria), `JWT_SECRET` (mínimo 32 caracteres; en Render la genera la propia plataforma) y `JWT_TTL_MINUTES` (por defecto 120).

**Migraciones:** archivos SQL numerados en `apps/api/migrations/` (`NNN_nombre.up.sql` y `NNN_nombre.down.sql`), aplicados por un script propio (`npm run migrate`) que usa `pg` y registra cada migración en la tabla `schema_migrations`. Se aplican solas al arrancar en Render.
> Decisión de esta spec: no se añade `node-pg-migrate` porque un script de unas 60 líneas con `pg` (que el equipo ya conoce) basta, y los `.sql` sirven igual si más adelante se cambia de herramienta. El equipo debe revisarla.

**Script:** `npm run user:create -w apps/api -- correo@dominio.test sales` pide la contraseña sin mostrarla en pantalla (mínimo 12 caracteres).

**Primer usuario en producción (Render):** la base de datos no acepta conexiones desde Internet (`ipAllowList: []`). Para crear usuarios: en Render, se añade **temporalmente** la IP propia a la lista de acceso de `hornet-db`, se ejecuta el script en local con la *External Database URL* y después se quita la IP. Los pasos están en `docs/GUIA-DIA-1.md`.

### Criterios de aceptación
- [x] `npm run migrate` crea la tabla y `npm run migrate:down` la deshace.
- [x] Login correcto → 200, cookie con `HttpOnly`, `Secure` y `SameSite=Strict`, y el JWT **no** aparece en el cuerpo.
- [x] Contraseña incorrecta y email inexistente → la misma respuesta 401.
- [x] Usuario desactivado (`is_active = false`) → 401, también si ya tenía una cookie válida.
- [x] Sin cookie, con cookie manipulada o caducada → 401 en `/auth/me`.
- [x] Un JWT firmado con algoritmo `none` u otra clave → 401.
- [x] Mutación sin `X-Requested-With` → 403.
- [x] El undécimo intento de login en 15 minutos → 429.
- [x] Logout borra la cookie.
- [x] Front: sin sesión, cualquier pantalla redirige a `/login`; tras el login, vuelve al mapa; "Salir" cierra sesión. Estados de carga y error en el formulario.

### Seguridad
| Fila de la checklist | Cómo se cumple |
|---|---|
| Secretos | `JWT_SECRET` y `DATABASE_URL` solo en `.env` / Render; `.env.example` sin valores reales |
| Input de API | Zod en el cuerpo del login (email válido, máximo 254 caracteres; contraseña de 1 a 200) |
| SQL | Solo consultas con `$1, $2…` en el repositorio |
| Sesión | Cookie `httpOnly` + `Secure` + `SameSite=Strict`, cabecera anti-CSRF, JWT HS256 con algoritmo fijado al verificar |
| Respuestas API | Errores con el formato único; nunca se devuelve `password_hash` |
| Dependencias | `pg` 8.23.1, `bcrypt` 6.0.0, `jsonwebtoken` 9.0.3 (+ sus `@types`) |

### Integración
Las specs siguientes cuelgan sus rutas del router protegido y reciben el usuario en `res.locals.user`. `audit_log` (`sdd/specs/backend/01-modelo-de-datos.md`) no se crea en esta spec.

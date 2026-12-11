## Feature 001: Esqueleto del proyecto y primer despliegue

### Problema
El equipo necesita una base común sobre la que construir: un repositorio con normas, un backend y un frontend que arrancan, comprobaciones automáticas y una URL pública. Sin esto, cada persona trabaja a su manera y el despliegue se deja para el final, que es cuando más falla.

### Solución
Monorepo con npm workspaces (`apps/api` y `apps/web`) en TypeScript estricto. Todo se despliega en Render como un único servicio.

#### Backend
El backend Express expone `GET /api/v1/health` con todas las capas de seguridad ya montadas.

#### Frontend
El frontend React muestra la navegación de la app (mobile first) con pantallas vacías y comprueba que habla con la API.

### Restricciones
- Todas las reglas de `sdd/rules/`, en especial `comun/01-stack.md` y `comun/06-seguridad-y-checklist-pr.md` (checklist).
- No incluye login, base de datos ni lógica de negocio: eso son las specs 002 en adelante.
- No se instala ninguna dependencia que no se use en esta spec (salvo `cookie-parser`, que deja preparada la sesión).

### Contrato
```
GET /api/v1/health            → 200 { "status": "ok" }
GET /api/v1/<no-existe>       → 404 { "error": { "code": "NOT_FOUND", "message": "...", "requestId": "..." } }
Cualquier ruta que no es /api → index.html (solo en producción; React Router decide la pantalla)
```
Cabecera `X-Request-Id` en todas las respuestas, generada siempre por el servidor.

Variables de entorno (ver `.env.example`): `NODE_ENV`, `PORT`, `LOG_LEVEL`, `CORS_ORIGINS`, `TRUST_PROXY`, `DATABASE_URL` (opcional hasta la spec 002).

### Criterios de aceptación
- [x] `npm ci` instala todo con versiones exactas.
- [x] `npm run lint`, `npm run typecheck`, `npm test` y `npm run build` terminan sin errores.
- [x] `/api/v1/health` responde `{ "status": "ok" }` y nada más (sin versiones ni uptime).
- [x] Las respuestas llevan cabeceras de helmet (CSP, `nosniff`, HSTS) y no llevan `X-Powered-By`.
- [x] Una ruta inexistente de la API devuelve 404 con el formato único de error.
- [x] JSON mal formado → 400 y cuerpo de más de 10 kB → 413, ambos sin stacktrace.
- [x] Un origen que no está en `CORS_ORIGINS` no recibe cabecera `Access-Control-Allow-Origin`.
- [x] Si una variable de entorno es inválida, la API no arranca y muestra el nombre de la variable, no su valor.
- [x] El frontend se ve bien en móvil (navegación inferior) y en escritorio (navegación lateral), y muestra "API conectada".
- [ ] Desplegado en Render y accesible por HTTPS.
- [ ] Rama `main` protegida con aprobación obligatoria de Ciberseguridad.

### Seguridad
| Fila de la checklist | Cómo se cumple |
|---|---|
| Secretos | `.env` ignorado, `.env.example` sin valores, gitleaks en pre-commit y CI |
| Datos | `/data/`, `*.csv` y modelos ignorados |
| Input de API | Límite de 10 kB en el cuerpo, `hpp`, manejador de JSON inválido. Zod en variables de entorno |
| Infraestructura | Render con BD sin acceso desde Internet (`ipAllowList: []`) |
| Dependencias | Versiones exactas, lockfile, `npm audit` en CI, tabla en `sdd/specs/proyecto/02-arquitectura-y-estructura.md` |
| Respuestas API | Manejador central, formato único, `/health` sin metadatos |
| XSS / Sesión | ESLint prohíbe `dangerouslySetInnerHTML`, `localStorage` y `sessionStorage` |

### Integración
Es la base de todas las demás specs. La 002 (login) añade `src/db/`, `src/modules/auth/` y aplica `authRateLimit` en `/auth/login`. La 003 (`ssrfGuard`) y la 004 (escaneo con API de Data falsa) cuelgan del router `/api/v1`.

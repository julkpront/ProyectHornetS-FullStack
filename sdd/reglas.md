# Reglas (se cumplen siempre)

## Stack
| Parte | Tecnología |
|---|---|
| Lenguaje | TypeScript en modo estricto |
| Backend | Node 24 + Express 5. Node ejecuta los `.ts` directamente (sin compilar) |
| Base de datos propia | PostgreSQL con `pg` y SQL escrito a mano (sin ORM) |
| Datos de Data Science | Su PostgreSQL (solo lectura) y su API del modelo (`POST /predict`) |
| Frontend | React 19 + Vite + React Router, mobile first |
| Mapa | Leaflet + react-leaflet con teselas de OpenStreetMap |
| Pruebas | `node:test` + `supertest`, Postman y Swagger (`/api/docs`) |
| Despliegue | Render: un único servicio (el backend entrega también el frontend) + PostgreSQL de Render |

Versiones **exactas** (`save-exact=true`) y `package-lock.json` en GitHub. Se instala con `npm ci`.
No se añaden librerías, herramientas ni capas nuevas sin acordarlo antes con el equipo y avisar a Ciberseguridad.

## Estructura
```
backend/
├── index.ts            Arranca el servidor
├── app.ts              Middlewares y rutas
├── sql/schema.sql      Tablas users y leads
├── test/               Tests
└── src/
    ├── config/         env.ts (variables) y database.ts (pool propio y pool de Data Science)
    ├── routes/         auth, users, scan, leads, map
    ├── validators/     Reglas de express-validator
    ├── middlewares/    verifyToken, requireAdmin, validateFields, loginLimiter, predictionLimiter, errorHandler
    ├── controllers/    Lógica de cada petición
    ├── models/         SQL y llamada a /predict (los únicos que salen del servidor)
    ├── utils/          leadScore, leadStatus, hexGrid, companyFilters, ssrfGuard, sessionCookie...
    ├── docs/           openapi.ts (Swagger)
    └── scripts/        createUser.ts (primer admin)
frontend/src/
├── components/         Navbar, SpainMap, FiltersPanel, ConfirmDialog, LeadUsage, Loader...
├── context/            AuthContext (sesión)
├── hooks/              useAuth, usePageTitle
├── pages/              Una pantalla por archivo
├── services/           apiClient + un archivo por tema (auth, users, scan, leads, map)
├── styles/             global, components, pages, scan, leads, map
└── utils/              filtros, estados, hexágonos, vistas del mapa
```
Recorrido de una petición: `routes → validators → middlewares → controllers → models`.

## Convenciones
- **Inglés** en lo técnico (archivos, funciones, variables, tablas, rutas, JSON). **Español** en comentarios, textos de la web, documentación y commits.
- Comentarios cortos en cada sección importante: qué hace y por qué.
- Toda función `async` lleva su `await` y su `try/catch`. En los modelos, el `catch` anota el error con `console.error` y lo relanza con `throw error`.
- Imports con extensión: `import app from "./app.ts"`.
- Errores de la API: `{ "message": "..." }` o, en validaciones, `{ "errors": [{ "field", "message" }] }`.
- Ramas `feature/...` y `fix/...` con Pull Request a `develop`. Nada directo a `main`.
- Commits en español (`feat: ...`, `fix: ...`, `docs: ...`), sin líneas de atribución.

## Seguridad (guía de Ciberseguridad)
| Regla | Cómo se cumple |
|---|---|
| Sin secretos en el repositorio | `.env` en `.gitignore`; solo se sube `.env.example` sin valores |
| Sin datasets en el repositorio | `*.csv`, `/data/` y modelos en `.gitignore` |
| El navegador no habla con Data Science | Solo nuestra API usa `DS_DATABASE_URL` y `DS_API_KEY` |
| Base de datos de Data Science solo para leer | Únicamente consultas `SELECT` |
| SQL con parámetros | `$1, $2...` en `models/`. Prohibido pegar textos en el SQL |
| Validar todo lo que llega | `express-validator` + `validateFields`. Los dominios pasan por `normalizeDomain` |
| Sesión obligatoria | `verifyToken` en todo salvo `/api/health`, `/api/docs` y `/api/auth/login`; `requireAdmin` en usuarios |
| Sesión solo en cookie | JWT de 2 horas en cookie `httpOnly` + `Secure` + `SameSite=Strict`. Prohibido `localStorage` |
| El usuario sale de la sesión | El `user_id` de un lead nunca viene del cuerpo de la petición |
| Puntuación calculada en el servidor | Se pide de nuevo a `/predict` al guardar o asignarse un lead |
| Contraseñas cifradas | `bcryptjs` con coste 12; mínimo 12 caracteres con letras y números |
| Límites | Login: 10 intentos / 15 min por IP. Análisis: 30 / min por vendedor |
| Cabeceras de seguridad | `helmet`; la CSP solo abre `tile.openstreetmap.org` |
| Errores sin detalles internos | `errorHandler`: nunca stacktraces ni mensajes de la base de datos |
| Sin HTML crudo en React | Prohibido `dangerouslySetInnerHTML` |
| Si se cuela una credencial | Se avisa a Ciberseguridad y se cambia |

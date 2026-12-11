# Arquitectura y estructura del proyecto

> **Especificación del proyecto.** Describe qué se construye y cómo. Si el código y esta spec se contradicen, se arregla uno de los dos en la misma PR.

```
Navegador (React SPA)
    │  HTTPS, cookie httpOnly
    ▼
API Express (hornet-app)  ──►  PostgreSQL
    │   ├─ módulo fingerprinting (peticiones salientes, guard anti-SSRF)
    │   └─ cliente API de Data (X-API-Key, timeout, validación Zod)
    ▼
API de Data (hornet-data, FastAPI)
```

**Despliegue `[DECIDIDO]`:** **Render**, con un único servicio web que sirve la API en `/api/v1/*` y el build estático de la SPA en el mismo dominio. Así `SameSite=Strict` funciona, no hace falta abrir CORS y se despliega una sola cosa. La configuración está en `render.yaml` (web + PostgreSQL gratuito en Frankfurt, sin acceso desde Internet). En desarrollo, Vite (puerto 5173) reenvía `/api` al backend (puerto 3000).

```
hornet-app/
├─ apps/
│  ├─ api/
│  │  ├─ src/
│  │  │  ├─ config/            # env.ts (validación de variables de entorno con Zod)
│  │  │  ├─ lib/               # logger.ts (pino), appError.ts
│  │  │  ├─ middleware/        # security.ts (helmet, cors, hpp, rate limit), errorHandler.ts,
│  │  │  │                     #   auth.ts (sesión), csrf.ts (cabecera anti-CSRF), validate.ts (Zod)
│  │  │  ├─ routes/            # health.ts
│  │  │  ├─ security/          # ssrfGuard.ts (spec 003), passwords.ts y cookies.ts (spec 002)
│  │  │  ├─ integrations/
│  │  │  │  ├─ dataApi/        # cliente + esquemas de respuesta (spec 004)
│  │  │  │  └─ fingerprint/    # dns.ts, http.ts, parsers/, index.ts
│  │  │  ├─ modules/           # auth (spec 002); después scans, companies, leads, campaigns, heatmap:
│  │  │  │                     #   cada uno con routes, controller, service, repository, schemas
│  │  │  ├─ db/                # pool.ts (pg) y migrations.ts (aplica/deshace migraciones)
│  │  │  ├─ scripts/           # migrate.ts y createUser.ts (se ejecutan desde la terminal)
│  │  │  ├─ types/             # tipos globales (res.locals.user)
│  │  │  ├─ app.ts             # construye la app Express (testeable con supertest)
│  │  │  └─ server.ts          # arranca el servidor
│  │  ├─ CLAUDE.md             # carga sdd/rules/backend/
│  │  ├─ migrations/           # NNN_nombre.up.sql / NNN_nombre.down.sql
│  │  └─ test/                 # tests con Vitest + Supertest (los de BD usan TEST_DATABASE_URL)
│  └─ web/
│     ├─ CLAUDE.md             # carga sdd/rules/frontend/
│     └─ src/
│        ├─ app/               # App.tsx (router), Layout.tsx, AuthContext.tsx, RequireAuth.tsx
│        ├─ pages/             # Login, Dashboard (mapa), Scan, Leads, Campaigns, NotFound
│        ├─ features/          # heatmap/ (mapa, spec 004); después scan, leads, campaigns
│        ├─ components/        # UI genérica (Loading, ApiStatus…)
│        └─ lib/               # apiClient.ts, formatters (es-ES, EUR)
├─ sdd/                       # Spec Driven Development: fuente de verdad del proyecto
│  ├─ README.md                # qué es, cómo se usa y flujo de trabajo
│  ├─ rules/                   # reglas obligatorias
│  │  ├─ comun/                # siempre se cargan
│  │  ├─ backend/              # se cargan al trabajar en apps/api
│  │  └─ frontend/             # se cargan al trabajar en apps/web
│  └─ specs/
│     ├─ proyecto/             # contexto, arquitectura, contratos de API, plan (compartido)
│     ├─ backend/              # modelo de datos, fingerprinting
│     ├─ frontend/             # estilos
│     ├─ features/             # una spec por funcionalidad, con apartados Backend y Frontend
│     └─ decisiones/           # ADR y decisiones abiertas
├─ docs/
│  ├─ security/                # notas para Ciberseguridad
│  └─ GUIA-DIA-1.md            # guía paso a paso para el equipo
├─ .github/
│  ├─ workflows/ci.yml         # formato, lint, tipos, tests, build, npm audit, gitleaks
│  ├─ workflows/codeql.yml     # análisis estático de seguridad
│  ├─ PULL_REQUEST_TEMPLATE.md
│  └─ CODEOWNERS               # Ciberseguridad aprueba todo
├─ .husky/                     # pre-commit (lint-staged + gitleaks) y commit-msg
├─ .env.example
├─ .gitignore  .npmrc  .nvmrc  .prettierrc.json
├─ eslint.config.js
├─ tsconfig.base.json
├─ render.yaml
├─ CLAUDE.md                  # punto de entrada para Claude Code (carga sdd/rules/comun)
└─ README.md
```

## Herramientas instaladas `[DECIDIDO]`
Versiones exactas a 10/12/2026. Toda dependencia nueva se añade a esta tabla y se menciona en la PR.

| Área | Herramienta y versión | Para qué |
|---|---|---|
| Lenguaje | `typescript` 6.0.3 | Tipos estáticos. No se usa la 7.x porque `typescript-eslint` todavía no la soporta |
| Backend | `express` 5.3.0 | Servidor HTTP |
| Base de datos | `pg` 8.23.1 (+ `@types/pg` 8.23.1) | Conexión a PostgreSQL 16 con consultas parametrizadas |
| Backend (dev) | `tsx` 4.23.15, `pino-pretty` 13.2.0 | Ejecutar TypeScript con recarga automática; logs legibles en local |
| Frontend | `react` / `react-dom` 19.3.1, `react-router` 8.5.4, `vite` 8.4.2, `@vitejs/plugin-react` 6.3.1 | SPA y empaquetado |
| Mapa | `leaflet` 1.9.4, `react-leaflet` 5.0.0 (+ `@types/leaflet` 1.9.23) | Mapa de España con teselas de OpenStreetMap (spec 004) |
| Frontend | `@fontsource/bai-jamjuree` 5.3.1 | Tipografía de Hornetsecurity servida desde nuestro dominio (sin Google Fonts). Ver `sdd/specs/frontend/01-estilos.md` |
| Validación | `zod` 4.6.7 | Validar variables de entorno, peticiones y respuestas de la API de Data |
| Logs | `pino` 10.4.0, `pino-http` 11.0.0 | Logs estructurados con `requestId` y campos sensibles ocultos (`redact`) |
| Tests | `vitest` 5.1.2, `supertest` 7.3.2 | Tests unitarios y de endpoints |
| Tests del frontend | `@testing-library/react` 16.3.3, `@testing-library/dom` 10.4.2, `jsdom` 31.2.0 | Probar componentes de React en un navegador simulado (spec 004) |
| Calidad | `eslint` 10.16.0, `typescript-eslint` 8.75.0, `eslint-plugin-react-hooks` 7.1.1, `prettier` 3.10.2 | Lint y formato |
| Git | `husky` 9.1.7, `lint-staged` 17.7.0 | Comprobaciones automáticas antes de cada commit |

## Herramientas de seguridad

| Herramienta | Dónde actúa | Qué hace, explicado fácil | Estado |
|---|---|---|---|
| `helmet` 9.0.0 | Backend | Añade cabeceras que le dicen al navegador cómo protegerse: solo cargar scripts de nuestro dominio (CSP), no adivinar tipos de archivo, forzar HTTPS (HSTS), no dejarse meter en un iframe. Quita `X-Powered-By` | Instalado |
| `cors` 2.8.6 | Backend | Decide qué **otras** webs pueden llamar a nuestra API desde un navegador. Como front y API están en el mismo dominio, la lista está vacía por defecto (`CORS_ORIGINS`) | Instalado |
| `express-rate-limit` 8.7.6 | Backend | Limita cuántas peticiones puede hacer una IP: 300 cada 15 min en general y 10 cada 15 min en el login (fuerza bruta) | Configurado |
| `hpp` 0.2.3 | Backend | Evita parámetros repetidos (`?page=1&page=2`) que pueden saltarse validaciones | Instalado |
| `express.json({ limit: '10kb' })` | Backend | Rechaza cuerpos enormes que podrían tumbar el servidor | Configurado |
| `cookie-parser` 1.4.7 | Backend | Lee la cookie de sesión | Configurado |
| Cabecera `X-Requested-With: hornet-app` | Backend | Defensa extra contra CSRF: sin esa cabecera, cualquier `POST`/`PUT`/`PATCH`/`DELETE` se rechaza con 403 | Configurado |
| `requireAuth` | Backend | Toda ruta de `/api/v1` exige sesión, salvo `/health` y `/auth/login` | Configurado |
| `zod` (variables de entorno) | Backend | Si falta una variable o es incorrecta, la app no arranca y solo muestra el **nombre** de la variable, nunca su valor | Configurado |
| Manejador central de errores | Backend | Todas las respuestas de error con el mismo formato y sin stacktraces | Configurado |
| `bcrypt` 6.0.0 (+ `@types/bcrypt` 6.0.0) | Backend | Guarda las contraseñas como hash lento (coste 12). Si el email no existe, se compara igualmente contra un hash de relleno para que no se pueda saber qué emails están registrados | Configurado |
| `jsonwebtoken` 9.0.3 (+ `@types/jsonwebtoken` 9.0.10) | Backend | Firma y verifica el JWT de sesión: HS256 fijado (rechaza `none`), `issuer`/`audience` y caducidad de 120 min. Solo viaja en la cookie | Configurado |
| `ssrfGuard` (código propio con `node:net` y `node:dns`) | Backend | Valida dominios y bloquea IPs privadas, loopback, link-local y reservadas (IPv4, IPv6 e IPv4 mapeada) antes de cualquier petición de red | Implementado y probado; se usará en el escaneo |
| `eslint-plugin-security` 4.2.1 | Lint | Avisa de código peligroso: `eval`, expresiones regulares que se pueden colgar, rutas de archivo dinámicas… | Instalado |
| Reglas propias de ESLint | Lint | Prohíben `any`, `@ts-ignore`, `console.log` en el backend, `dangerouslySetInnerHTML`, `localStorage` y `sessionStorage` | Configurado |
| gitleaks v8.24.0 | Pre-commit y CI | Busca contraseñas, claves y tokens en el código y en todo el historial de Git | CI configurado; en local hay que instalarlo |
| `npm audit` | CI | Falla si una dependencia tiene una vulnerabilidad conocida de severidad alta | Configurado |
| CodeQL | CI | Análisis estático de seguridad de GitHub (gratis en repos públicos) | Configurado; si el repo es privado, acordar alternativa con Ciber (p. ej. Semgrep) |
| CODEOWNERS + rama `main` protegida | GitHub | Nadie mezcla en `main` sin aprobación de Ciber y CI en verde | Hay que configurarlo en GitHub (ver guía) |

Pendientes, cuando llegue su spec: capa de calor del mapa (librería por decidir), TanStack Query (estado de servidor en el front), MSW (mock de la API de Data en tests), Playwright (un test e2e).

La lista para Ciberseguridad está en `docs/security/herramientas-y-versiones.md`. El inventario completo con las dependencias indirectas (SBOM) se genera con `npm sbom --sbom-format cyclonedx`.

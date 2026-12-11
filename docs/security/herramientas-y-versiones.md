# Herramientas y versiones de hornet-app (para Ciberseguridad)

**Fecha:** 11/12/2026 · Specs implementadas: 001 (esqueleto), 002 (login), 003 (guard anti-SSRF) y 004 (mapa base).
Todas las versiones son **exactas** (`save-exact=true`) y están fijadas en `package-lock.json`. Resultado de `npm audit` a esta fecha: **0 vulnerabilidades**.

## 1. Plataforma

| Componente | Versión | Notas |
|---|---|---|
| Node.js | 24 LTS (`.nvmrc`; mínimo 24.11.0) | El equipo usa 24.21.0. Render y el CI usan la última 24.x disponible |
| npm | 10.x | Probado con 10.9.9 |
| PostgreSQL | 16 | `postgresMajorVersion: '16'` en `render.yaml`; imagen `postgres:16` en CI |
| Hosting | Render (plan gratuito, región Frankfurt) | Servicio web + base de datos con `ipAllowList: []` (sin acceso desde Internet) |
| Lenguaje | TypeScript 6.0.3 en modo estricto | Se compila a JavaScript; en producción se ejecuta el código compilado |

## 2. Dependencias de producción (llegan al servidor y al navegador)

### Backend (`apps/api`)

| Paquete | Versión | Para qué |
|---|---|---|
| `express` | 5.3.0 | Servidor HTTP |
| `helmet` | 9.0.0 | Cabeceras de seguridad (CSP, HSTS, nosniff, frame-ancestors…) |
| `cors` | 2.8.6 | Lista de orígenes permitidos (vacía por defecto) |
| `express-rate-limit` | 8.7.6 | 300 peticiones / 15 min por IP en la API; 10 / 15 min en el login |
| `hpp` | 0.2.3 | Bloquea parámetros duplicados en la query |
| `cookie-parser` | 1.4.7 | Lectura de la cookie de sesión |
| `zod` | 4.6.7 | Validación de variables de entorno y de los cuerpos de las peticiones |
| `pino` | 10.4.0 | Logs estructurados con campos sensibles ocultos |
| `pino-http` | 11.0.0 | Log de cada petición con `requestId` |
| `pg` | 8.23.1 | Cliente de PostgreSQL (solo consultas parametrizadas) |
| `bcrypt` | 6.0.0 | Hash de contraseñas, coste 12 |
| `jsonwebtoken` | 9.0.3 | JWT de sesión, HS256 fijado |

### Frontend (`apps/web`)

| Paquete | Versión | Para qué |
|---|---|---|
| `react` | 19.3.1 | Interfaz |
| `react-dom` | 19.3.1 | Interfaz |
| `react-router` | 8.5.4 | Navegación SPA |
| `leaflet` | 1.9.4 | Mapa interactivo |
| `react-leaflet` | 5.0.0 | Leaflet como componentes de React |
| `@fontsource/bai-jamjuree` | 5.3.1 | Solo archivos de tipografía (CSS + `woff2`/`woff`, licencia OFL) servidos desde nuestro dominio; no ejecuta código |

## 3. Dependencias de desarrollo (no llegan a producción, pero se ejecutan en local y en CI)

| Paquete | Versión | Para qué |
|---|---|---|
| `typescript` | 6.0.3 | Compilador |
| `vite` | 8.4.2 | Empaquetado del frontend |
| `@vitejs/plugin-react` | 6.3.1 | React en Vite |
| `tsx` | 4.23.15 | Ejecutar TypeScript en desarrollo |
| `pino-pretty` | 13.2.0 | Logs legibles en local |
| `vitest` | 5.1.2 | Tests |
| `supertest` | 7.3.2 | Tests de endpoints |
| `@testing-library/react` | 16.3.3 | Tests de componentes de React |
| `@testing-library/dom` | 10.4.2 | Base de la anterior |
| `jsdom` | 31.2.0 | Navegador simulado para los tests del frontend |
| `eslint` | 10.16.0 | Lint |
| `@eslint/js` | 10.0.1 | Reglas base de ESLint |
| `typescript-eslint` | 8.75.0 | Lint de TypeScript (configuración `strict`) |
| `eslint-plugin-security` | 4.2.1 | Reglas de seguridad (configuración `recommended`) |
| `eslint-plugin-react-hooks` | 7.1.1 | Reglas de hooks de React |
| `globals` | 17.15.0 | Variables globales para ESLint |
| `prettier` | 3.10.2 | Formato |
| `husky` | 9.1.7 | Hooks de Git (pre-commit y commit-msg) |
| `lint-staged` | 17.7.0 | Lint y formato de los archivos del commit |
| Tipos | `@types/node` 24.19.5, `@types/express` 5.0.6, `@types/cors` 2.8.19, `@types/cookie-parser` 1.4.10, `@types/hpp` 0.2.7, `@types/pg` 8.23.1, `@types/bcrypt` 6.0.0, `@types/jsonwebtoken` 9.0.10, `@types/supertest` 7.2.1, `@types/leaflet` 1.9.23, `@types/react` 19.3.3, `@types/react-dom` 19.3.0 | Solo tipos de TypeScript |

## 4. Herramientas de seguridad en el flujo de trabajo

| Herramienta | Versión | Dónde |
|---|---|---|
| gitleaks | v8.24.0 (imagen `ghcr.io/gitleaks/gitleaks:v8.24.0`) | CI sobre todo el historial; en local, pre-commit si está instalado |
| `npm audit` | la de npm 10 | CI: falla con severidad alta o superior |
| CodeQL | `github/codeql-action` v3, consultas `security-extended` | CI (gratis solo en repos públicos) |
| GitHub Actions | `actions/checkout` v4, `actions/setup-node` v4 | CI |

## 5. Inventario completo (SBOM)

La lista completa, con **todas** las dependencias indirectas, está en formato CycloneDX:

```bash
npm sbom --sbom-format cyclonedx > sbom-completo.cdx.json             # todo
npm sbom --sbom-format cyclonedx --omit dev > sbom-produccion.cdx.json  # solo producción
```

Se puede analizar con herramientas como Trivy, Grype u OWASP Dependency-Track.

## 6. Superficie expuesta (qué se puede probar)

| Endpoint | Pública | Protecciones |
|---|---|---|
| `GET /api/v1/health` | Sí | Responde solo `{"status":"ok"}` |
| `POST /api/v1/auth/login` | Sí | Zod, rate limit 10 / 15 min, cabecera anti-CSRF, mismo error para email inexistente y contraseña incorrecta |
| `GET /api/v1/auth/me` | No | Cookie de sesión |
| `POST /api/v1/auth/logout` | No | Cookie de sesión + cabecera anti-CSRF |
| Cualquier otra ruta `/api/*` | No | 401 sin sesión; 404 con sesión |
| Resto de rutas | Sí | Sirven el frontend (`index.html` y estáticos) |

**Sesión:** cookie `hornet_session` con `HttpOnly`, `Secure`, `SameSite=Strict` y `Path=/`, que dura 120 minutos. El JWT nunca va en el cuerpo de la respuesta.
**CSRF:** `POST`/`PUT`/`PATCH`/`DELETE` sin `X-Requested-With: hornet-app` → 403.
**Servicio externo:** el navegador pide las imágenes del mapa a `https://tile.openstreetmap.org` (único host permitido en `img-src` de la CSP), con `Referrer-Policy: strict-origin-when-cross-origin` solo en esas imágenes. El resto de la app mantiene `no-referrer`.
**Errores:** siempre `{ "error": { "code", "message", "requestId" } }`, sin stacktraces.
**Límites:** cuerpo JSON de 10 kB como máximo.
**Guard anti-SSRF:** implementado en `apps/api/src/security/ssrfGuard.ts` con su tabla de tests (`apps/api/test/ssrfGuard.test.ts`). Todavía no lo usa ningún endpoint, porque el escaneo espera vuestra respuesta sobre el alcance del fingerprinting.

Para hacer pruebas con sesión, pedid un usuario de prueba al equipo Full Stack **por canal privado**.

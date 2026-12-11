# hornet-app

Aplicación web para el equipo de ventas de Hornetsecurity: escanea el dominio de una pyme, estima si usa Windows / Microsoft 365, recomienda productos y muestra un mapa de calor de España con los leads.

Proyecto del Desafío de Tripulaciones (The Bridge, diciembre 2026). Normas y especificaciones del proyecto en [`sdd/`](sdd/README.md).

## Arranque en local (menos de 10 minutos)

Requisitos: Node 24 LTS (ver `.nvmrc`), Git y PostgreSQL 16 con dos bases de datos (desarrollo y tests).

```bash
npm ci                      # instala dependencias (versiones exactas)
cp .env.example .env        # en Windows: copy .env.example .env
                            # rellena DATABASE_URL, TEST_DATABASE_URL y JWT_SECRET
npm run migrate -w apps/api                                  # crea las tablas
npm run user:create -w apps/api -- tu-email@dominio.test sales   # crea tu usuario
```

Abre **dos terminales**:

```bash
npm run dev:api             # backend en http://localhost:3000
npm run dev:web             # frontend en http://localhost:5173
```

Abre http://localhost:5173 en Chrome, Edge o Firefox, entra con tu usuario y verás **"API conectada"**.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run lint` | Revisa el código con ESLint (incluye reglas de seguridad) |
| `npm run typecheck` | Comprueba los tipos de TypeScript |
| `npm test` | Ejecuta los tests |
| `npm run build` | Genera el build de producción del front y del back |
| `npm start` | Aplica migraciones y arranca el build de producción |
| `npm run migrate -w apps/api` / `migrate:down` | Aplica las migraciones pendientes / deshace la última |
| `npm run user:create -w apps/api -- <email> <sales\|admin>` | Crea un usuario (no hay registro público) |
| `npm run format` | Formatea el código con Prettier |
| `npm run audit:high` | Busca vulnerabilidades altas en las dependencias |

## Estructura

```
apps/api   → backend (Node + Express 5 + TypeScript)
apps/web   → frontend (React + Vite + TypeScript)
sdd/       → reglas y especificaciones (SDD)
docs/      → guías y notas de seguridad
```

## Documentación

- [`sdd/`](sdd/README.md): reglas obligatorias (`sdd/rules/`) y especificaciones (`sdd/specs/`).
- [`CLAUDE.md`](CLAUDE.md): punto de entrada para Claude Code; carga las reglas comunes. `apps/api/CLAUDE.md` y `apps/web/CLAUDE.md` cargan las de backend y frontend.
- [`docs/GUIA-DIA-1.md`](docs/GUIA-DIA-1.md): guía paso a paso para montar el proyecto.
- [`docs/security/herramientas-y-versiones.md`](docs/security/herramientas-y-versiones.md): lista para Ciberseguridad.
- [`docs/security/`](docs/security/): notas para Ciberseguridad.

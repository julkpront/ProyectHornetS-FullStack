# Stack tecnológico

> **Regla obligatoria.** No se rompe para ganar velocidad. Si una tarea la contradice, se para y se pregunta.
> Estas decisiones están tomadas `[DECIDIDO]`; el motivo de cada una está en `sdd/specs/decisiones/0001-stack-full-stack.md`.

- **TypeScript en modo estricto** en todo el repo (`strict` + `noUncheckedIndexedAccess`; prohibido `any` y `@ts-ignore`, lo vigila ESLint). Configuración común en `tsconfig.base.json`.
- **Node 24 LTS** (`.nvmrc`; mínimo 24.11.0). Es la versión LTS actual y la que trae el equipo instalada. El backend usa módulos ES (`"type": "module"`): en los `import` relativos del backend se escribe la extensión `.js` aunque el archivo sea `.ts`.
- **Frontend:** React 19 + Vite + React Router, SPA, **mobile first**, sin recargas de página, pantallas con carga diferida (`lazy`).
- **Backend:** Node + **Express 5** (captura los errores de las funciones async y los manda al manejador central).
- **Base de datos de la app:** PostgreSQL con el driver **`pg`** y consultas parametrizadas (`$1, $2…`). Se descarta Prisma: el equipo ya domina `pg` y no hay tiempo para aprender un ORM. Migraciones con archivos SQL versionados (`apps/api/migrations/NNN_nombre.up.sql` y `.down.sql`) aplicadas por un script propio con `pg` (spec 002; pendiente de revisión del equipo). Quién es el dueño de la BD sigue `[POR CONFIRMAR con Data]` (`05-fronteras-entre-equipos.md`).
- **Monorepo con npm workspaces:** `apps/api` y `apps/web`. `packages/shared` (esquemas Zod comunes) se crea cuando haga falta el primer esquema compartido, no antes.
- Versiones **siempre exactas** (`save-exact=true` en `.npmrc`) y `package-lock.json` versionado. En CI y despliegue, `npm ci`.

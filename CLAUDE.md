# CLAUDE.md — hornet-app (equipo Full Stack)

> Punto de entrada para Claude Code. El contenido del proyecto vive en [`sdd/`](sdd/README.md), que es la fuente de verdad. Si el código y `sdd/` se contradicen, **se arregla uno de los dos en la misma PR**.
> Estado: **v0.4 (10/12/2026)**. Las reglas se separan en comunes, de backend y de frontend.

## Reglas comunes (se cargan siempre)

@sdd/rules/comun/00-trabajo-con-claude.md
@sdd/rules/comun/01-stack.md
@sdd/rules/comun/02-arquitectura.md
@sdd/rules/comun/03-convenciones.md
@sdd/rules/comun/04-definicion-de-hecho.md
@sdd/rules/comun/05-fronteras-entre-equipos.md
@sdd/rules/comun/06-seguridad-y-checklist-pr.md

## Reglas de cada lado (se cargan solas)

- Al trabajar en `apps/api/`, `apps/api/CLAUDE.md` carga las reglas de `sdd/rules/backend/`.
- Al trabajar en `apps/web/`, `apps/web/CLAUDE.md` carga las reglas de `sdd/rules/frontend/`.
- Si la tarea toca los dos lados (por ejemplo, una feature completa), se leen las dos carpetas.

## Especificaciones (léelas cuando la tarea las toque)

| Si la tarea trata de… | Lee |
|---|---|
| El cliente, el problema o el alcance | `sdd/specs/proyecto/01-contexto-y-alcance.md` |
| Carpetas, despliegue o dependencias | `sdd/specs/proyecto/02-arquitectura-y-estructura.md` |
| Endpoints o la API de Data (lo que une front y back) | `sdd/specs/proyecto/03-contratos-api.md` |
| Qué toca cada día | `sdd/specs/proyecto/04-plan-de-trabajo.md` |
| Tablas, migraciones, seed o forecast | `sdd/specs/backend/01-modelo-de-datos.md` |
| Escaneo de dominios o `ssrfGuard` | `sdd/specs/backend/02-fingerprinting.md` |
| Colores, tipografía o estilos | `sdd/specs/frontend/01-estilos.md` |
| Una funcionalidad concreta | `sdd/specs/features/NNN-*.md` (nueva: copiar `_plantilla.md`) |
| Algo marcado `[POR CONFIRMAR]` | `sdd/specs/decisiones/abiertas.md` y los ADR de esa carpeta |

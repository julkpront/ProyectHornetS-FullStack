# SDD (Spec Driven Development) de hornet-app

Esta carpeta es la **fuente de verdad** del proyecto para el equipo Full Stack y para Claude Code. Se versiona junto al código: si el código y una spec o regla se contradicen, **se arregla uno de los dos en la misma PR**.

Origen del contenido: el briefing oficial del Desafío de Tripulaciones (reto Hornetsecurity, septiembre 2026) y las decisiones tomadas por el equipo Full Stack. Lo que todavía no está acordado está marcado y no se da por hecho.

## Estructura

```
sdd/
├─ README.md                               ← este archivo
├─ rules/                                  ← REGLAS: se cumplen sí o sí
│  ├─ comun/                               se cargan SIEMPRE (CLAUDE.md de la raíz)
│  │  ├─ 00-trabajo-con-claude.md          cómo trabaja Claude con el equipo
│  │  ├─ 01-stack.md                       tecnologías obligatorias
│  │  ├─ 02-arquitectura.md                capas y quién habla con quién
│  │  ├─ 03-convenciones.md                Git, PR, código, tests y CI
│  │  ├─ 04-definicion-de-hecho.md         cuándo una tarea está terminada
│  │  ├─ 05-fronteras-entre-equipos.md     qué hace cada vertical y qué no
│  │  └─ 06-seguridad-y-checklist-pr.md    regla común y checklist de PR de Ciber
│  ├─ backend/                             se cargan al trabajar en apps/api
│  │  ├─ 01-validacion-y-errores.md        Zod en las fronteras y formato único de error
│  │  ├─ 02-base-de-datos.md               principios de diseño de la BD
│  │  └─ 03-seguridad-backend.md           SQL, SSRF, autenticación, BD, contraseñas y sesión
│  └─ frontend/                            se cargan al trabajar en apps/web
│     ├─ 01-requisitos-frontend.md         mobile first, pantallas, estados, es-ES
│     └─ 02-seguridad-frontend.md          nada de tokens en el navegador, sin HTML crudo
└─ specs/                                  ← ESPECIFICACIONES: qué se construye y cómo
   ├─ proyecto/                            compartido por backend y frontend
   │  ├─ 01-contexto-y-alcance.md          cliente, problema, objetivo, MoSCoW
   │  ├─ 02-arquitectura-y-estructura.md   despliegue, carpetas, herramientas
   │  ├─ 03-contratos-api.md               endpoints: lo que une el front con el back
   │  └─ 04-plan-de-trabajo.md             calendario del 10 al 18 de diciembre
   ├─ backend/
   │  ├─ 01-modelo-de-datos.md             tablas, forecast, contrato del seed
   │  └─ 02-fingerprinting.md              qué se escanea y requisitos del guard anti-SSRF
   ├─ frontend/
   │  └─ 01-estilos.md                     paleta, tipografía y componentes (estilo Hornetsecurity)
   ├─ features/                            una spec por funcionalidad, con apartados Backend y Frontend
   │  ├─ _plantilla.md                     plantilla para specs nuevas
   │  ├─ 001-esqueleto.md                  repo, esqueleto, seguridad base, despliegue
   │  ├─ 002-login.md                      login, sesión en cookie, rutas protegidas
   │  └─ 003-ssrf-guard.md                 guard anti-SSRF para el escaneo
   └─ decisiones/                          decisiones tomadas y pendientes
      ├─ 0001-stack-full-stack.md          ADR: por qué este stack
      └─ abiertas.md                       decisiones abiertas y preguntas a Data y Ciber
```

## Por qué tres niveles y no dos

- **`comun/`**: lo que vale para todo el equipo, toque lo que toque (stack, Git, checklist de PR…). Si se copiara en backend y en frontend, tarde o temprano una copia se actualizaría y la otra no.
- **`backend/` y `frontend/`**: lo que solo importa a un lado. Claude Code carga `apps/api/CLAUDE.md` o `apps/web/CLAUDE.md` solo cuando trabaja en esa carpeta, así que no lee reglas que no necesita.
- **El contrato de la API y las features no se parten**: son el acuerdo entre los dos lados y tiene que existir una sola versión.

## Diferencia entre una regla y una spec

| | `rules/` | `specs/` |
|---|---|---|
| Qué es | Lo que **nunca** se rompe | Lo que se va a construir y cómo |
| Cuándo cambia | Rara vez, y con acuerdo del equipo (y de Ciber si afecta a seguridad) | Cada vez que se aprende algo o se cierra una decisión |
| Si una tarea choca con ella | Se para y se pregunta | Se actualiza la spec en la misma PR |

## Etiquetas

| Etiqueta | Significado |
|---|---|
| `[DECIDIDO]` | Decisión interna de Full Stack ya tomada |
| `[POR CONFIRMAR]` | Propuesta pendiente de acordar con Data, Ciberseguridad, el mentor o el cliente. **No se implementa como si estuviera decidida**: se presentan opciones con pros y contras |
| `(propuesta)` | Borrador inicial; puede cambiar al recibir respuestas |

## Flujo de trabajo por feature

1. **Especificar:** copiar `specs/features/_plantilla.md` como `specs/features/NNN-nombre.md` (el siguiente número libre). Se revisa en equipo antes de implementar.
2. **Descomponer** en tareas de 1–2 horas como máximo.
3. **Plan de Claude:** archivos a tocar y enfoque. Se aprueba antes de escribir código.
4. **Generar** tarea por tarea, con tests.
5. **Revisión humana** contra la spec (no solo contra el código) y contra la checklist de `rules/comun/06-seguridad-y-checklist-pr.md`.
6. **Iterar:** lo aprendido vuelve a la spec o a las reglas.

Mantener las specs **cortas y revisables**: una spec que nadie lee no sirve.

## Cuando se cierra una decisión

1. Anotar la respuesta en `specs/decisiones/abiertas.md`.
2. Actualizar la spec o regla afectada y quitar su `[POR CONFIRMAR]`.
3. Si es una decisión de arquitectura, escribir un ADR nuevo en `specs/decisiones/` (`0002-…`, `0003-…`) con contexto, decisión y consecuencias.

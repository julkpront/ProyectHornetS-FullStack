# ADR 0001: Stack de Full Stack

- **Fecha:** 10/12/2026
- **Estado:** aceptada por Full Stack; comunicada a Ciberseguridad para su revisión (pregunta C2 de `abiertas.md`).

## Contexto
Tenemos 6 días de trabajo. El briefing obliga a usar React y Node + Express, mobile first y SPA, y a consensuar las tecnologías con Ciberseguridad. Ese mismo día nos recomendaron TypeScript en lugar de JavaScript. Elegir herramientas que el equipo no conoce es el mayor riesgo para el plazo.

## Decisión
| Tema | Elegido | Descartado | Motivo |
|---|---|---|---|
| Lenguaje | TypeScript estricto | JavaScript | Detecta errores antes de ejecutar; recomendado por el bootcamp |
| Base de datos | PostgreSQL | MongoDB | Los datos son relacionales (empresas, leads, campañas) y el equipo la domina |
| Acceso a BD | `pg` con parámetros | Prisma | El equipo ya lo usa; aprender un ORM no cabe en 6 días |
| Contraseñas | bcrypt (coste 12) | argon2 | Conocido por el equipo y aceptado como seguro |
| Sesión | JWT en cookie `httpOnly` | JWT en `localStorage` | Lo exige la guía de Ciber: JavaScript no puede leer la cookie (protege frente a XSS) |
| Despliegue | Render (un servicio + Postgres) | Vercel + Render por separado | Mismo dominio: sin CORS y con cookies `SameSite=Strict`. El equipo ya ha usado Render |
| Repositorio | Monorepo con npm workspaces | Dos repositorios | Un solo CI, una sola PR por feature |

## Consecuencias
- En el backend los imports relativos llevan extensión `.js` (módulos ES de Node).
- El plan gratuito de Render "duerme" el servicio tras 15 minutos sin uso y tarda en despertar: hay que abrir la app un par de minutos antes de la demo.
- La base de datos gratuita de Render caduca a los 30 días: suficiente para el reto.
- Si Ciberseguridad pide otra cosa, se cambia en una PR y se actualiza este ADR.

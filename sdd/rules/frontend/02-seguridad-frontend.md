# Seguridad del frontend

> **Regla obligatoria.** No se rompe para ganar velocidad. Si una tarea la contradice, se para y se pregunta.
> Forma parte de la guía de Ciberseguridad. La checklist completa de PR está en `sdd/rules/comun/06-seguridad-y-checklist-pr.md`.

- **Tokens de sesión solo en cookie `httpOnly`, `Secure`, `SameSite=Strict`.** Prohibido `localStorage`/`sessionStorage` para tokens.
- Prohibido `dangerouslySetInnerHTML` salvo aprobación explícita de Ciberseguridad.

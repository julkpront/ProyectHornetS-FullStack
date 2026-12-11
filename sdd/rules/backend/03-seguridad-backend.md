# Seguridad del backend

> **Regla obligatoria.** No se rompe para ganar velocidad. Si una tarea la contradice, se para y se pregunta.
> Forma parte de la guía de Ciberseguridad. La checklist completa de PR está en `sdd/rules/comun/06-seguridad-y-checklist-pr.md`.

- SQL siempre parametrizado (ORM o parámetros); prohibido concatenar o interpolar strings en queries.
- Todo dominio que llegue de un usuario pasa por el **guard anti-SSRF** antes de cualquier petición de red.
- Todo endpoint (salvo `/health` y `/auth/login`) exige autenticación.
- La base de datos nunca accesible desde Internet: en Render, `ipAllowList: []` (solo la alcanzan los servicios de Render). Si en algún momento se usa Docker: contenedores sin root y la BD sin `ports`.
- Contraseñas con **bcrypt (coste 12)**. Sesión con **JWT de vida corta dentro de una cookie** `httpOnly` + `Secure` + `SameSite=Strict`; el JWT nunca se devuelve en el cuerpo de la respuesta.

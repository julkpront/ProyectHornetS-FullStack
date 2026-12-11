# Validación y errores

> **Regla obligatoria.** No se rompe para ganar velocidad. Si una tarea la contradice, se para y se pregunta.

- **Zod en todas las fronteras**: cuerpo/query/params HTTP, respuesta de la API de Data y variables de entorno al arrancar. Los esquemas compartidos viven en `packages/shared`.
- Respuesta de error única: `{ "error": { "code": "...", "message": "...", "requestId": "..." } }`. **Nunca** stacktraces, rutas internas, versiones ni mensajes de la base de datos al cliente.

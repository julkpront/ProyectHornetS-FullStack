# Reglas de trabajo con Claude

> **Regla obligatoria.** No se rompe para ganar velocidad. Si una tarea la contradice, se para y se pregunta.

1. Antes de proponer o tocar código, lee las reglas de `sdd/rules/comun/` y, según lo que toques, las de `sdd/rules/backend/` o `sdd/rules/frontend/` (o las dos). Lee también las specs de `sdd/specs/` relacionadas con la tarea.
2. **Primero el enfoque, después el código.** Antes de crear o modificar un programa o script, expón el plan (qué archivos, qué cambia, por qué) y espera confirmación.
3. No inventes endpoints, tablas, columnas, librerías ni reglas de negocio que no estén en `sdd/`. Si falta información, **pregunta**.
4. No decidas lo marcado `[POR CONFIRMAR]`: presenta opciones con pros y contras.
5. Entrega **archivos completos listos para copiar**, y solo los que cambian de comportamiento. No reescribas el proyecto entero por sistema.
6. No instales dependencias sin avisar. Toda dependencia nueva se menciona en la PR (Ciberseguridad la revisa) y se instala con versión exacta.
7. Nunca leas, imprimas ni escribas secretos reales. Usa `.env.example` con claves sin valores.
8. Nunca hagas `git push --force`, ni commits directos a `main`, ni reescribas historial.
9. Trabaja por tareas pequeñas y verificables. Cada tarea termina con tests pasando y con la comprobación de la checklist de seguridad (`06-seguridad-y-checklist-pr.md`).
10. Idioma: **identificadores y código en inglés; textos de interfaz, documentación y mensajes de commit en español**.
11. **Convención del equipo:** toda función `async` lleva su `await` y su `try/catch`, aunque se repita código. En la capa de datos (repositorios) el `catch` registra el error con el logger y lo relanza con `throw`. Por eso la regla `no-useless-catch` de ESLint está desactivada.
12. En los mensajes de commit **no** se añaden líneas de atribución (`Co-Authored-By`, `Claude-Session` ni similares): solo el mensaje en formato Conventional Commits.
13. Explica las decisiones para un equipo de alumnos: si propones algo que el equipo no ha usado antes, dilo y ofrece la alternativa conocida.

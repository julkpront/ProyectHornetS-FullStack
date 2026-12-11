# Definición de hecho (DoD)

> **Regla obligatoria.** No se rompe para ganar velocidad. Si una tarea la contradice, se para y se pregunta.

Una tarea está hecha cuando:
- [ ] Cumple los criterios de aceptación de su spec.
- [ ] Tipos sin errores, lint limpio y tests nuevos pasando.
- [ ] Pasa la checklist de seguridad (`06-seguridad-y-checklist-pr.md`).
- [ ] No hay secretos, datasets ni artefactos generados en el diff.
- [ ] Estados de carga/vacío/error resueltos (si hay interfaz).
- [ ] Migración incluida y reversible si toca la BD.
- [ ] Documentación y specs de `sdd/` actualizadas si cambia un contrato.
- [ ] PR abierta con la plantilla completa.

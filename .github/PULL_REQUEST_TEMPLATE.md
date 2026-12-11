## Qué cambia

<!-- Una o dos frases. -->

**Spec:** sdd/specs/features/NNN-nombre.md

## Cómo probarlo

1.
2.

## Dependencias nuevas

<!-- Nombre, versión exacta y para qué sirve. "Ninguna" si no hay. -->

- Ninguna

## Checklist de seguridad (`sdd/rules/comun/06-seguridad-y-checklist-pr.md`)

- [ ] **Secretos:** no hay credenciales, tokens ni `.env` en el diff.
- [ ] **Datos:** no hay datos reales ni datasets versionados.
- [ ] **Input de API:** todo endpoint nuevo valida con Zod y exige autenticación (salvo `/health` y `/auth/login`).
- [ ] **SSRF:** todo dominio de usuario pasa por `ssrfGuard` (si aplica).
- [ ] **SQL:** consultas parametrizadas (`$1, $2`), sin concatenar strings.
- [ ] **XSS:** sin `dangerouslySetInnerHTML`.
- [ ] **Sesión:** ningún token en `localStorage`/`sessionStorage`.
- [ ] **Dependencias:** versiones exactas y mencionadas arriba.
- [ ] **Respuestas API:** errores con el formato único, sin stacktraces ni datos internos.

## Definición de hecho

- [ ] Lint, tipos y tests en verde.
- [ ] Estados de carga, vacío y error (si hay interfaz).
- [ ] Documentación y specs de `sdd/` actualizadas si cambia un contrato.

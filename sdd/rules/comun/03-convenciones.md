# Convenciones de trabajo (Git, PR, código, tests, CI)

> **Regla obligatoria.** No se rompe para ganar velocidad. Si una tarea la contradice, se para y se pregunta.

- **Ramas:** `main` protegida (solo PR, revisión de Ciber obligatoria, CI en verde). Ramas `feat/…`, `fix/…`, `chore/…`, `docs/…`.
- **Commits:** Conventional Commits, en español, pequeños y con propósito.
- **PR:** pequeña (una spec o tarea), con enlace a su spec, checklist de seguridad completada y mención de dependencias nuevas. Plantilla en `.github/PULL_REQUEST_TEMPLATE.md` con la checklist de `06-seguridad-y-checklist-pr.md`. `CODEOWNERS` apunta al equipo de Ciberseguridad.
- **Una PR rechazada** se responde con el cambio exacto pedido y se vuelve a solicitar revisión.
- **Código:** funciones pequeñas, nombres descriptivos, sin código muerto, sin `console.log` (usar `pino`), sin secretos en logs (campos redactados). Toda función `async` con `await` y `try/catch` (`00-trabajo-con-claude.md`, regla 11).
- **Pre-commit (husky):** `lint-staged` (ESLint + Prettier sobre lo modificado) y gitleaks si está instalado. **commit-msg:** comprueba el formato Conventional Commits.
- **Tests:** unitarios para servicios, parsers de fingerprint (con fixtures) y guard anti-SSRF (cobertura completa de casos); integración con Supertest sobre BD de pruebas; contrato de la API de Data con MSW; un smoke e2e del flujo login → escanear → ver en mapa.
- **CI** (en cada PR, `.github/workflows/ci.yml`): `npm ci`, formato, lint, tipos, tests, build, `npm audit --audit-level=high` y gitleaks sobre todo el historial. Además, CodeQL (`codeql.yml`).
- **Documentación:** `README` (arranque en menos de 10 minutos), esquema de BD, diagrama de arquitectura, decisiones en `sdd/specs/decisiones/`. Es parte de la documentación técnica del entregable.

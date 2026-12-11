# Seguridad común y checklist de PR

> **Regla obligatoria.** No se rompe para ganar velocidad. Si una tarea la contradice, se para y se pregunta.
> Derivada de la guía de Ciberseguridad. Ciberseguridad aprueba o rechaza **todas** las PR.
> Las reglas de seguridad propias de cada lado están en `sdd/rules/backend/03-seguridad-backend.md` y `sdd/rules/frontend/02-seguridad-frontend.md`.

## Regla común

- Sin secretos en el repo ni en el historial.

## Checklist de PR (guía de Ciberseguridad aplicada a este stack)

Ciberseguridad rechaza una PR con motivo exacto. Nuestra PR debe pasar esta lista **antes** de pedir revisión:

| Revisan | Rechazan si… | Cómo lo cumplimos |
|---|---|---|
| Secretos | Hay credenciales, tokens o `.env` en el diff o el historial | `.env` ignorado, `.env.example` sin valores, gitleaks en pre-commit y CI; secretos por canal privado |
| Datos | Datos reales o derivados de reales; datasets versionados | Seed leído desde `SEED_DATA_PATH`; `/data/` ignorado |
| Input de API | Falta validación o autenticación en un endpoint nuevo | Zod + middleware de auth por defecto en el router |
| SSRF | Un dominio de usuario llega a una petición sin validar esquema + IP | Todo pasa por `ssrfGuard` (`sdd/specs/backend/02-fingerprinting.md`) |
| SQL | Queries con f-strings o concatenación | `pg` con parámetros `$1, $2…`; prohibido construir SQL con template strings o `+` |
| XSS | HTML crudo renderizado sin escapar | Interpolación de React; sin `dangerouslySetInnerHTML` |
| Sesión | Tokens en `localStorage`/`sessionStorage` | Cookie `httpOnly` + `Secure` + `SameSite=Strict`; cabecera propia en mutaciones como defensa adicional |
| Infraestructura | BD accesible desde Internet; contenedor como root (si se usa Docker) | Render con `ipAllowList: []` en la BD; si hay Docker, `USER` no root y `db` sin `ports` |
| Dependencias | Versiones sin pinar o librería desconocida sin avisar | `save-exact`, lockfile, mención en la PR y en la tabla de herramientas de `sdd/specs/proyecto/02-arquitectura-y-estructura.md`; `npm audit` en CI |
| Respuestas API | Metadatos internos, rutas o stacktraces | Manejador de errores central con formato único |

**Higiene de Git:**
- Si se cuela una credencial: **avisar a Ciber en ese momento**; se considera comprometida y se rota. Borrar el commit no basta; reescribir historial lo decide Ciber.
- Los secretos se comparten solo por canal privado: no en README, issues ni comentarios de PR.

**`.gitignore` del repo** (la guía de Ciber usa `.env.*`, que también ignoraría `.env.example`; por eso se excluye con `!`):

```gitignore
# Secretos
.env
.env.*
!.env.example
*.pem
*.key
credentials.json

# Node
node_modules/
dist/
build/
coverage/
*.log
*.tsbuildinfo

# Datos y modelos (nunca versionar)
/data/
/models/
*.pkl
*.joblib
*.csv

# IDE / sistema operativo
.DS_Store
Thumbs.db
.idea/
.vscode/
```

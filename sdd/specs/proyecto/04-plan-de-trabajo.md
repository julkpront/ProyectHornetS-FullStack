# Plan de trabajo (10–17 de diciembre)

> **Especificación del proyecto.** Describe qué se construye y cómo. Si el código y esta spec se contradicen, se arregla uno de los dos en la misma PR.

| Día | Objetivo | Depende de otros equipos |
|---|---|---|
| Jue 10 | Spec 001: repo, esqueleto API + web en TypeScript, herramientas de seguridad, CI, **primer despliegue en Render**. Hacer las preguntas de `sdd/specs/decisiones/abiertas.md` | No |
| Jue 10 (adelantado) | Spec 002 (login) y spec 003 (`ssrfGuard`) implementadas y probadas | No |
| Vie 11 | Proyecto probado en local (Node 24, PostgreSQL 18). Spec 004: mapa base. Subir a GitHub, abrir la PR y desplegar en Render. Pendiente sin dependencias: tabla `provinces` y formulario de escaneo | No |
| Lun 14 | Spec 004: escaneo con la API de Data **falsa** (mismo contrato que la real). Lista de leads y mapa de calor con datos de prueba | Contrato de Data (pregunta D2) |
| Mar 15 | Importar el seed de Data, conectar la API real, productos recomendados, estados de lead. **Gestión de usuarios por un `admin` desde la app** (alcance "Could"; antes, escribir su spec en `sdd/specs/features/`) | Seed y API de Data (la gestión de usuarios no depende de nadie) |
| Mié 16 | Forecast y campañas si hay tiempo, correcciones de PR, pruebas, documentación, endurecimiento | Revisiones de Ciber |
| Jue 17 | Congelar versión, entregable por email, ensayo | — |
| Vie 18 | Exposición y graduación | — |

**Reuniones con el cliente:** máximo dos por **equipo completo** (las tres verticales juntas), por email y coordinadas por el mentor. Reservarlas para (1) aclarar qué significa "Windows" y "proteger sus bases de datos" y (2) validar catálogo de productos y competidores.

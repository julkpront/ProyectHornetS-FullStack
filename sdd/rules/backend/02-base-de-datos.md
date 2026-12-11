# Base de datos: principios de diseño

> **Regla obligatoria.** No se rompe para ganar velocidad. Si una tarea la contradice, se para y se pregunta.

- Tercera forma normal. Catálogos en tablas de referencia (`provinces`, `sectors`, `products`, `competitors`). Enumeraciones cerradas (estado del lead, rol) como enum de Postgres.
- Tablas en `snake_case` plural; PK `uuid` (`gen_random_uuid()`); `created_at`/`updated_at` `timestamptz`.
- Claves foráneas con `ON DELETE` decidido explícitamente; `UNIQUE` y `CHECK` en la base de datos, no solo en la aplicación (p. ej. probabilidades entre 0 y 1).
- `jsonb` solo para señales de fingerprinting (`signals`), con claves documentadas y tamaño limitado. Nunca para datos relacionales.
- Índices para los filtros reales: provincia, empleados, estado del lead, probabilidad.
- Dinero con `numeric`, nunca `float`. El forecast **se calcula, no se almacena**.
- Cualquier cambio de esquema es una migración en una PR revisada por otro miembro de Full Stack y por Ciberseguridad.

# Responsabilidades y fronteras entre equipos

> **Regla obligatoria.** No se rompe para ganar velocidad. Si una tarea la contradice, se para y se pregunta.
> Las filas marcadas `[POR CONFIRMAR]` todavía no son reglas: están pendientes de acordar.

## Full Stack (nosotros) — hasta dónde llegamos
- Arquitectura de la aplicación y decisiones tecnológicas, consensuadas con Ciberseguridad.
- Frontend: SPA, mapa de calor, filtros, fichas, campañas, estados vacíos/carga/error.
- Backend: API REST, autenticación, **módulo de fingerprinting**, cliente de la API de Data, lógica de forecast y de enfoque comercial.
- **Base de datos de la aplicación**: diseño, normalización, migraciones, índices, seed y consultas. Dentro del equipo Full Stack nos revisamos mutuamente el esquema antes de migrar.
- Pruebas, CI, documentación técnica, despliegue en la nube, backup de código.
- Contribuir a la presentación (parte técnica de Full Stack).

## Data Science (`hornet-data`)
- Generar datos **sintéticos desde distribuciones** (no derivados de empresas reales; no usar dominios, nombres ni IPs reales como semilla).
- EDA, modelo de predicción (probabilidad calibrada u ordenable) y **API del modelo** con autenticación y validación Pydantic.
- Entregar el generador/CSV de empresas sintéticas **por canal privado**, no versionado.
- No escribe directamente en la base de datos de `hornet-app`.

## Ciberseguridad
- Entender el negocio, segmentar productos y clientes, definir qué exploración es autorizada y segura.
- Revisar y aprobar o rechazar **toda** PR (los rechazos van con motivo exacto y línea).
- Análisis de código estático, hardening, estrategia de backup y pentesting básico.

## Zonas compartidas (hay que acordarlas, no asumirlas)

| Tema | Propuesta | Estado |
|---|---|---|
| Base de datos | La BD de la app es de Full Stack. Data entrega datos y contrato; no accede a nuestra BD. Si Data necesita su propia BD para EDA, es independiente. **Ojo:** los requisitos oficiales de Data también incluyen "diseñar, ingestar y desplegar la base de datos", así que hay que acordarlo explícitamente. | `[POR CONFIRMAR con Data y mentor]` |
| Seed de empresas | Data entrega un generador o CSV con el contrato de `sdd/specs/backend/01-modelo-de-datos.md`; nosotros lo importamos con un script que lee `SEED_DATA_PATH`. **El dataset no se commitea** (guía de Ciber). | `[POR CONFIRMAR]` |
| Contrato de la API de Data | `sdd/specs/proyecto/03-contratos-api.md`. | `[POR CONFIRMAR]` |
| Qué escanea el fingerprinting | `sdd/specs/backend/02-fingerprinting.md`. | `[POR CONFIRMAR con Ciber]` |

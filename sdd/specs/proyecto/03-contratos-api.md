# Contratos de API

> **Especificación del proyecto.** Describe qué se construye y cómo. Si el código y esta spec se contradicen, se arregla uno de los dos en la misma PR.

## API de `hornet-app` (prefijo `/api/v1`)

```
POST   /auth/login               { email, password }  → 200, set-cookie
POST   /auth/logout
GET    /auth/me

POST   /scans                    { domain }           → 201 { scan }
GET    /companies                ?q&province&employeesMin&employeesMax&windows
                                  &product&competitor&minProbability&page&pageSize&sort
GET    /companies/:id

POST   /leads                    { companyId }
PATCH  /leads/:id                { stage }
POST   /leads/:id/activities     { type, note }

GET    /heatmap                  (mismos filtros) &groupBy=province|grid   → puntos con peso
GET    /campaigns        POST /campaigns        GET /campaigns/:id        POST /campaigns/:id/leads

GET    /products   /competitors   /provinces     # referencias
GET    /health                                   # sin datos sensibles
```

Respuesta de `POST /scans` (forma orientativa):

```json
{
  "scanId": "uuid",
  "domain": "ejemplo.test",
  "windows": { "signal": "yes", "probability": 0.82 },
  "m365Detected": true,
  "competitor": null,
  "products": [{ "code": "...", "name": "...", "probability": 0.74, "rank": 1 }],
  "salesApproach": { "type": "product", "headline": "...", "talkingPoints": ["..."] },
  "forecast": { "annualEUR": 0, "assumptions": "texto con los supuestos" },
  "scannedAt": "ISO-8601"
}
```

Todas las peticiones `POST`, `PUT`, `PATCH` y `DELETE` llevan la cabecera `X-Requested-With: hornet-app` (si no, 403). El detalle de `/auth/*` está en `sdd/specs/features/002-login.md`.

Reglas: paginación `page/pageSize` con máximo; ordenación solo por campos permitidos (lista blanca); `heatmap` agrega en SQL y limita el número de puntos; toda entrada validada con Zod; errores con el formato de `sdd/rules/backend/01-validacion-y-errores.md`.

**Enfoque de venta ("cómo vender").** Reglas deterministas en el backend, versionadas en código `[POR CONFIRMAR con Data y Ciber]`. Ejemplo ilustrativo: competidor detectado → enfoque "campaña contra competidor"; Microsoft 365 sin competidor → enfoque por producto de mayor probabilidad; Windows desconocido → "cualificar primero".

## API de Data (propuesta de contrato, por negociar)

```
POST {DATA_API_URL}/score          header: X-API-Key
req : { domain, signals: { windowsSignal, m365Detected, competitorCode|null },
        employeeCount?, provinceCode?, sectorCode? }
res : { windowsProbability, products: [{ code, probability }] }
```

- Autenticación obligatoria; la guía de Ciber exige respuestas mínimas (sin versión del modelo, rutas ni stacktraces). Los campos de negocio de arriba **sí** son necesarios. Si hace falta explicar la puntuación, pedir `factors` como lista de motivos de negocio `[POR CONFIRMAR]`.
- El backend valida la respuesta con Zod, aplica timeout (configurable) y como mucho un reintento.
- Si Data falla: se guarda el fingerprint, `score = null`, el endpoint responde con estado parcial y la interfaz muestra "sin puntuación". Hasta que Data publique la API se usa un **mock con el mismo contrato** (MSW en tests, servidor mock en desarrollo).

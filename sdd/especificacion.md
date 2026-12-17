# Especificación

## Qué es
Reto "Desafío de Tripulaciones" (The Bridge, diciembre 2026). El cliente vende seguridad para Microsoft 365 y su equipo de ventas quiere encontrar **pymes españolas** a las que ofrecerla.

Spearhead permite al vendedor:
1. Escribir el **dominio** de una empresa y ver sus datos y señales de correo (DNS).
2. Obtener una **puntuación de 0 a 100** (cuanto más alta, antes conviene llamar) y los **productos** que mejor encajan.
3. **Guardarla como lead**, seguir su estado y ver los leads de todo el equipo.
4. Ver en un **mapa de calor** de España dónde están las empresas.

Tres equipos: **Full Stack** (esta app), **Data Science** (datos sintéticos de 5000 empresas y modelo predictivo con su propia API) y **Ciberseguridad** (revisión). No hay datos reales.

## Arquitectura
```
Navegador (React) ── /api/… + cookie ──► API Full Stack (Express)
                                            ├── BBDD Full Stack ........ users, leads (lee y escribe)
                                            ├── BBDD Data Science ...... empresas (solo SELECT)
                                            └── API del modelo ......... POST /predict + X-API-Key
```

## Pantallas
| Ruta | Pantalla | Qué hace |
|---|---|---|
| `/login` | Login | Email y contraseña. Sin registro público |
| `/` | Mapa | Hexágonos coloreados por número de empresas, leyenda, filtros (correo, protección, sector), leads como puntos (los tuyos en verde), resumen al pulsar una zona y botón "Ver Canarias" |
| `/scan` | 3a · Escanear | El vendedor escribe el dominio |
| `/review/:dominio` | 3b · Revisión | Datos de la empresa y señales de correo/DNS |
| `/result/:dominio` | 3c · Resultado | Puntuación, productos con su motivo, responsable actual y botones "Guardar en Leads" o "Asignármelo" |
| `/leads` | 4 · Leads | Tabla (escritorio) o tarjetas (móvil); Todos / Mis leads, búsqueda, filtros, paginación de 20, contador "X / 20" |
| `/leads` | 4b · Estado | El responsable (o un admin) cambia el estado desde la lista; vendido o descartado piden confirmación |
| `/help` | Ayuda | Cómo funciona en 4 pasos y preguntas frecuentes |
| `/users` | Usuarios | Solo admin: crear, activar/desactivar y ver "Leads activos X / 20" de cada vendedor |

Diseño mobile first: menú inferior en móvil y lateral en escritorio (corte en 768 px).

## Endpoints
```
GET    /api/health                    Servidor y base de datos responden                    (pública)
GET    /api/docs                      Swagger                                               (pública)
POST   /api/auth/login                { email, password } -> { user } + cookie              (pública, 10 / 15 min)
POST   /api/auth/logout               Borra la cookie
GET    /api/auth/me                   -> { user }

GET    /api/users                     -> { users (con activeLeads), maxActiveLeads }         (admin)
POST   /api/users                     { email, password, role } -> { user }                 (admin)
PATCH  /api/users/:id                 { isActive } -> { user }                              (admin)

GET    /api/scan/:domain              -> { company }                                        BBDD DS
GET    /api/scan/:domain/prediction   -> { score, compatibleM365, products, lead,           BBDD DS + /predict + BBDD FS
                                           activeLeads, maxActiveLeads }                     (30 / min)

GET    /api/leads                     ?q, mine, ccaa, sector, mail, protection, nis2, page
                                      -> { leads, page, totalPages, total, activeLeads, maxActiveLeads }
POST   /api/leads                     { domain } -> { lead }                                (30 / min)
PATCH  /api/leads/:id/status          { status } -> { lead }                                (responsable o admin)
POST   /api/leads/:id/claim           -> { lead, previousScore }                            (30 / min)

GET    /api/map/heat                  ?sector, ccaa, mail, protection, nis2
                                      -> { zones: [{ key, lat, lon, total }], hex: { size, lonScale } }
GET    /api/map/leads                 -> { leads: [{ domain, lat, lon, mine, status, zone }] }
```
Todas salvo las públicas exigen sesión. El detalle de cada una está en Swagger.

## Base de datos propia (`backend/sql/schema.sql`)
```
users  id, email (único, minúsculas), password_hash, role [sales | admin], is_active, created_at
leads  id, domain (único, minúsculas), user_id -> users, score (0–100 o null),
       status [pendiente | contactado | vendido | descartado]
```
Los datos de la empresa (nombre, sector, comunidad, empleados, coordenadas) no se copian: se leen de la base de datos de Data Science por el dominio.

## Reglas de negocio
| Regla | Detalle |
|---|---|
| Un responsable por empresa | `domain` es único. Si otro vendedor la tiene, se ve quién es pero no se puede guardar |
| Todos ven todos los leads | La columna "Responsable" muestra "Tú" o el email del compañero |
| Estados | pendiente → contactado → vendido o descartado |
| Límite | Máximo 20 leads **activos** (pendiente o contactado) por vendedor (`MAX_ACTIVE_LEADS`) |
| Cerrar un lead | Vendido y descartado liberan el hueco. Reabrirlo vuelve a contar para el límite |
| Asignármelo | Solo un lead vendido o descartado puede pasar a otro vendedor; vuelve a pendiente y se recalcula la puntuación |
| Puntuación | Siempre de `/predict`, redondeada y limitada a 0–100 |
| DNS desconocido | No se llama al modelo: "Sin puntuación" |
| Puntuación 0 | Se muestra "Posiblemente su correo no es Microsoft 365" |

## Integración con Data Science
- **Base de datos:** tabla `empresas` (5000 filas). Se leen los datos de la ficha, las señales DNS, las coordenadas y las columnas `y_*` (afinidad con cada producto).
- **Modelo:** `POST /predict` con cabecera `X-API-Key` y exactamente **26 campos** de la empresa (sí/no como texto `"True"`/`"False"`, faltantes como 0/1). Devuelve `lead_score`.
- **Productos (3c):** Email Security, DMARC Manager, Security Awareness y 365 Total Backup, ordenados por su `y_*`. El motivo se escribe como posibilidad, no como afirmación (p. ej. "Es posible que no haga copias de seguridad"). Los que dependen de datos estimados llevan "(estimación)".
- Si la API del modelo no responde: 503 "El análisis no está disponible ahora mismo. Inténtalo en unos minutos."

## Mapa de calor
- El backend agrupa las empresas en **hexágonos** de unos 33 km (`utils/hexGrid.ts`) y devuelve el centro y el total de cada uno.
- El frontend dibuja cada hexágono con `Polygon` de Leaflet, con el tamaño que envía la API, y lo colorea por tramos: 1–5, 6–15, 16–30, 31–60, más de 60.
- Si no carga el fondo de OpenStreetMap, los datos se siguen mostrando.

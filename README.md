# Spearhead

Aplicación web para un equipo de ventas que busca **pymes españolas** a las que ofrecer seguridad para Microsoft 365.
El vendedor escribe el dominio de una empresa y la app le dice si su correo es Microsoft 365, qué puntuación tiene como lead (0–100) y qué productos encajan.
Después puede guardarla en sus leads, seguir su estado y ver en un mapa de calor de España dónde están las empresas.

Proyecto del Desafío de Tripulaciones (The Bridge, diciembre 2026) entre tres equipos:
**Full Stack** (esta app), **Data Science** (datos sintéticos y modelo predictivo) y **Ciberseguridad** (revisión).
Todos los datos son sintéticos. Reglas y especificaciones en [`sdd/`](sdd/README.md).

## Qué hace
| Pantalla | Ruta | Para qué sirve |
|---|---|---|
| Login | `/login` | Acceso solo para el equipo (no hay registro público) |
| Mapa | `/` | Mapa de calor con hexágonos, filtros y los leads como puntos |
| Escanear | `/scan` → `/review/:dominio` → `/result/:dominio` | 3 pasos: dominio, revisión de datos y resultado con puntuación y productos |
| Leads | `/leads` | Lista de todos los leads con filtros, búsqueda y cambio de estado |
| Ayuda | `/help` | Cómo funciona la app y preguntas frecuentes |
| Usuarios | `/users` | Solo admin: crear, activar y desactivar usuarios |

Funciona en escritorio y en móvil (mobile first).

## Cómo se conecta todo
```
                    BBDD Data Science            BBDD Full Stack
                    (empresas, solo lectura)     (users, leads)
                              ▲                        ▲
                              │ SELECT                 │ SQL
                              │                        │
   Navegador  ──── /api/… ──► API Full Stack ──────────┘
   (React)    ◄─── JSON ────  (Express)
                                    │
                                    │ POST /predict + X-API-Key
                                    ▼
                              API del modelo (Data Science)
                              devuelve la puntuación 0–100
```
El navegador **solo** habla con nuestra API. Las claves de Data Science viven en el `.env` del servidor y nunca llegan al navegador.

## Reglas de los leads
- Cada empresa tiene **un único responsable**. Todos ven todos los leads, pero solo el responsable (o un admin) cambia su estado.
- Estados: **pendiente → contactado → vendido o descartado**.
- Cada vendedor puede tener como máximo **20 leads activos** (pendientes o contactados). Vendido y descartado liberan el hueco.
- Un lead vendido o descartado puede pasar a otro vendedor con **«Asignármelo»** (por ejemplo, para ofrecer otro producto).
- La puntuación la calcula siempre el servidor llamando al modelo; nunca se acepta la que envíe el navegador.
- Máximo **30 análisis por minuto** por vendedor.

## Estructura
```
backend/     API con Node + Express + TypeScript (PostgreSQL)
frontend/    Web con React + Vite + TypeScript
sdd/         Reglas y especificaciones del proyecto
docs/        Notas para Ciberseguridad
```

## Arrancar en local

**Necesitas:** Node 24 (`node -v`), PostgreSQL y pgAdmin 4.
Usa Chrome, Edge o Firefox: Safari no guarda la cookie de sesión en `localhost`.
Pide a Data Science la dirección de su base de datos y la clave de su API.

### 1. Base de datos (pgAdmin)
1. En la base de datos `postgres` abre el **Query Tool** y ejecuta, **una a una**:
   ```sql
   CREATE USER spearhead WITH PASSWORD 'elige-una-contrasena';
   CREATE DATABASE spearhead_app OWNER spearhead;
   ```
2. Abre el Query Tool sobre **`spearhead_app`**, carga `backend/sql/schema.sql` (icono de carpeta) y ejecútalo con F5. Crea las tablas `users` y `leads`.

### 2. Backend
```bash
cd backend
npm ci                     # instala las versiones exactas del package-lock.json
cp .env.example .env       # y rellena los valores (ver tabla de abajo)
npm run create-user -- tu-email@dominio.test admin   # crea el primer administrador
npm run dev                # API en http://localhost:3000
```

| Variable | Qué es |
|---|---|
| `DATABASE_URL` | Nuestra base de datos |
| `DATABASE_SSL` | `true` solo si te conectas desde tu ordenador a una base de datos de Render |
| `JWT_SECRET` | Clave para firmar la sesión (mínimo 32 caracteres aleatorios) |
| `TRUST_PROXY` | `0` en local, `1` en Render |
| `DS_DATABASE_URL` | Base de datos de Data Science (solo lectura) |
| `DS_API_URL` | Dirección de la API del modelo, sin `/` al final |
| `DS_API_KEY` | Clave de la API del modelo |
| `MAX_ACTIVE_LEADS` | Máximo de leads activos por vendedor (20) |

El `.env` **nunca** se sube a GitHub.

### 3. Frontend (otra terminal)
```bash
cd frontend
npm ci
npm run dev                # web en http://localhost:5173
```
Abre http://localhost:5173 y entra con el usuario del paso 2. Desde la pantalla **Usuarios** puedes crear vendedores.

## Documentación de la API (Swagger)
Con el backend arrancado, abre http://localhost:3000/api/docs (en Render: `https://<tu-servicio>.onrender.com/api/docs`).
Para probar las rutas protegidas, ejecuta primero `POST /api/auth/login` desde la propia página: la sesión se guarda en la cookie.
Si añades o cambias un endpoint, actualiza también `backend/src/docs/openapi.ts`.

Las peticiones también están en la colección de Postman del equipo. Las credenciales van en un *Environment* como variables secretas, nunca en la colección.

## Comprobar que todo está bien
```bash
cd backend
npm run typecheck   # tipos del backend
npm test            # 25 tests (ver sdd/tests.md)
cd ../frontend
npm run typecheck   # tipos del frontend
npm run build       # genera frontend/dist
```

## Trabajar en equipo
1. `git switch develop` y `git pull`.
2. Rama nueva: `git switch -c feature/lo-que-hagas`.
3. Commit en español (`feat: ...`, `fix: ...`) y `git push -u origin feature/lo-que-hagas`.
4. Pull Request hacia `develop`. Nada directo a `main`.

## Desplegar en Render
1. **Base de datos:** New → PostgreSQL. Para ejecutar `schema.sql` y crear el primer admin desde tu ordenador, añade un momento tu IP en *Access Control*, usa la *External Database URL* (con `DATABASE_SSL=true`) y después **quita tu IP**.
2. **Web:** New → Web Service, desde este repositorio:
   - Build command: `cd frontend && npm ci --include=dev && npm run build && cd ../backend && npm ci --omit=dev`
   - Start command: `cd backend && npm start`
   - Variables: `NODE_ENV=production`, `DATABASE_URL` (*Internal Database URL*), `DATABASE_SSL=false`, `JWT_SECRET` (genera uno nuevo), `TRUST_PROXY=1`, `DS_DATABASE_URL`, `DS_API_URL`, `DS_API_KEY`, `MAX_ACTIVE_LEADS=20`
   - Health check path: `/api/health`
3. Si cambian los estados de los leads en `schema.sql`, hay que aplicar el cambio también en la base de datos de Render desde pgAdmin.
4. El plan gratuito se duerme tras 15 minutos sin uso: abre la web, y la API de Data Science, un par de minutos antes de la presentación.

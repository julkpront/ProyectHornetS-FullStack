# Decisiones

| Tema | Decisión | Por qué |
|---|---|---|
| Estructura | `backend/` y `frontend/` separados | Estructura que el equipo conoce |
| Lenguaje | TypeScript; Node 24 ejecuta los `.ts` y `tsc` solo comprueba tipos | Sin paso de compilación en el backend |
| Base de datos | PostgreSQL con `pg` y `schema.sql` ejecutado en pgAdmin | Lo que el equipo ya usa |
| Sesión | JWT de 2 horas en cookie `httpOnly` | Lo exige Ciberseguridad |
| Registro | Sin registro público: el admin crea usuarios; el primero con `npm run create-user` | Herramienta interna |
| Despliegue | Render, un único servicio que entrega API y web | La cookie funciona sin CORS |
| Conexión con Data Science | El navegador solo habla con nuestra API; ella lee su base de datos y llama a `/predict` | Las claves no salen del servidor y nadie puede inventarse una puntuación |
| Dos bases de datos | La nuestra guarda solo `users` y `leads`; los datos de empresa se leen de Data Science por dominio | Sin datos duplicados |
| Puntuación | La del modelo (`/predict`), no la columna `y_lead_score` | Es la oficial de Data Science |
| Productos | Puntuación de las columnas `y_*` de Data Science | Data Science dio su consentimiento |
| Leads | Un responsable por empresa; todos ven todos los leads | Evita que dos vendedores llamen a la misma empresa |
| Estados | pendiente, contactado, vendido, descartado (sustituyen a "finalizado") | Distinguir venta de descarte; los dos liberan el hueco |
| Límite | 20 leads activos por vendedor | Que nadie acapare empresas |
| Reasignar | Un lead cerrado puede pasar a otro vendedor ("Asignármelo") | Otro vendedor puede ofrecer otro producto |
| Abuso | 30 análisis por minuto por vendedor | Proteger la API del modelo |
| Mapa | Hexágonos calculados en el backend, sin librerías nuevas | Más claro que círculos y sin dependencias extra |
| Textos | Los motivos de los productos se escriben como posibilidad | Son estimaciones, no certezas |
| Arranque de Render | Sin aviso de espera en el análisis: se despiertan los servicios antes de la demo | El plan gratuito se duerme tras 15 minutos |
| Sección "Seguimiento"/Campañas | Eliminada | Los estados del lead cubren el seguimiento |
| Pruebas manuales | Colección de Postman compartida; credenciales en un Environment con variables secretas | Probar sin exponer claves |
| Herramientas extra | Sin husky, GitHub Actions, ESLint ni Prettier | Simplicidad |

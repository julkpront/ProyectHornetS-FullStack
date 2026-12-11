# Frontend: requisitos obligatorios

> **Regla obligatoria.** No se rompe para ganar velocidad. Si una tarea la contradice, se para y se pregunta.

- **Mobile first**, SPA, navegación sin recargas. Rutas con carga diferida (`lazy`) para cargar solo lo necesario.
- Pantallas: `/login`, `/` (mapa + indicadores), `/scan`, `/leads`, `/leads/:id`, `/campaigns`, `/campaigns/:id`.
- Móvil: navegación inferior, mapa a pantalla completa con filtros en panel desplegable, objetivos táctiles amplios. Escritorio: mapa + lista lateral.
- Todo componente de datos tiene estados de **carga, vacío y error**. Si el mapa falla, mostrar la tabla como alternativa.
- Formato `es-ES` (fechas, números, EUR). Accesibilidad básica: etiquetas en formularios, contraste suficiente, navegación por teclado.
- El resultado de un escaneo debe **explicar el porqué** (señales detectadas) y mostrar los supuestos del forecast.
- Estado de servidor con TanStack Query; estado de sesión desde `/auth/me`; **nada de tokens en el navegador**.
- Los datos del mapa vienen agregados desde el servidor y con tope de puntos; filtros con *debounce*.

## Feature 004: Mapa base de España

### Problema
La pantalla principal tiene que mostrar un mapa de calor de España con las pymes objetivo (`sdd/specs/proyecto/01-contexto-y-alcance.md`, alcance "Must"). Los datos de empresas dependen de Data (preguntas D1 y D3), pero el mapa en sí no. Si se deja listo ahora, cuando lleguen los datos solo habrá que añadir la capa de calor.

### Solución
Un mapa de España con Leaflet y las teselas de OpenStreetMap en la pantalla "Mapa" (`/`), sin datos todavía.

#### Backend
- Ajuste de la CSP (`apps/api/src/middleware/security.ts`): `img-src` pasa de `https://*.tile.openstreetmap.org` a `https://tile.openstreetmap.org`, que es el host desde el que OpenStreetMap sirve hoy las teselas. Con la regla anterior, el navegador habría bloqueado el mapa.

#### Frontend
- Componente `SpainMap` en `apps/web/src/features/heatmap/`.
- **Vista inicial (decisión A2):** la península y Baleares. Un botón "Ver Canarias" encuadra las islas y, desde ahí, otro botón "Ver península" vuelve a la vista inicial.
- **Teselas (decisión B1):** OpenStreetMap estándar (claras), con su atribución visible, que es obligatoria.
- Las peticiones de teselas llevan `referrerPolicy: strict-origin-when-cross-origin`, para que OpenStreetMap reciba el origen de la web, como pide su política de uso. El resto de la app mantiene `Referrer-Policy: no-referrer` (helmet).
- **Móvil:** el mapa ocupa todo el alto disponible entre la cabecera y la navegación inferior. **Escritorio:** ocupa el contenido principal.
- **Error:** si ninguna tesela llega a cargar, o si el componente del mapa falla, se muestra un mensaje en lugar del mapa. La tabla alternativa que pide `sdd/rules/frontend/01-requisitos-frontend.md` se añadirá cuando haya datos que listar.
- **Tests (decisión C1):** se monta la infraestructura de tests del frontend (Vitest + React Testing Library + jsdom) y se prueba el mapa.

### Restricciones
- Reglas comunes, `frontend/01-requisitos-frontend.md`, `frontend/02-seguridad-frontend.md` y la checklist de `comun/06-seguridad-y-checklist-pr.md`.
- **Fuera de esta spec:** capa de calor, puntos de empresas, filtros y lista lateral. Dependen de los datos de Data.
- Colores solo con las variables de `styles.css` (`sdd/specs/frontend/01-estilos.md`).

### Contrato
No hay endpoints nuevos. Un servicio externo nuevo, al que el **navegador** pide imágenes:
```
GET https://tile.openstreetmap.org/{z}/{x}/{y}.png   (teselas del mapa, imágenes PNG)
```
**Política de uso de OpenStreetMap:** atribución visible y uso moderado. Sirve para desarrollo y la demo. Para un uso real con muchos usuarios habría que contratar un proveedor de teselas `[POR CONFIRMAR si alguna vez se pasa a producción real]`.

### Criterios de aceptación
- [x] Al entrar se ve la península y Baleares, y el botón "Ver Canarias" alterna entre las dos vistas.
- [x] Se ve la atribución "© OpenStreetMap contributors".
- [x] Si ninguna tesela carga, se muestra un mensaje de error en lugar de un mapa gris.
- [x] Si el componente del mapa lanza un error, se muestra el mismo tipo de mensaje y el resto de la app sigue funcionando.
- [x] En móvil, el mapa ocupa el alto disponible sin que la página haga scroll.
- [x] La CSP permite `https://tile.openstreetmap.org` en `img-src` y nada más de OpenStreetMap.
- [x] `npm test` ejecuta también los tests del frontend.

### Seguridad
| Fila de la checklist | Cómo se cumple |
|---|---|
| XSS | La atribución la pinta Leaflet a partir de un texto fijo del código, sin datos del usuario. Sin `dangerouslySetInnerHTML` |
| Dependencias | `leaflet` 1.9.4 y `react-leaflet` 5.0.0 (producción); `@types/leaflet` 1.9.23, `@testing-library/react` 16.3.3, `@testing-library/dom` 10.4.2 y `jsdom` 31.2.0 (desarrollo) |
| Respuestas API | Sin cambios |
| Privacidad | El navegador del vendedor pide teselas a OpenStreetMap: OSM ve su IP y el origen de la web, pero no qué empresas consulta |

### Integración
La futura spec de la capa de calor añadirá dentro de `SpainMap` los puntos de `GET /heatmap`. La lista y los filtros irán al lado del mapa en escritorio, y en un panel desplegable en móvil.

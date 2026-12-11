# Contexto, problema y alcance

> **Especificación del proyecto.** Describe qué se construye y cómo. Si el código y esta spec se contradicen, se arregla uno de los dos en la misma PR.

## Contexto

- **Qué es:** Desafío de Tripulaciones (bootcamp de The Bridge, septiembre 2026). Proyecto real diseñado con Hornetsecurity (by Proofpoint), con tres verticales trabajando juntas: Ciberseguridad, Data Science con IA y Desarrollo con IA (Full Stack).
- **Cliente:** Hornetsecurity, proveedor de seguridad cloud para Microsoft 365 (protección de correo, backup, cumplimiento, concienciación). Normalmente vende a través de partners y MSPs.
- **Particularidad de este reto:** el departamento de ventas quiere dirigirse **directamente a pymes de ~250–300 empleados** en España y, **una vez hecha la venta, derivar al cliente a un partner o distribuidor**. El partner **no** forma parte del flujo de captación.
- El briefing habla de pymes "que tengan necesidades de proteger sus bases de datos" y de que "las soluciones que vende son para equipos Windows". Qué significa exactamente cada cosa (¿backup?, ¿equipos de empleados o Microsoft 365?) `[POR CONFIRMAR con el cliente]`.
- **No hay datos reales del cliente.** Todo es sintético (lo genera Data).
- **Calendario:**

| Fecha | Hito |
|---|---|
| 09/12/2026 | Briefing inicial |
| 10–17/12/2026 | Días de trabajo |
| 17/12/2026 | **Entregable** por email al mentor: PPT, documentación técnica y backup de código, logo y título, presentadores |
| 17/12/2026 15:30 | Ensayo general (opcional) |
| 18/12/2026 10:30 | Exposición (15 min por equipo + preguntas) y graduación |

- **Equipos y repositorios:**

| Equipo | Repo | Contenido |
|---|---|---|
| Data Science | `hornet-data` | Datos sintéticos, EDA, modelo ML, API interna del modelo |
| Full Stack (nosotros) | `hornet-app` | Backend (fingerprinting → API de Data) y frontend (mapa de calor) |
| Ciberseguridad | (revisa ambos) | Aprueba **todas** las PR de los dos repos, hace análisis estático, hardening y pentesting básico |

## Problema y objetivo

**Problema.** Ventas necesita detectar y priorizar pymes que puedan comprar productos de ciberseguridad para entornos Windows, y saber cómo abordar cada venta (incluida la competencia).

**Objetivo.** Una aplicación web que, al introducir el **dominio** de una empresa:

1. Detecta señales de que usa Windows / Microsoft 365 y de si ya tiene un competidor (fingerprinting).
2. Pide a la API de Data la probabilidad de que necesite cada producto.
3. Devuelve **qué productos ofrecer, con qué enfoque y cuánto podría valer** (forecast económico).
4. Muestra **un mapa de calor de España** con las pymes objetivo y permite filtrar, guardar leads, seguir su estado y montar campañas (por producto o contra un competidor).

**Criterios del jurado que condicionan el diseño:** el problema se entiende a fondo; la solución es mejor que las alternativas y considera obstáculos (p. ej. legales: RGPD); el artefacto **funciona sin errores, es rápido y tiene buena experiencia de usuario**; la presentación justifica las decisiones técnicas.

## Alcance (MoSCoW)

### Must (imprescindible para el 17/12)
- Login de vendedor (sesión segura).
- Pantalla **Escanear dominio**: entrada de dominio → resultado (Windows sí/no/desconocido + confianza, productos recomendados con probabilidad, enfoque de venta, forecast).
- **Mapa de calor** de España (mobile-first) con filtros básicos.
- **Lista de leads/empresas** con filtros (provincia, empleados, Windows, producto, competidor, probabilidad mínima) y ficha de detalle.
- Guardar lead y cambiar su **estado** (pipeline) + notas.
- Persistencia en PostgreSQL, migraciones y seed.
- Integración con la API de Data (con mock mientras no esté lista).
- Despliegue en la nube con HTTPS.
- Tests de los módulos críticos, documentación técnica y backup de código.

### Should
- Forecast económico con fórmula transparente y supuestos visibles.
- **Campañas** (por producto / contra competidor): agrupar leads y verlos en el mapa.
- Exportar lista filtrada a CSV.

### Could
- Roles (`admin` gestiona usuarios y catálogos).
- Historial de escaneos por empresa y comparación.

### Won't (explícitamente fuera)
- Envío real de emails, integración con un CRM comercial, portal de partners, datos reales de empresas, pagos.
- El partner solo existe como dato opcional post-venta (`[POR CONFIRMAR]`, ver `sdd/specs/backend/01-modelo-de-datos.md`).

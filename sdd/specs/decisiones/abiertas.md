# Decisiones abiertas y preguntas pendientes

> Lo que todavía no está decidido. Cuando se decide algo: se anota aquí, se actualiza la spec o regla afectada y, si es una decisión de arquitectura, se escribe un ADR en esta carpeta.

## Decisiones abiertas

1. ¿Quién es el dueño de la BD y cómo se reparte con Data? (`sdd/rules/comun/05-fronteras-entre-equipos.md`) — **la más urgente**.
2. Contrato exacto de la API de Data y si devuelve factores explicativos. (`sdd/specs/proyecto/03-contratos-api.md`)
3. Formato y canal de entrega del seed; ¿scores precalculados o bajo demanda? (`sdd/specs/backend/01-modelo-de-datos.md`)
4. Alcance permitido del fingerprinting y dominio de demo. (`sdd/specs/backend/02-fingerprinting.md`)
5. ~~ORM y librería de contraseñas~~ → **Decidido:** `pg` sin ORM, bcrypt coste 12. Migraciones: SQL + script propio, propuesto en la spec 002 (pendiente de revisión del equipo).
6. ~~Despliegue~~ → **Decidido:** Render, un único servicio + PostgreSQL de Render.
7. Catálogo de productos, competidores y supuestos de precio para el forecast.
8. Reglas del enfoque de venta y quién las define.
9. ¿Se muestra o se omite el partner post-venta?
10. Cómo tratar la dimensión legal (RGPD, LSSI) en la presentación aunque los datos sean sintéticos.

## Preguntas pendientes a otros equipos (por prioridad)

Escritas en lenguaje sencillo para poder hacerlas tal cual. Al recibir respuesta, se anota aquí y se actualiza la spec o regla afectada.

### A Data Science

| # | Pregunta | Por qué la necesitamos | Respuesta |
|---|---|---|---|
| D1 | ¿Qué datos de empresas nos vais a pasar? ¿Nos enseñáis 3 filas de ejemplo? | Para crear la tabla `companies` (`sdd/specs/backend/01-modelo-de-datos.md`) | Pendiente |
| D2 | Cuando llamemos a vuestra API, ¿qué os mandamos y qué nos devolvéis? Un ejemplo de entrada y de salida | Para que nuestra API falsa devuelva lo mismo que la real (`sdd/specs/proyecto/03-contratos-api.md`) | Pendiente |
| D3 | ¿Vais a tener vuestra propia base de datos o usamos la nuestra? | Evitar tener los mismos datos en dos sitios (`sdd/rules/comun/05-fronteras-entre-equipos.md`) | Pendiente |
| D4 | ¿Qué datos necesita vuestro modelo para dar una probabilidad? ¿Le basta con el dominio y lo que detectemos de él? | De un dominio no sacamos empleados ni sector: si los necesita, el vendedor tendrá que escribirlos | Pendiente |
| D5 | ¿Cuándo estará vuestra API y en qué dirección web? | Para saber qué día dejamos la API falsa | Pendiente |

### A Ciberseguridad

| # | Pregunta | Por qué la necesitamos | Respuesta |
|---|---|---|---|
| C1 | ¿Qué miráis en una PR para aprobarla o rechazarla? ¿Quién la revisa y cuánto tardáis? | Mandar PR que se aprueben a la primera; ellos son el cuello de botella | Pendiente |
| C2 | Usamos bcrypt, JWT en cookie, PostgreSQL y Render, y estas herramientas de seguridad (`sdd/specs/proyecto/02-arquitectura-y-estructura.md`). ¿Algo en contra? | El briefing pide consensuar las tecnologías con ellos | Pendiente |
| C3 | Para saber si una empresa usa Microsoft queremos mirar sus datos públicos de correo (DNS). ¿Es aceptable? ¿Con qué dominio hacemos la demo? | Es lo único que toca empresas de fuera (`sdd/specs/backend/02-fingerprinting.md`) | Pendiente |
| C4 | ¿Usáis CodeQL, Semgrep u otra herramienta de análisis? | Para meterla en nuestro CI | Pendiente |

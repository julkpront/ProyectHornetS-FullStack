# Fingerprinting (módulo crítico)

> **Especificación del proyecto.** Describe qué se construye y cómo. Si el código y esta spec se contradicen, se arregla uno de los dos en la misma PR.

**Objetivo:** obtener señales **públicas y pasivas** de un dominio para estimar Windows/M365 y presencia de competidores.

**Permitido `[POR CONFIRMAR con Ciber]`:**
- Consultas DNS: `MX`, `TXT` (SPF, verificaciones), `CNAME` de autodiscover.
- Una petición HTTPS `GET` a la raíz del dominio para leer cabeceras públicas (p. ej. `Server`).
- Consultas a servicios públicos de Microsoft para saber si el dominio tiene tenant (host fijo, no controlado por el usuario).

**Prohibido:** escaneo de puertos, fuerza bruta, pruebas de vulnerabilidades, rastreo masivo, seguir redirecciones sin revalidar, cualquier acción intrusiva. La "exploración autorizada y segura" la define Ciberseguridad.

**Requisitos del guard anti-SSRF (`security/ssrfGuard.ts`):**
1. Normalizar y validar formato de dominio (regex estricta, longitud máxima, sin credenciales ni puerto en la entrada).
2. Solo `http`/`https`, y solo puertos 80/443.
3. Resolver el host y **rechazar** IP privadas, loopback, link-local (incl. `169.254.169.254`), reservadas, multicast, y sus equivalentes **IPv6** y formas IPv4 mapeadas a IPv6.
4. **Evitar DNS rebinding:** la conexión debe hacerse contra la IP ya validada (o validar cada resolución con un `lookup` propio del agente HTTP), no resolver una vez para comprobar y otra para conectar.
5. Redirecciones desactivadas o **revalidadas en cada salto**; máximo pequeño de saltos.
6. Timeout corto, tamaño máximo de respuesta, sin cookies ni credenciales, `User-Agent` identificable.
7. **Rate limit** por usuario y global para `/scans`.
8. Tests con tabla de casos: IPs privadas, `localhost`, `169.254.169.254`, `::1`, `::ffff:127.0.0.1`, IP en decimal/octal, `usuario@host`, dominios que resuelven a IP privada, redirección a IP privada.

**Datos obtenidos de fuera = no confiables.** Se sanean, se limitan en tamaño y se renderizan siempre escapados.

**Dominios de prueba:** el seed usa dominios sintéticos que no resuelven. Para la demo en vivo hace falta un **dominio controlado por el equipo** (o autorizado) `[POR CONFIRMAR]`.

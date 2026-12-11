## Feature 003: Guard anti-SSRF

### Problema
El fingerprinting hará peticiones de red (DNS y HTTPS) a dominios que escribe el usuario. Sin control, un atacante podría escribir un dominio que apunte a `localhost`, a la red interna de Render o a `169.254.169.254` (metadatos de la nube) y usar nuestro servidor para atacar por dentro. Es lo que se llama SSRF (*Server-Side Request Forgery*).

### Solución

#### Backend
Un módulo puro, `apps/api/src/security/ssrfGuard.ts`, que se implementa y prueba **antes** del fingerprinting:
1. `normalizeDomain(input)`: valida y normaliza el texto del usuario (minúsculas, sin punto final) o lanza un error.
2. `isPublicAddress(ip)`: dice si una IP (v4 o v6) es pública.
3. `resolvePublicAddresses(domain, resolver?)`: resuelve el dominio y falla si **alguna** IP no es pública.
4. `safeLookup`: función `lookup` para el agente HTTP de Node que valida la IP en el mismo momento de conectar. Así se evita el *DNS rebinding*: se conecta contra la IP validada y no se resuelve dos veces.
5. Constantes de la petición: solo puertos 80 y 443, timeout, tamaño máximo de respuesta, máximo de redirecciones y `User-Agent` identificable.

#### Frontend
Nada en esta spec.

### Restricciones
- Requisitos 1 a 8 de `sdd/specs/backend/02-fingerprinting.md`.
- **Fuera de esta spec:** las consultas reales (MX, TXT, autodiscover, GET a la raíz, tenant de Microsoft). Esperan la respuesta de Ciberseguridad a la pregunta C3.
- El rate limit específico de `/scans` (requisito 7) se aplica cuando exista la ruta (spec de escaneo).
- La revalidación de redirecciones (requisito 5) se prueba en la spec del cliente HTTP del fingerprinting, que usará `safeLookup` en cada salto.
- Sin dependencias nuevas: se usan `node:net` (`BlockList`, `isIP`) y `node:dns`.

### Contrato
```ts
normalizeDomain(input: string): string                         // lanza AppError 400 INVALID_DOMAIN
isPublicAddress(ip: string): boolean
resolvePublicAddresses(domain: string, resolver?: Resolver): Promise<string[]>
                                                               // lanza AppError 422 DOMAIN_NOT_ALLOWED o 422 DOMAIN_NOT_RESOLVED
safeLookup                                                     // firma de dns.lookup, para http.Agent / https.Agent
OUTBOUND_LIMITS = { allowedPorts: [80, 443], timeoutMs, maxResponseBytes, maxRedirects, userAgent }
```

**Formato de dominio aceptado:** solo letras ASCII, números, guiones y puntos; de 2 a 127 etiquetas; cada etiqueta de 1 a 63 caracteres, sin guion al principio ni al final; total de 253 caracteres como máximo; un TLD alfabético de al menos 2 letras. Se rechazan esquema (`http://`), credenciales (`usuario@`), puerto (`:8080`), rutas, espacios, IPs escritas directamente (en cualquier formato: decimal, octal, hexadecimal) y dominios Unicode sin convertir (`punycode`).

**Rangos bloqueados:** los de `0.0.0.0/8`, `10.0.0.0/8`, `100.64.0.0/10`, `127.0.0.0/8`, `169.254.0.0/16`, `172.16.0.0/12`, `192.0.0.0/24`, `192.0.2.0/24`, `192.88.99.0/24`, `192.168.0.0/16`, `198.18.0.0/15`, `198.51.100.0/24`, `203.0.113.0/24`, `224.0.0.0/4`, `240.0.0.0/4`, `255.255.255.255/32`; y en IPv6 `::/128`, `::1/128`, `::ffff:0:0/96` (se evalúa la IPv4 interna), `64:ff9b::/96`, `100::/64`, `2001::/23`, `2001:db8::/32`, `2002::/16`, `fc00::/7`, `fe80::/10`, `ff00::/8`.

### Criterios de aceptación
- [x] Tabla de tests con todos los casos del requisito 8: IPs privadas, `localhost`, `169.254.169.254`, `::1`, `::ffff:127.0.0.1`, IP en decimal y en octal, `usuario@host`, dominio que resuelve a IP privada.
- [x] Un dominio que resuelve a varias IPs, con una sola privada, se rechaza.
- [x] `safeLookup` rechaza la conexión si la resolución devuelve una IP privada.
- [x] Ninguna función hace peticiones reales en los tests (resolver inyectado).

### Seguridad
| Fila de la checklist | Cómo se cumple |
|---|---|
| SSRF | Este módulo es la implementación |
| Input de API | `normalizeDomain` es la validación del dominio |
| Respuestas API | Errores con el formato único; no se devuelve a qué IP resolvió el dominio |

### Integración
La futura spec de escaneo llamará a `normalizeDomain` en el validador Zod de `POST /scans` y usará `resolvePublicAddresses`, `safeLookup` y `OUTBOUND_LIMITS` en `integrations/fingerprint/`.

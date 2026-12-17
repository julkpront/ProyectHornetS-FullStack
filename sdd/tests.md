# Tests

Se ejecutan con `npm test` dentro de `backend/` (`node:test` + `supertest`).
**No necesitan base de datos ni Internet.** Resultado esperado: `# tests 25` y `# pass 25`.

## `test/auth.test.ts` · Login y sesión (7)
| Test | Qué comprueba |
|---|---|
| login sin datos → 400 | Que exige email y contraseña |
| login con email mal escrito → 400 | Que valida el email y no devuelve lo enviado |
| `/me` sin cookie → 401 | Sin sesión no se entra |
| `/me` con token inventado → 401 | Un token falso no vale |
| `/me` con token de otra clave → 401 | Solo valen tokens firmados con nuestra clave |
| `/me` con token sin firma (`none`) → 401 | Ataque conocido contra JWT |
| `/me` con token caducado → 401 | La sesión caduca a las 2 horas |

## `test/security.test.ts` · Protecciones generales (8)
| Test | Qué comprueba |
|---|---|
| cabeceras de seguridad | `helmet`: sin `X-Powered-By`, `nosniff` y CSP que solo abre `tile.openstreetmap.org` |
| `/api/docs/` sirve Swagger | Carga sin abrir la CSP |
| ruta inexistente → 404 | Mensaje propio |
| JSON mal escrito → 400 | Sin detalles internos |
| cuerpo de más de 10 kB → 413 | Se rechazan peticiones enormes |
| `/api/users` sin cookie → 401 | Usuarios exige sesión |
| `requireAdmin` | Un vendedor recibe 403 y un admin pasa |
| 11 intentos de login → 429 | Bloqueo por fuerza bruta |

## `test/ssrfGuard.test.ts` · Dominios (4)
| Test | Qué comprueba |
|---|---|
| acepta dominios normales | Limpia mayúsculas, espacios y el punto final |
| rechaza lo que no es un dominio | IPs, `localhost`, protocolo, usuario, puerto, ruta... |
| distingue IPs internas de públicas | IPv4, IPv6 e IPv4 dentro de IPv6 |
| dominio que resuelve a una IP interna | Se rechaza aunque tenga otra IP pública |

## `test/leads.test.ts` · Escaneo, leads y mapa (6)
| Test | Qué comprueba |
|---|---|
| rutas nuevas sin sesión → 401 | Escaneo, leads y mapa exigen sesión |
| datos para el modelo | Exactamente 26 campos, sí/no como texto, faltantes como 0/1, sin dominio ni `y_*` |
| puntuación | Se redondea y queda entre 0 y 100 |
| DNS desconocido | La empresa no se manda al modelo |
| hexágonos | Puntos cercanos caen en el mismo hexágono y lejanos en otro |
| estados | Vendido y descartado cierran el lead; pendiente y contactado no |

## Pruebas manuales
- **Postman:** colección del equipo con todos los endpoints contra Render.
- **Navegador:** cada pantalla en escritorio y en móvil (375 px).

# SDD de Spearhead

SDD (Spec Driven Development): antes de programar algo, se escribe qué se va a hacer.
Esta carpeta describe **lo que la app hace hoy** y las reglas para cambiarla. Es la fuente de verdad del equipo Full Stack.

```
sdd/
├── README.md           Este archivo: cómo se trabaja
├── reglas.md           Stack, estructura, convenciones y seguridad (se cumplen siempre)
├── especificacion.md   Qué hace la app: pantallas, endpoints, tablas y reglas de negocio
├── decisiones.md       Qué se decidió y por qué
└── tests.md            Qué comprueba cada test
```

## Cómo se trabaja
1. **Spec:** añadir o cambiar en `especificacion.md` lo que se va a hacer (pantalla, endpoint, regla).
2. **Plan:** qué archivos se tocan. Se comenta con el equipo antes de escribir código.
3. **Código:** en una rama `feature/...`, siguiendo `reglas.md`.
4. **Comprobar:** `npm run typecheck` y `npm test` en `backend/`; `npm run typecheck` y `npm run build` en `frontend/`; probar en el navegador en escritorio y móvil.
5. **Actualizar:** si se decidió algo nuevo, se apunta en `decisiones.md`. Pull Request a `develop`.

Si el código y esta carpeta se contradicen, se arregla uno de los dos en la misma Pull Request.

# Estilos visuales (inspirados en Hornetsecurity)

> **Especificación del proyecto.** Describe qué se construye y cómo. Si el código y esta spec se contradicen, se arregla uno de los dos en la misma PR.

## Origen
Estilos tomados de la web pública de Hornetsecurity (`https://www.hornetsecurity.com/es/`, revisada el 10/12/2026): sus variables CSS (`--wp--preset--color--*`) y los estilos calculados de sus títulos, botones y cajas.

**No se usa su logotipo ni sus imágenes.** La app se llama "Hornet Leads" en texto. Si el cliente quiere su logo, que lo facilite él (`[POR CONFIRMAR con el cliente]`).

## Dónde está
Todo en `apps/web/src/styles.css`, con variables CSS en `:root`. **No se escriben colores sueltos en los componentes:** se usan siempre las variables.

## Paleta

| Variable | Color | Origen en su web | Uso en la app |
|---|---|---|---|
| `--color-bg` | `#092231` | midnight-blue (fondo de página) | Fondo general |
| `--color-bg-deep` | `#091621` | fondo del pie | Navegación |
| `--color-bar` | `#003952` | barra superior | Cabecera |
| `--color-surface` | `#082c3e` | blue-whale (secciones) | Campos de formulario |
| `--color-card` | `#094462` | regal-blue (cajas) | Tarjetas y mensajes |
| `--color-primary` | `#009fe3` | azure-blue (botones y enlaces) | Botones, enlaces, sección activa |
| `--color-accent` | `#cadd37` | hornet-green | Estado correcto y foco del teclado |
| `--color-warning` | `#fbba10` | light-orange (botón destacado) | Botón secundario (`.button--warning`) |
| `--color-muted` | `#abb8c3` | cyan-bluish-gray | Texto secundario |
| `--color-error` | `#f78da7` | pale-pink de su paleta | Mensajes de error |

## Tipografía
- **Bai Jamjuree** (licencia OFL), la misma que su web. Pesos 300 (texto), 400, 500 (títulos) y 600 (botones).
- Se sirve desde nuestro dominio con el paquete `@fontsource/bai-jamjuree` 5.3.1, solo el subconjunto latino. No se llama a Google Fonts: así no se envían datos de los usuarios a terceros (RGPD) y se cumple la CSP (`font-src 'self'`).
- Títulos `h1`–`h3` en mayúsculas y peso 500, como en su web.
- Tamaño base de 16px. Su web usa 18px; aquí se reduce porque es una herramienta con mucha información en pantalla.

## Componentes
- **Botón principal** (`.button`): fondo `--color-primary`, esquinas de 5px, padding 10px 25px, peso 600, mayúsculas, como sus botones.
- **Botón con borde** (`.button--ghost`): borde de 2px `--color-primary`, como su botón "Partner Portal".
- **Tarjetas** (`.state`, `.login__form`, `.map-placeholder`): fondo `--color-card` o degradado `#082d3f → #094462`, borde fino azul, esquinas de 4–10px y sombra suave, como sus cajas.

## Mapa
Teselas claras de OpenStreetMap tal cual (decisión B1 de la spec 004). El mapa lleva el mismo borde azul y las mismas esquinas que las tarjetas.

## Diferencia intencionada con su web (accesibilidad)
En su web, los botones azules y amarillos llevan **texto blanco**. Sobre `#009fe3` eso da un contraste de unos 3:1, que no llega al mínimo para texto normal (4,5:1). Nuestra regla de frontend exige "contraste suficiente", así que aquí el texto de esos botones es azul oscuro `#091621` (contraste de unos 6:1). Todos los textos sobre fondo oscuro de la paleta superan 4,5:1.

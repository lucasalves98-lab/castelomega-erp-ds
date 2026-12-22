# assets/

Activos oficiales de marca de CastelOmega, integrados en Fase 3. No se editan ni se recomprimen: si Marketing entrega una versión nueva, se sustituye el archivo con el mismo nombre.

## `logos/` · PNG con transparencia

| Archivo | Tamaño | Uso |
|---|---|---|
| `castelomega-logo-horizontal-ink.png` | 3136×547 | Wordmark en tinta. Fondos claros (TopBar en tema claro). |
| `castelomega-logo-horizontal-white.png` | 3136×547 | Wordmark blanco. Fondos oscuros (TopBar en tema oscuro o `tone="inverse"`). |
| `castelomega-logo-stacked-ink.png` | 1568×741 | Apilado, fondos claros. |
| `castelomega-logo-stacked-white.png` | 1568×741 | Apilado, fondos oscuros. |
| `castelomega-isotipo.png` | 558×559 | Disco solo: favicon, avatar, espacios mínimos. |

Los sirve el componente `Logo` (`LOGO_SOURCES` en `src/components/Logo/Logo.tsx`). Los dos horizontales son los originales de `CastelOmega/assets/Logos/` del ERP (`castelomega-erp@721c0ef`). Las variantes `ink` son derivadas (solo cambia el color del wordmark): validarlas con Marketing antes de imprimir.

## `fonts/` · Chakra Petch (`.woff2`)

`chakra-petch-{latin,latin-ext}-{300,400,500,600,700}-normal.woff2` (10 archivos), declarados en `src/styles/04-base.css`. Licencia SIL Open Font License 1.1: `OFL.txt` debe acompañar siempre a los archivos.

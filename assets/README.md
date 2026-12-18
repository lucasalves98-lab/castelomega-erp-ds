# assets/

Carpeta reservada para los assets oficiales de CastelOmega. Se rellenará **antes de la Fase 3**.

| Carpeta | Contenido previsto |
|---|---|
| `logos/` | Los 5 PNG oficiales de CastelOmega: isotipo y variantes horizontales para fondo claro y oscuro. |
| `fonts/` | Los `.woff2` oficiales de `Chakra Petch`, pesos `300` a `700`, subconjuntos `latin` y `latin-ext`. |

## Hasta entonces (Fases 1 y 2)

- Tipografía: `@fontsource/chakra-petch`.
- Logo: fallback SVG fiel al isotipo — rojo `#e51b24` + omega grafito `#454344` — servido por el componente `Logo`.

En Fase 3, cuando existan los archivos aquí, `Logo` conmuta a los PNG oficiales y las `@font-face` pasan a los `.woff2` locales (ver `CLAUDE.md`, «Estrategia de assets diferida»).

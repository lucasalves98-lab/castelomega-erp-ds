# CLAUDE.md — castelomega-erp-ds

Instrucciones de trabajo para agentes en este repositorio (Design System v2 de CastelOmega ERP).
La especificación visual completa vive en [`DESIGN.md`](./DESIGN.md): léela antes de tocar tokens, estilos o componentes.

---

## 1. Stack cerrado

No se añaden dependencias fuera de esta lista sin cambiar antes este archivo.

- React 18
- TypeScript en modo `strict`
- Vite
- `@base-ui/react` (primitivas accesibles sin estilo)
- `@phosphor-icons/react` (iconografía)
- CSS nativo con cascade layers, declaradas en este orden exacto:

  ```css
  @layer co-tokens, co-legacy, co-base, co-components, co-utilities;
  ```

- Tipografía: `Chakra Petch` oficial en local (`assets/fonts/`, ver §5), `@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono`.
- Desarrollo y verificación (solo `devDependencies`): `@vitejs/plugin-react`, `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`, `playwright` (misma versión que el Chromium del entorno; nunca `playwright install`), `@types/react`, `@types/react-dom`, `@types/node`.
- Todas las clases con prefijo `.co-*`.
- **Sin Tailwind. Sin resets globales agresivos** (nada de `* { all: unset }` ni normalizadores que pisen el ERP anfitrión).

---

## 2. Arquitectura CSS

Cuatro archivos de capa más un punto de entrada:

| Archivo | Capa | Contenido |
|---|---|---|
| `01-primitives.css` | `co-tokens` | Primitivas crudas: escalas OKLCH, radios, espaciado, tipografía, `--co-z-*`. |
| `02-semantic.css` | `co-tokens` | Tokens semánticos por tema (`[data-theme="light"]` / `[data-theme="dark"]`) según `DESIGN.md`. |
| `03-legacy-bridge.css` | `co-legacy` | Mapeo **1:1 de todos los tokens v1** de CastelOmega a sus equivalentes v2. Ningún token v1 queda sin mapear. |
| `04-base.css` | `co-base` | Base mínima: tipografía, `font-feature-settings`, `tabular-nums`, `:focus-visible` e `isolation: isolate` en la raíz de la app (`#root` o `[data-co-app]`): contexto de apilado propio que exige Base UI para que los portales en `<body>` queden siempre por encima del contenido, tenga el `z-index` que tenga (Fase 2). |
| `index.css` | — | Punto de entrada: declara el orden de `@layer` e importa los cuatro anteriores. |

---

## 3. Contrato de compatibilidad `@ds`

El alias `@ds` expone la API pública. Las firmas de los componentes existentes no cambian.

### 3.1 Existentes — 25, drop-in (misma API que v1)

`TopBar`, `Card`, `Tabs`, `Table`, `Dialog`, `Stat`, `Badge`, `Tag`, `Alert`, `Stepper`, `Input`, `Select`, `Checkbox`, `Radio`, `Switch`, `Button`, `IconButton`, `Icon`, `Tooltip`, `SectionHead`, `ChartFrame`, `BarChart`, `LineChart`, `Sparkline`, `Logo`.

### 3.2 Nuevos ERP v2 — 15

`Drawer`, `DropdownMenu`, `ContextMenu`, `Popover`, `Combobox`, `CommandPalette`, `DataToolbar`, `FilterChip`, `KeyValueList`, `Toast`, `SegmentedControl`, `EmptyState`, `Skeleton`, `ProgressBar`, `Timeline`.

---

## 4. Reglas técnicas críticas

1. **Portales.** Todo componente flotante — `Dialog`, `Drawer`, `Popover`, `DropdownMenu`, `ContextMenu`, `Select`, `Combobox`, `Tooltip`, `CommandPalette`, `Toast` — se renderiza en un Portal a `document.body`, apilado con las capas `--co-z-*`.
2. **Pila de `Escape` real.** En diálogos anidados (y `Dialog` sobre `Drawer`) `Escape` cierra solo la capa superior. `Dialog` y `Drawer` aceptan la prop `active?: boolean` para no capturar teclado cuando están en pestañas ocultas.
3. **`Table` ordenable.** Props `sort` / `onSortChange`; cada `<th>` escribe `aria-sort="ascending" | "descending" | "none"`. Las columnas con `align="right"` llevan `tabular-nums`.
4. **`Card` con cabecera fina** de `36–38px`, ignorando visualmente cualquier tesela roja legacy de `64px`.
5. **Sin pérdida de pulsaciones.** `Combobox` e `Input` no pierden caracteres en entrada rápida (escáner QR): nada de estado controlado con debounce que descarte teclas.

---

## 5. Assets oficiales

- **Tipografía:** las `@font-face` de `Chakra Petch` (`300–700`, `latin` y `latin-ext`) se declaran en `04-base.css` y sirven los `.woff2` de `assets/fonts/`. Ninguna fuente se pide a un servidor externo.
- **Logo:** `Logo` sirve los PNG oficiales de `assets/logos/` (tinta sobre claro, blanco sobre oscuro). El SVG del isotipo queda solo como respaldo si un PNG no carga.
- Inventario y procedencia: `assets/README.md`.

---

## 6. Puertas antes de cada cierre de fase

Una fase no se cierra hasta que **todas** pasan:

1. `npx tsc --noEmit` sin errores.
2. `npm run test` en verde.
3. `npm run build` con **0 avisos**.
4. Auditoría visual en Chromium headless:
   - viewports `1366×768`, `1920×1080`, `2560×1440` y `390×844`;
   - en tema claro y oscuro;
   - `0` errores de consola;
   - `0 px` de desbordamiento horizontal.
5. Cierre limpio de los procesos Vite y Chromium arrancados durante la verificación.

---

## 7. Protocolo de Merge automático al cerrar cada fase

Tras pasar todas las puertas y hacer commit:

1. Fusionar la rama de trabajo en `main` con `--no-ff`.
2. `git push origin main`.
3. Borrar la rama de trabajo, remota y local.

Si el proxy del entorno bloquea el push directo a `main`, abrir un PR de la rama contra `main` y fusionarlo con merge commit, borrando la rama (`gh pr create --base main --fill && gh pr merge --merge --delete-branch`; en entornos donde `gh pr` no está disponible, el equivalente REST vía `gh api repos/{owner}/{repo}/pulls`).

Solo si ambas vías están restringidas por el sandbox: subir la rama y entregar el enlace del PR indicando el motivo exacto.

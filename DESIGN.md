# DESIGN.md — CastelOmega ERP · Design System v2

Documento rector de diseño. Cualquier componente, pantalla o token nuevo se valida contra este archivo. Si algo aquí entra en conflicto con una implementación, manda este documento (o se cambia aquí primero, con commit propio).

---

## 1. Modo de diseño: **Operate**

ERP industrial de uso diario durante jornadas de 8 horas. Prima la lectura rápida, la densidad controlada y la fatiga visual mínima sobre la expresividad de marca.

Módulos cubiertos:

- SAT Electrónica / Motores
- Consola 360°
- CRM
- WMS
- Compras
- Pricing AI
- Campo

---

## 2. Referentes (un único rasgo de cada uno)

| Referente | Rasgo que se toma (y solo ese) |
|---|---|
| **Linear** | 4 superficies grafito en modo nocturno, bordes translúcidos de `1px`, menús con atajos de teclado alineados a la derecha. |
| **Attio** | Objetos densos, inspector colapsable, badges desaturados. |
| **Vercel / Geist** | Puntos de estado (`dot`), contención cromática extrema, `tabular-nums` estricto. |

---

## 3. Reglas duras de color (Colors) — Opción A · Grafito Técnico (OKLCH)

1. **Prohibido** `#000000` puro en fondos y `#ffffff` puro en texto sobre modo oscuro.
2. **Regla del `< 3 %` de rojo CastelOmega (`H 25°`) por pantalla.** El rojo de marca queda reservado exclusivamente a:
   1. el isotipo;
   2. un único CTA primario por vista o diálogo;
   3. indicadores activos de `2px` (tab activa, ítem activo del sidebar, paso actual del stepper);
   4. el anillo `:focus-visible`.
3. **Prohibidos los enlaces rojos.** Códigos clicables (p. ej. `RMA-2026-0166`), teléfonos y emails usan `--co-fg-link` (azul acero técnico).
4. **Botón primario deshabilitado siempre en estilo neutro:** `--co-bg-subtle` de fondo, `--co-border-subtle` de borde, `--co-fg-disabled` de texto. Jamás rojo lavado ni rosado.
5. **`brand` ≠ `danger`.** `brand` vive en `H 25°`; `danger` vive en `H 18°` y **siempre** se acompaña de icono + verbo (nunca color solo).
6. **Texto legible en todos los planos.** `--co-fg-primary`, `--co-fg-secondary`, `--co-fg-muted` y `--co-fg-link` contrastan `≥ 4.5:1` (WCAG AA) sobre `canvas`, `subtle`, `surface`, `elevated` y `overlay` en ambos temas; lo comprueba `tests/tokens.test.ts`. `--co-fg-disabled` queda exento (WCAG 1.4.3 excluye los controles deshabilitados). `--co-fg-muted` se oscureció en claro (`0.545 → 0.520`) y se aclaró en oscuro (`0.585 → 0.665`) para cumplirlo; el peor caso es `4.66:1` (claro sobre `subtle`, oscuro sobre `overlay`).
7. **Escalones de jerarquía legibles.** Entre `primary` → `secondary` → `muted` hay al menos `1.5:1` de contraste en cada salto y en ambos temas, para que cabeceras de tabla y etiquetas de campo (`secondary`) se distingan de pistas y etiquetas del inspector (`muted`). En oscuro `--co-fg-secondary` sube `0.735 → 0.780` tras la auditoría de Fase 2 (escalones `1.63` / `1.52`; claro `2.16` / `1.54`). Lo comprueba `tests/tokens.test.ts`.

---

## 4. Tokens Light — `[data-theme="light"]` (tema por defecto)

### 4.1 Fondos

| Token | Valor |
|---|---|
| `--co-bg-canvas` | `oklch(0.964 0.003 255)` |
| `--co-bg-surface` | `oklch(1 0 0)` |
| `--co-bg-subtle` | `oklch(0.943 0.004 255)` |
| `--co-bg-elevated` | `oklch(1 0 0)` |
| `--co-bg-overlay` | `oklch(1 0 0)` |
| `--co-bg-inverse` | `oklch(0.205 0.008 260)` |

### 4.2 Texto

| Token | Valor |
|---|---|
| `--co-fg-primary` | `oklch(0.195 0.010 260)` |
| `--co-fg-secondary` | `oklch(0.420 0.012 260)` |
| `--co-fg-muted` | `oklch(0.520 0.010 260)` |
| `--co-fg-disabled` | `oklch(0.680 0.008 260)` |
| `--co-fg-inverse` | `oklch(0.955 0.003 260)` |
| `--co-fg-link` | `oklch(0.490 0.130 252)` |

### 4.3 Bordes

| Token | Valor |
|---|---|
| `--co-border-subtle` | `oklch(0.200 0.010 260 / 0.08)` |
| `--co-border-default` | `oklch(0.200 0.010 260 / 0.13)` |
| `--co-border-control` | `oklch(0.200 0.010 260 / 0.20)` |

### 4.4 Marca, foco y scrim

| Token | Valor |
|---|---|
| `--co-brand` | `oklch(0.570 0.220 25)` |
| `--co-brand-hover` | `oklch(0.495 0.205 25)` |
| `--co-brand-soft` | `oklch(0.570 0.220 25 / 0.09)` |
| `--co-brand-fg` | `oklch(0.460 0.175 25)` |
| `--co-on-brand` | `oklch(0.990 0 0)` |
| `--co-focus` | `oklch(0.570 0.220 25)` |
| `--co-scrim` | `oklch(0.150 0.008 260 / 0.45)` |

### 4.5 Semánticos Light (`fg` / `bg` / `border`)

`bg` y `border` usan el mismo color base que `fg` con el alfa indicado.

| Rol | `--co-{rol}-fg` | `--co-{rol}-bg` | `--co-{rol}-border` |
|---|---|---|---|
| `success` | `oklch(0.46 0.12 162)` | `oklch(0.46 0.12 162 / 0.10)` | `oklch(0.46 0.12 162 / 0.24)` |
| `warning` | `oklch(0.50 0.13 72)` | `oklch(0.50 0.13 72 / 0.10)` | `oklch(0.50 0.13 72 / 0.26)` |
| `danger` | `oklch(0.50 0.17 18)` | `oklch(0.50 0.17 18 / 0.10)` | `oklch(0.50 0.17 18 / 0.26)` |
| `info` | `oklch(0.48 0.13 248)` | `oklch(0.48 0.13 248 / 0.10)` | `oklch(0.48 0.13 248 / 0.24)` |

---

## 5. Tokens Dark — `[data-theme="dark"]` (4 planos grafito)

### 5.1 Fondos

| Token | Valor |
|---|---|
| `--co-bg-canvas` | `oklch(0.182 0.008 260)` |
| `--co-bg-subtle` | `oklch(0.200 0.008 260)` |
| `--co-bg-surface` | `oklch(0.218 0.009 260)` |
| `--co-bg-elevated` | `oklch(0.255 0.010 260)` |
| `--co-bg-overlay` | `oklch(0.288 0.011 260)` |
| `--co-bg-inverse` | `oklch(0.165 0.008 260)` |

### 5.2 Texto

| Token | Valor |
|---|---|
| `--co-fg-primary` | `oklch(0.930 0.004 260)` |
| `--co-fg-secondary` | `oklch(0.780 0.008 260)` |
| `--co-fg-muted` | `oklch(0.665 0.008 260)` |
| `--co-fg-disabled` | `oklch(0.450 0.007 260)` |
| `--co-fg-inverse` | `oklch(0.955 0.003 260)` |
| `--co-fg-link` | `oklch(0.740 0.110 245)` |

### 5.3 Bordes

| Token | Valor |
|---|---|
| `--co-border-subtle` | `oklch(1 0 0 / 0.075)` |
| `--co-border-default` | `oklch(1 0 0 / 0.115)` |
| `--co-border-control` | `oklch(1 0 0 / 0.165)` |

### 5.4 Marca, foco y scrim

| Token | Valor |
|---|---|
| `--co-brand` | `oklch(0.560 0.195 25)` |
| `--co-brand-hover` | `oklch(0.610 0.200 25)` |
| `--co-brand-soft` | `oklch(0.560 0.195 25 / 0.14)` |
| `--co-brand-fg` | `oklch(0.710 0.155 25)` |
| `--co-on-brand` | `oklch(0.990 0 0)` |
| `--co-focus` | `oklch(0.660 0.180 25)` |
| `--co-scrim` | `oklch(0.100 0.008 260 / 0.68)` |

### 5.5 Semánticos Dark (`fg` / `bg` / `border`)

| Rol | `--co-{rol}-fg` | `--co-{rol}-bg` | `--co-{rol}-border` |
|---|---|---|---|
| `success` | `oklch(0.75 0.12 162)` | `oklch(0.75 0.12 162 / 0.11)` | `oklch(0.75 0.12 162 / 0.24)` |
| `warning` | `oklch(0.79 0.12 78)` | `oklch(0.79 0.12 78 / 0.10)` | `oklch(0.79 0.12 78 / 0.24)` |
| `danger` | `oklch(0.73 0.15 18)` | `oklch(0.73 0.15 18 / 0.11)` | `oklch(0.73 0.15 18 / 0.26)` |
| `info` | `oklch(0.75 0.11 245)` | `oklch(0.75 0.11 245 / 0.11)` | `oklch(0.75 0.11 245 / 0.24)` |

### 5.6 Paridad entre temas (resuelta en Fase 1)

Las tres asimetrías anotadas en Fase 0 quedan cerradas con valor **declarado explícitamente en ambos temas** (sin herencia implícita entre `[data-theme="light"]` y `[data-theme="dark"]`):

| Token | Light | Dark |
|---|---|---|
| `--co-bg-overlay` | `oklch(1 0 0)` | `oklch(0.288 0.011 260)` |
| `--co-fg-inverse` | `oklch(0.955 0.003 260)` | `oklch(0.955 0.003 260)` |
| `--co-on-brand` | `oklch(0.990 0 0)` | `oklch(0.990 0 0)` |

Regla permanente: todo token `--co-*` que dependa del tema se declara en los dos bloques. Un test de Vitest falla si un tema declara un token que el otro no tiene.

---

## 6. Data Viz

- 5 series categóricas **CVD-safe**: `--co-data-1`, `--co-data-2`, `--co-data-3`, `--co-data-4`, `--co-data-5`.
- 1 tono neutro para series de contexto, comparativas o "resto": `--co-data-muted`.
- Restricciones:
  - Ninguna serie usa el rojo de marca (`H 25°`) ni el rojo `danger` (`H 18°`): el rojo en gráficos solo aparece como semántico de alerta.
  - Cada serie debe distinguirse en deuteranopia, protanopia y tritanopia, y contra `--co-bg-surface` en ambos temas.
- `--co-brand` no es una serie: solo se usa como `--co-data-highlight` para **un** elemento puntual destacado (la barra o el punto del que habla el gráfico); el resto de series pasa entonces a `--co-data-muted`.

### 6.1 Valores (orden fijo: azul acero → verde azulado → ocre → violeta → magenta técnico)

El orden no se reasigna al filtrar: el color sigue a la entidad, no a su posición.

| Token | Light (sobre `oklch(1 0 0)`) | Dark (sobre `oklch(0.218 0.009 260)`) |
|---|---|---|
| `--co-data-1` | `oklch(0.600 0.150 250)` | `oklch(0.545 0.150 255)` |
| `--co-data-2` | `oklch(0.520 0.115 160)` | `oklch(0.700 0.155 161)` |
| `--co-data-3` | `oklch(0.665 0.140 72)` | `oklch(0.680 0.140 76)` |
| `--co-data-4` | `oklch(0.445 0.160 288)` | `oklch(0.700 0.164 285)` |
| `--co-data-5` | `oklch(0.565 0.140 334)` | `oklch(0.535 0.155 333)` |
| `--co-data-muted` | `oklch(0.660 0.012 260)` | `oklch(0.612 0.012 260)` |
| `--co-data-highlight` | `var(--co-brand)` | `var(--co-brand)` |

La luminancia alterna entre series vecinas (claro: 0.60 → 0.52 → 0.67 → 0.45 → 0.57) para que la separación no dependa solo del tono.

### 6.2 Validación automática (`tests/data-viz.test.ts`)

Los valores anteriores solo son válidos mientras pasa este test. Mide, para cada tema, el conjunto de **7 colores** (5 series + `muted` + `highlight`) en **todos los pares** (no solo adyacentes, para que valga también en dispersión y mapas):

| Comprobación | Umbral | Peor caso actual (light / dark) |
|---|---|---|
| Dentro de gamut sRGB | todas | sí / sí |
| ΔE OKLab ×100, visión normal | `≥ 15` | 15.1 / 15.3 |
| ΔE OKLab ×100, protanopía (Machado 2009, severidad 1.0) | `≥ 8` | 10.2 / 9.5 |
| ΔE OKLab ×100, deuteranopía (Machado 2009, severidad 1.0) | `≥ 8` | 9.2 / 9.0 |
| ΔE OKLab ×100, tritanopía (Machado 2009, severidad 1.0) | `≥ 8` | 9.7 / 9.5 |
| Contraste WCAG de cada serie y de `muted` contra `--co-bg-surface` | `≥ 3:1` | 3.11 / 3.09 |
| Luminancia de las series (L OKLCH) | light `0.43–0.78`, dark `0.48–0.70` | sí / sí |
| Croma de las series | `≥ 0.10` | sí / sí |
| Tono de las series lejos de `H 25°` y `H 18°` | `≥ 30°` | sí / sí |

Aun así, la identidad nunca va solo en el color: leyenda a partir de 2 series y etiquetas directas en `≤ 4`. Los textos de valores usan tokens `--co-fg-*`, nunca el color de la serie.

---

## 7. Tipografía (Typography)

| Familia | Uso exclusivo |
|---|---|
| `Chakra Petch` | Códigos de expediente / documento, KPIs e identidad. Nada más. |
| `Inter` (con `font-feature-settings: "cv02", "cv03", "cv04", "cv11"`) | UI, menús, tablas, formularios. |
| `JetBrains Mono` | Números de serie (SN), referencias, ubicaciones WMS, importes. |

Reglas:

- `font-variant-numeric: tabular-nums` **obligatorio** en toda cifra.
- **Prohibido `text-transform: uppercase`** en botones, pestañas, títulos de tarjeta y `<th>` largos. Solo se permite en micro-eyebrows de `11px` y en códigos.

### 7.1 Escala

| Rol | Tamaño / interlínea | Peso | Familia |
|---|---|---|---|
| `page-title` | `20/26` | 600 | Chakra Petch |
| `kpi` | `24/28` | 600 | Chakra Petch |
| `section-title` | `14/20` | 600 | Inter |
| `body` | `13.5/20` | 400 / 500 | Inter |
| `table` | `13/18` | 400 | Inter |
| `control` | `13/18` | 500 | Inter |
| `micro-label` | `11/14` | 600 | Inter |
| `mono` | `12.5/18` | 400 / 500 | JetBrains Mono |

---

## 8. Densidad, radios, elevación e iconografía

### 8.1 Micro-radios

| Token | Valor |
|---|---|
| `xs` | `3px` |
| `sm` | `4px` |
| `md` | `6px` |
| `lg` | `8px` |
| `full` | `9999px` |

### 8.2 Alturas

| Elemento | Altura |
|---|---|
| `TopBar` | `48px` · `tone="surface"` por defecto (superficie + borde `1px`); `tone="inverse"` (grafito, el de v1) solo como prop explícita |
| `WorkspaceBar` | `34px` |
| `Stepper` | `32px` (resumen móvil incluido) |
| `CardHeader` | `36–38px` |
| Controles | `sm 28px` · `md 32px` · `lg 36px` |
| Filas de tabla | `compact 34px` · `default 40px` |

Estas medidas incluyen borde y relleno: `04-base.css` fija `box-sizing: border-box` solo en elementos `.co-*`, sin tocar el ERP anfitrión.

### 8.3 Elevación en modo oscuro

- Borde `1px` + bisel superior `inset 0 1px 0 oklch(1 0 0 / 0.05)` + sombra sutil.
- **Prohibido** `--shadow-glow` rojo.
- **Prohibidas** las teselas rojas de `64px`.

### 8.4 Iconografía — `@phosphor-icons/react`

| Contexto | Tamaño |
|---|---|
| UI general | `16px` |
| Denso | `14px` |
| Cabecera de tarjeta | `15px` |

- Estado inactivo: `weight="regular"`.
- Estado activo: `weight="duotone"` o `weight="fill"`.

---

## 9. Antipatrones v1 prohibidos

- Teselas rojas de `64px`.
- Enlaces rojos.
- `#000000`.
- Alertas saturadas.
- Portales ausentes (componentes flotantes renderizados dentro del árbol en lugar de en un portal).
- Límite de `1600px` en consolas: usar layout fluido hasta `2200px` con `@container`.
- Scroll horizontal en tablas de `Partidas` u `Objetos` en escritorio.

---

## 10. Tokens de implementación (Fase 1)

Tokens que no tenían valor en las secciones anteriores y que fija `src/styles/`. Cambiarlos exige cambiar antes esta tabla.

### 10.1 Elevación y bisel (dependen del tema; paridad claro/oscuro)

| Token | Light | Dark | Uso |
|---|---|---|---|
| `--co-shadow-none` | `none` | `none` | Plano (invariante) |
| `--co-bevel` | sin bisel | `inset 0 1px 0 oklch(1 0 0 / 0.05)` | Botones, barras |
| `--co-shadow-sm` | `0 1px 2px` α 0.06 | bisel + `0 1px 2px` α 0.40 | Tarjetas |
| `--co-shadow-md` | `0 1px 2px` + `0 6px 16px` α 0.10 | bisel + `0 8px 20px` α 0.45 | Menús, popovers |
| `--co-shadow-lg` | `0 2px 6px` + `0 20px 48px` α 0.18 | bisel + `0 24px 56px` α 0.55 | Diálogos, drawer |

Todas las sombras usan grafito `H 260°`, nunca negro ni rojo.

### 10.2 Densidad (`[data-density="standard"]` por defecto · `[data-density="compact"]`)

| Token | Estándar | Compacta |
|---|---|---|
| `--co-density-control` | `32px` (`md`) | `28px` (`sm`) |
| `--co-density-row` | `40px` | `34px` |
| `--co-density-card-header` | `38px` | `36px` |
| `--co-density-pad-x` / `-pad-y` | `12px` / `8px` | `8px` / `6px` |
| `--co-density-gap` | `16px` | `12px` |

### 10.3 Escala tipográfica como tokens

`--co-text-{page-title, kpi, section-title, body, body-strong, table, control, micro-label, mono}`: shorthand de `font` con los valores de §7.1 (`body-strong` = `body` a 500).

### 10.4 Capas de apilado (`--co-z-*`)

`sticky 100` · `drawer = dialog = command 1000` · `popover 1100` · `toast 1200` · `tooltip 1300`.
Drawer, Dialog y CommandPalette comparten nivel y se ordenan por el orden de su portal (el último abierto queda encima). Lo flotante va por encima de lo modal para poder abrirse dentro de un Dialog.

---

## 11. Puente legacy v1 → v2 (`03-legacy-bridge.css`)

Las **80** variables del archivo de tokens de v1 (carpeta CastelOmega del repositorio CastelOmega-ERP) apuntan a un token `--co-*`; la lista completa vive en `src/tokens/legacy-map.ts` y la valida `tests/legacy-bridge.test.ts` contra la instantánea `tests/fixtures/v1-tokens.css`. Cambios de comportamiento deliberados:

| v1 | v2 | Motivo |
|---|---|---|
| `--brand-text` | `--co-fg-link` | Prohibidos los enlaces rojos (§3.3). |
| `--black` (`#000000`) | `--co-gray-950` | Prohibido el negro puro (§3.1). |
| `--shadow-glow` | `--co-shadow-none` | Prohibido el halo rojo (§8.3). |
| `--icon-tile` (`64px`) | `--co-control-sm` (`28px`) | Prohibidas las teselas rojas de 64px (§9). |
| `--container` (`1280px`) | `--co-container-max` (`2200px`) | Layout fluido (§9). |
| `--radius-none` (`0`) | `--co-radius-sm` (`4px`) | Lo funcional pasa a micro-radio (§8.1). |
| `--data-1` (rojo de marca) | `--co-data-1` (azul acero) | El rojo en gráficos solo como `--co-data-highlight` (§6). |
| `--control-sm/md/lg` (`32/40/56px`) | `28/32/36px` | Alturas ERP (§8.2). |
| `--text-display-*`, `--text-heading-1/2` | `--co-text-page-title` | La escala de marketing no existe en el ERP. |
| `--font-body` (Mulish), `--font-mono` (sistema) | Inter, JetBrains Mono | §7. |

---

## 12. Componentes (Components) — Fase 2

Reglas normativas de los 40 componentes de `@ds` (`src/components/`). Valores y alturas salen de las secciones anteriores; aquí solo lo que no es un token.

### 12.1 Capas flotantes

- Todo lo flotante (`Dialog`, `Drawer`, `CommandPalette`, `Popover`, `DropdownMenu`, `ContextMenu`, `Select`, `Combobox`, `Tooltip`, `Toast`) va en Portal a `<body>` sobre `@base-ui/react`, apilado con `--co-z-*` (§10.4).
- La raíz de la app (`#root` o `[data-co-app]`) lleva `isolation: isolate` (`04-base.css`): ningún `z-index` del contenido puede tapar un portal.
- `Escape` cierra solo la capa superior activa: `Dialog`, `Drawer` y `CommandPalette` comparten una pila, estén o no anidados en el árbol de React. `active={false}` aparca la capa (oculta, sin foco atrapado, sin `Escape`) conservando su estado.
- Velo de una capa apilada sobre otra modal: ~62 % del alfa de `--co-scrim` (oscuro `0.68 → 0.42`, claro `0.45 → 0.28`) para no hundir la capa de debajo.

### 12.2 Controles y foco

- Foco: anillo exterior `2px solid var(--co-focus)` con `outline-offset: 2px`; el borde del control no cambia.
- Error de validación: borde `--co-danger-fg` pegado al control + icono + mensaje. Nunca se confunde con el foco.
- Botón deshabilitado siempre neutro (§3.4); `danger` es contorno, no relleno saturado, y siempre lleva verbo.
- `Input` y `Combobox` no tienen estado intermedio ni debounce: una ráfaga de escáner QR llega completa.

### 12.3 Navegación y estructura

- `TopBar`: `48px`, `tone="surface"` por defecto (superficie + borde `1px`, el indicador rojo de `2px` es el único acento); `tone="inverse"` (grafito, aspecto v1) solo como prop explícita.
- `Tabs`: `34px`, indicador rojo de `2px`, etiquetas en `nowrap` con scroll horizontal propio (nunca parten en dos líneas a `390px`).
- `Card`: cabecera fina de `36–38px` con icono lineal de `15px`; la prop `icon` de v1 ya no pinta tesela roja.
- `Stepper`: path segmentado de `32px`, radio `6px` y borde `1px` `--co-border-subtle`, con segmentos iguales separados por filos de `1px`. Sin círculos ni números. Iconos Phosphor de `14px`:
  - *Completado*: `CheckCircle` en `--co-success-fg`, texto `--co-fg-secondary`, fondo `--co-success-bg` rebajado sobre `surface`.
  - *En curso*: icono `duotone`, texto `500` `--co-fg-primary`, fondo `--co-bg-elevated` e indicador inferior de `2px` en `--co-brand`. Con `status="blocked"` / `"error"` el indicador pasa a `--co-warning-fg` / `--co-danger-fg` y se añade un reloj / aviso de `12px`: el estado nunca depende solo del color.
  - *Pendiente*: icono `regular`, texto `--co-fg-muted`, fondo `--co-bg-subtle`.
  - `icon` es opcional: un paso v1 sin él muestra un rombo de `7px`, centrado en la misma caja de `14px`.
  - En contenedores `≤ 640px` se resume en `Paso 3/8 · Presupuesto` más una barra de tramos de `4px` (la lista completa sigue disponible para lectores de pantalla).

### 12.4 Datos

- `Table`: cada `<th>` ordenable escribe `aria-sort` (`ascending` · `descending` · `none`); columnas `align="right"` con `tabular-nums`; el `↕` inactivo va en `--co-fg-disabled` (claro) / `--co-fg-muted` (oscuro) y la columna ordenada en `--co-fg-primary`; fila seleccionada con indicador de `2px`.
- `Badge`: `soft` (con icono en tonos de estado), `outline` y `dot`. `tone="brand"` de v1 se pinta neutro reforzado: el rojo de marca no es un estado.
- `ProgressBar`: pista de `6px` en `--co-border-default` y relleno `--co-data-1`; los tonos de estado solo cuando el valor cruza un umbral. El valor va siempre escrito en `mono` y el umbral es una marca vertical de `2px` con texto accesible.
- `Timeline`: marcas de `24px` con icono de `14px` unidas por un hilo de `1px`; título, autor y hora en una línea y detalle debajo. El tono solo tiñe el icono. El orden lo decide quien la usa (en trazas de caso, lo último arriba).
- `KeyValueList`: valores que parten por cualquier punto y badges que envuelven, para columnas de `240–272px`.
- Importes y cifras con `formatNumber` (es-ES, millares siempre agrupados: `1.284,40 €`).

---

## 13. Patrones de consola (Patterns) — Fase 3

Composiciones de pantalla validadas en el Kitchen Sink (`kitchen-sink/pages/Demo*.tsx`). No son componentes publicados de `@ds`: el contrato son los 40 de §12.

### 13.1 Armazón

| Pieza | Medida | Regla |
|---|---|---|
| Sidebar | `208px` ↔ `52px` | Botón y atajo `[` (ignorado mientras se escribe). Ítem activo: icono `duotone` + indicador de `2px`. En `≤ 900px` pasa a `Drawer` izquierdo. |
| `WorkspaceBar` | `34px` | `<nav>` con lista de botones (`aria-current="page"`); nunca `role="tablist"`, porque cada pestaña lleva su propio botón de cierre. Admite casos de cualquier tipo y fichas (`CLI · …`, `REF · …`). La pestaña activa siempre queda a la vista. |
| Cabecera de expediente | `42px`, 1 línea | Eyebrow de serie, código en `page-title`, estados y `Volver`. No repite cliente ni referencia: viven en el inspector. |
| Inspector izquierdo | `256px` ↔ rail `40px` | Cliente con sus notas fijadas (máximo dos; el resto se cuenta), equipo, Ownership con cola y códigos anteriores, y aviso de crédito si el rol lo permite. |
| Panel derecho | `272px` ↔ rail `40px` | Abierto en `≥ 1680px`; por debajo, rail + `Drawer`. Solo `Siguiente acción` y `Relacionados`. |
| Contenedor | hasta `--co-container-max` | Nunca `1600px`. |

### 13.2 Editor de presupuesto

- Lo gobierna el ancho del **contenedor**, no el del viewport: `≥ 1040px` rejilla `minmax(680px, 1fr) 316px`; por debajo, `Pricing AI` pasa a barra resumen + `Drawer`.
- La tabla `Partidas` muestra siempre sus 7 columnas sin scroll horizontal. En contenedores `≤ 560px` cada partida se pliega en dos líneas con las cifras etiquetadas.
- Economía en vivo: barra de `52px` pegada (`sticky`) al pie de la tabla. El suelo de margen se comunica con icono + texto, nunca solo con color.
- `Emitir presupuesto` es el único primario de la vista; `Aplicar precio sugerido` es secundario. Mientras el Approval Gate bloquee, el primario queda deshabilitado en neutro (§3.4).

### 13.3 Vista de objetos

- Object Switcher de `38px`: `Tabs` con contadores tabulares; en escritorio entra sin scroll interno, en móvil hace scroll propio.
- Filas a `34px`, códigos en `--co-fg-link`, estados con `Badge variant="dot"`, importes en `mono` a la derecha.
- En `≤ 640px` quedan las columnas esenciales y los filtros se pliegan tras `Filtros (N)`.

### 13.4 Ciclos de caso y triaje

- El `Stepper` sigue al **tipo** de caso: sin categorizar (3 fases, `blocked` en `Triaje`), RMA (8), Oferta (6) y Soporte Técnico (5). Campo y Reclamación comparten el de RMA mientras negocio no defina el suyo.
- La barra de triaje es un `Alert` compacto bajo el `Stepper`, solo mientras el caso espera una decisión: vincular contacto, categorizar, transferir y, en Soporte, la salida. Un único primario: el paso que desbloquea el siguiente. Desaparece al decidir.
- La empresa sugerida por dominio se confirma siempre a mano. `+ Nueva empresa` está disponible aunque la búsqueda no coincida.
- Transferir exige cola destino y motivo; ambos quedan en `Actividad`.
- Categorizar o transformar es **el mismo caso**: cambia ciclo y código, el anterior pasa a `previousCodes` y se conservan emails, carpeta, muro y traza.
- Lo que nace en Soporte lleva el chip `Origen: Soporte · TEC-03 · 45 min` (`Badge` `outline` con candado) y un registro de soporte congelado, sobre `--co-bg-subtle` y sin controles.

### 13.5 Fichas 360° de cliente y de material

- El nombre del cliente y la referencia del equipo son enlaces de registro: `--co-fg-link` más `ArrowSquareOut` de `12px` al pasar el ratón o con foco (siempre visible en táctil). Abren su pestaña o la enfocan; el caso de origen no se cierra.
- Cliente, 6 pestañas: Resumen, Contactos, Datos de empresa, Casos, Presupuestos y Control y Facturación. Material, 5: Resumen técnico, Diagnóstico e IA, Casos y RMAs, Stock y Almacén, y Pricing y Facturación. Ninguna métrica económica fuera de la última.
- **Roles.** `Ver como` en la cabecera. Sin permiso económico la pestaña y las columnas de dinero **no existen**: no se muestran vacías, tapadas ni deshabilitadas. Lo que un rol ve pero no puede editar lleva candado y dice quién puede.
- Una misma cifra sale de un único origen: la facturación del listado, la de la ficha y la suma de su desglose coinciden (`tests/case-flow.test.ts`).
- Tablas a `34px` con facetas en `Select` y búsqueda instantánea. En `≤ 640px` quedan código, estado y el dato que decide.
- Todo dato de mercado lleva su antigüedad; por encima de 30 días, aviso.
- Contenedor `≥ 1100px`: principal + lateral de `316px`; por debajo, una columna.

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

## 3. Reglas duras de color — Opción A · Grafito Técnico (OKLCH)

1. **Prohibido** `#000000` puro en fondos y `#ffffff` puro en texto sobre modo oscuro.
2. **Regla del `< 3 %` de rojo CastelOmega (`H 25°`) por pantalla.** El rojo de marca queda reservado exclusivamente a:
   1. el isotipo;
   2. un único CTA primario por vista o diálogo;
   3. indicadores activos de `2px` (tab activa, ítem activo del sidebar, paso actual del stepper);
   4. el anillo `:focus-visible`.
3. **Prohibidos los enlaces rojos.** Códigos clicables (p. ej. `RMA-2026-0166`), teléfonos y emails usan `--co-fg-link` (azul acero técnico).
4. **Botón primario deshabilitado siempre en estilo neutro:** `--co-bg-subtle` de fondo, `--co-border-subtle` de borde, `--co-fg-disabled` de texto. Jamás rojo lavado ni rosado.
5. **`brand` ≠ `danger`.** `brand` vive en `H 25°`; `danger` vive en `H 18°` y **siempre** se acompaña de icono + verbo (nunca color solo).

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
| `--co-fg-muted` | `oklch(0.545 0.010 260)` |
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
| `--co-fg-secondary` | `oklch(0.735 0.008 260)` |
| `--co-fg-muted` | `oklch(0.585 0.008 260)` |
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

## 7. Tipografía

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
| `TopBar` | `48px` |
| `WorkspaceBar` | `34px` |
| `Stepper` | `26px` |
| `CardHeader` | `36–38px` |
| Controles | `sm 28px` · `md 32px` · `lg 36px` |
| Filas de tabla | `compact 34px` · `default 40px` |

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

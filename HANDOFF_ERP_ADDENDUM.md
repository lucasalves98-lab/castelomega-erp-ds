# HANDOFF_ERP_ADDENDUM — Cierre `@ds` v2 y Traspaso a `CastelOmega-ERP`

> **Estado de `castelomega-erp-ds`:** **CONGELADO en v2 (`main @ 7f8c4dd`)**. No añadir más lógica de negocio ni pantallas al *Kitchen Sink*. Todo desarrollo funcional continúa exclusivamente en `CastelOmega-ERP` (Stage 2/3).

---

## 1. Contrato final de `@ds` v2 (`main @ 7f8c4dd`)

* **Alcance cerrado:** **40 componentes** tipados (`tsc --noEmit` 0 errores, `790/790` tests en verde, `npm run build` 0 avisos, `40/40` auditoría Chromium en 4 viewports × 2 temas, preview portable `castelomega-ds-preview.zip` de `1.065 KiB`).
* **Activos oficiales integrados en local:** 5 logos PNG oficiales (horizontales originales `3136×547` + isotipo) y 10 `.woff2` de `Chakra Petch` (`300–700`, `latin`/`latin-ext`; `@fontsource/chakra-petch` retirado).
* **Primitivas nuevas o rediseñadas en Fase 3:**
  * `Stepper` (rediseñado): Path horizontal segmentado de `32 px` con iconos `@phosphor-icons/react` por fase (`icon?: IconName`, rombo centrado como fallback legacy, iconos explícitos para `blocked` y `error`, variante compacta móvil `≤ 640 px`).
  * `ProgressBar` (promovido a `@ds`).
  * `Timeline` (promovido a `@ds`).
  * *Fuera de `@ds`:* `Sidebar`, `WorkspaceBar` y `Object Switcher` son composiciones del *Kitchen Sink*; en `CastelOmega-ERP` conservan su lógica de dominio propia usando los tokens y primitivas `@ds`.
* **Requisito técnico obligatorio (`isolation: isolate`):** `04-base.css` aplica `isolation: isolate` en `#root` y `[data-co-app]`. Es imprescindible mantenerlo para que los portales de `@base-ui/react` montados en `document.body` nunca queden tapados por `z-index` internos del ERP.
* **Bundle (`@phosphor-icons/react` + `@base-ui/react`):** la preview pesa `~1.138 kB` de JS (`~317 kB` gzip). Ese total incluye el código de las vistas de demostración del *Kitchen Sink* además de los vendors, dominados por `@phosphor-icons/react` (`~448 kB`, por incluir 6 pesos por icono) y `@base-ui/react` (`~270 kB`). Al configurar Vite/Rolldown en `CastelOmega-ERP`, separar ambos en chunks de vendor dedicados y **no fragmentar `@base-ui/react` con `maxSize`** (rompe el build de producción; hallazgo empírico en producción durante la Fase 2).
* **Arnés `jsdom` recomendado en Stage 2:** `CastelOmega-ERP` no dispone actualmente de tests DOM (el render SSR de `@ds` v2 ya pasa). Antes o durante el enchufe, añadir un arnés ligero `jsdom` sobre las pantallas de mayor tráfico para validar en interacción real los adaptadores de eventos de `Select` (`onChange(e.target.value)`), `Checkbox`/`Switch` (`e.target.checked`), `Dialog` (pila `Escape` + `active`) y `Tabs`.
* **Diferencias Demo vs. Dominio real (no copiar simplificaciones del *Kitchen Sink*):**
  * Ofertas: usar `OF-2026-XXXX` (nunca `COM-2026-XXXX`).
  * Tasa de aceptación: unificar en un catálogo único de métricas alineado con `src/domain/analytics.ts`.
  * Tiempo de soporte: fichado con el cronómetro real del ERP (`TimeEntry`), nunca tecleado a mano.
  * Intervenciones de Campo (`WO-`): definir su propio ciclo de `Stepper` (sin paso «Expedición»).

---

## 2. Addendum de features de negocio prototipados (Stage 2/3 en `CastelOmega-ERP`)

Todos los patrones siguientes deben implementarse en `CastelOmega-ERP` con **persistencia real, RBAC aplicado en servidor/API** (ocultar pestañas en UI no protege el dato) y blindaje estricto **`INTERNAL_ONLY`** frente a clientes, PDFs y correos:

### 2.1 Triaje, Transferencia y `Stepper` dinámico por tipo de caso
* **Modelo de caso:** sustituir `hasRma` por `caseKind` + `originKind`, `previousCodes` y `supportRecord` de solo escritura inicial al derivar.
* **Barra operativa de triaje y transferencia:** categorización de casos entrantes sin clasificar y transferencia entre colas/departamentos con motivo obligatorio trazado en `handoffLog`.
* **Ciclos de `Stepper` por tipo:**
  * `Sin categorizar` (`Entrada → Triaje → Pendiente de tipo`).
  * `RMA` (8 fases: `Entrada → Revisión → Presupuesto → Seguimiento → Pedido → Taller / Compra → Expedición → Cierre`).
  * `Oferta` (6 fases: `Solicitud → Sourcing / Precio → Presupuesto → Seguimiento → Pedido / Compra → Expedición y Cierre`).
  * `Soporte Técnico` (5 fases, pre/post-venta sin cargo: `Recepción → Análisis técnico → Esperando cliente → Resolución / Derivación → Cierre`).
  * `Intervención de Campo` (ciclo específico sin «Expedición»).
* **Transformación *in-place* desde Soporte Técnico:** cerrar resuelto en remoto (causa/solución codificada + texto) o transformar el mismo caso en `RMA`, `Oferta` o `Campo` conservando `previousCodes`, `originKind: 'soporte_tecnico'`, `supportRecord` inmutable (técnico, minutos fichados, diagnóstico y resultado), hilo de correos y carpeta documental intactos.
* **Garantía en triaje:** disparar el aviso de garantía (`PY-C1`) al identificar el nº de serie en entrada/triaje, antes de llegar a presupuestación.

### 2.2 Ficha Cliente 360° (6 pestañas + RBAC real)
1. **`Resumen`:** perfil fiscal/comercial esencial, contexto industrial (sector, maquinaria, parque instalado, criticidad), pulso operativo y **notas internas (`INTERNAL_ONLY`) con flag `Fijar en expedientes`** propagadas en vivo a la mini-ficha de cualquier caso del cliente.
2. **`Contactos`:** directorio multi-planta (`Customer.contacts[]`) con rol de decisión y **Drawer de historial individual** (todos los casos, RMAs, soportes y presupuestos gestionados con esa persona + alta de caso directo).
3. **`Datos de empresa`:** ficha detallada con múltiples plantas/direcciones de entrega, clasificación, logística y semáforo de crédito; **edición condicional por rol** (solo lectura y sin datos de crédito para `Tecnico_Taller` / `Logistica_WMS`).
4. **`Casos`:** listado filtrable por `caseKind`, `originKind`, estado y contacto.
5. **`Presupuestos`:** listado filtrable por resultado (`Activos`, `Aceptados`, `Rechazados`, `Borradores`, `Vencidos`) registrando **motivo de rechazo** (ocultando importes/márgenes a roles sin permiso).
6. **`Control y Facturación` *(oculta en UI y API para `Tecnico_Taller` y `Logistica_WMS`)*:** facturación YTD/YoY, mix de negocio, margen neto real vs. previsto, tasa de aceptación, ticket medio, DSO, garantías/retrabajos, riesgo vivo/rappel y bloque **Retorno del soporte sin cargo** (horas fichadas vs. casos convertidos, facturación atribuida y tasa de conversión).

### 2.3 Ficha Material / Referencia 360° (5 pestañas + RBAC real)
1. **`Resumen técnico`:** identidad, ciclo de vida (`Activo` / `En cancelación` / `Descatalogado`), referencias sucesoras/compatibles, especificaciones, documentación técnica y pulso de disponibilidad.
2. **`Diagnóstico e IA` *(feed directo a Diagnosis AI, sin precios ni márgenes)*:** patrones de avería codificados (`%` y nº de casos), BOM típico de reparación con stock real en cajón de taller, horas medias reales fichadas, tasa de reparabilidad, retorno en garantía e informes D5 representativos.
3. **`Casos y RMAs`:** filtrado por tipo y búsqueda por **Nº de serie**, marcando reincidencias y unidades en garantía.
4. **`Stock y Almacén` (WMS):** unidades serializadas (`SN`, `QR`, ubicación, estado `Nuevo`/`RSE`/`PS`/`Reservado`, antigüedad), alertas de punto de reposición RSE e histórico completo de movimientos y salidas/ventas.
5. **`Pricing y Facturación` *(oculta en UI y API para `Tecnico_Taller` y `Logistica_WMS`; feed directo a Pricing AI)*:** volumen/facturación y mix por referencia, **banda de precios reales (`P25 / Mediana / P75 / P90`) separando aceptados vs. rechazados**, margen real y **radar de 5 portales/proveedores** con alerta de antigüedad del dato (p. ej. `> 30 días`) e índice de escasez.

### 2.4 Bloque futuro Stage 3 / Año 1 — Motor de Reports y Dashboards configurables
* Evolución de `objectViews`: una misma definición (`objeto`, columnas, filtros, orden, agrupación, visibilidad) renderizada como listado, informe agrupado o widget de dashboard usando exclusivamente primitivas `@ds` existentes (`DataToolbar`, `FilterChip`, `Stat`, `BarChart`, `LineChart`, `ProgressBar`, `Table`).
* Catálogo único de métricas con fórmula, unidad y permiso exigido; filtros de primer nivel por `originKind`, `caseKind`, resultado de `supportRecord`, departamento, cola, periodo y cliente; RBAC aplicado por métrica y fila; *drill-down* directo de cada cifra a sus casos y exportación CSV/Excel auditada.
* Implantación incremental: arrancar con **5 informes fijos prioritarios** antes de abrir el constructor libre.

---

## 3. Validación operativa pendiente (co-diseño externo)

* Las estructuras de **`Stock y Almacén (WMS)`** y **`Control y Facturación`** documentadas en este addendum son una **propuesta funcional abierta** pendiente de validación y co-diseño con los equipos de **Almacén** y **Contabilidad** antes de cerrar su persistencia definitiva en Stage 3.
* **Frontera legal y contable:** la contabilidad fiscal oficial, libros/asientos, facturación legal definitiva y el cumplimiento normativo **Verifactu** permanecen estrictamente en **software externo certificado**, fuera del alcance de `CastelOmega-ERP` (integración vía exportación/puente según Fase 6).

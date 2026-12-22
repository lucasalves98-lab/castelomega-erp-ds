import { useMemo, useState, type ReactNode } from 'react';
import {
  Alert, Badge, BarChart, Button, Card, Checkbox, Combobox, ContextMenu, DataToolbar, Dialog, Drawer, DropdownMenu, EmptyState,
  FilterChip, formatNumber, ICON_NAMES, Icon, IconButton, Input, KeyValueList, LineChart, Logo, Popover, ProgressBar, Radio, RadioGroup, SectionHead,
  SegmentedControl, Select, Skeleton, Sparkline, Stat, StatGrid, Stepper, Switch, Table, Tabs, Tag, Timeline, Tooltip, TopBar, V1_ICONS,
  useToast, type TableSort,
} from '@ds';
import { COMBO_ITEMS, MONTHS, PRIORITY_LABEL, RMA_ROWS, STATUS_LABEL, STATUS_TONE, eur, rmaColumns } from './catalog/data';
import { StressBench } from './catalog/StressBench';

export const CATALOG_SECTIONS = [
  { id: 'cat-acciones', label: 'Acciones' },
  { id: 'cat-formularios', label: 'Formularios' },
  { id: 'cat-flotantes', label: 'Capas flotantes' },
  { id: 'cat-navegacion', label: 'Estructura y navegación' },
  { id: 'cat-datos', label: 'Datos' },
  { id: 'cat-estados', label: 'Estados y feedback' },
  { id: 'cat-graficas', label: 'Gráficas' },
  { id: 'cat-iconos', label: 'Iconografía y logo' },
  { id: 'cat-estres', label: 'Banco de estrés' },
] as const;

function Demo({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? 'co-ks-demo co-ks-demo--wide' : 'co-ks-demo'}>
      <span className="co-ks-demo__label">{label}</span>
      <div className="co-ks-demo__body">{children}</div>
    </div>
  );
}

function Actions() {
  const [view, setView] = useState<'list' | 'board' | 'map'>('list');
  return (
    <Card id="cat-acciones" icon="sliders-horizontal" title="Acciones" eyebrow="Button · IconButton · SegmentedControl">
      <div className="co-ks-demos">
        <Demo label="Variantes (un único primario por vista)">
          <div className="co-ks-row">
            <Button icon="plus">Nuevo RMA</Button>
            <Button variant="secondary" icon="printer">
              Imprimir
            </Button>
            <Button variant="subtle" icon="copy">
              Duplicar
            </Button>
            <Button variant="ghost">Cancelar</Button>
            <Button variant="danger" icon="trash-2">
              Eliminar línea
            </Button>
          </div>
        </Demo>
        <Demo label="Alturas sm 28 · md 32 · lg 36">
          <div className="co-ks-row co-ks-row--end">
            <Button size="sm" variant="secondary" icon="download">
              Exportar
            </Button>
            <Button size="md" variant="secondary" icon="download">
              Exportar
            </Button>
            <Button size="lg" variant="secondary" icon="download" trailingIcon="chevron-down">
              Exportar
            </Button>
          </div>
        </Demo>
        <Demo label="Deshabilitado siempre neutro · cargando">
          <div className="co-ks-row">
            <Button disabled icon="send" data-testid="primary-disabled">
              Enviar presupuesto
            </Button>
            <Button variant="secondary" disabled>
              Secundario
            </Button>
            <Button loading>Guardando</Button>
            <Button variant="secondary" loading>
              Sincronizando
            </Button>
          </div>
        </Demo>
        <Demo label="IconButton (con tooltip portaled)">
          <div className="co-ks-row">
            <IconButton icon="pencil" label="Editar" tooltip />
            <IconButton icon="copy" label="Copiar código" variant="ghost" tooltip />
            <IconButton icon="ellipsis" label="Más acciones" variant="subtle" />
            <IconButton icon="star" label="Destacar" pressed tooltip />
            <IconButton icon="trash-2" label="Eliminar" variant="danger" size="sm" />
            <IconButton icon="refresh-cw" label="Recargar" round disabled />
          </div>
        </Demo>
        <Demo label="SegmentedControl">
          <div className="co-ks-row">
            <SegmentedControl
              label="Vista"
              value={view}
              onChange={setView}
              options={[
                { value: 'list', label: 'Lista', icon: 'list' },
                { value: 'board', label: 'Tablero', icon: 'kanban' },
                { value: 'map', label: 'Estantería', icon: 'warehouse' },
              ]}
            />
            <SegmentedControl
              label="Vista compacta"
              size="sm"
              iconOnly
              value={view}
              onChange={setView}
              options={[
                { value: 'list', label: 'Lista', icon: 'list' },
                { value: 'board', label: 'Tablero', icon: 'kanban' },
                { value: 'map', label: 'Estantería', icon: 'warehouse' },
              ]}
            />
          </div>
        </Demo>
      </div>
    </Card>
  );
}

function Forms() {
  const [serial, setSerial] = useState('');
  const [hours, setHours] = useState('3.5');
  const [dept, setDept] = useState('electronica');
  const [ref, setRef] = useState<string | null>('6SN1118-0DH21-0AA0');
  const [internal, setInternal] = useState(true);
  const [portal, setPortal] = useState(false);
  const [via, setVia] = useState('reparacion');
  const [mode, setMode] = useState('courier');
  return (
    <Card id="cat-formularios" icon="pencil" title="Formularios" eyebrow="Input · Select · Combobox · Checkbox · Radio · Switch">
      <div className="co-ks-demos">
        <Demo label="Foco (anillo exterior separado 2px) vs error (borde rojo + icono + mensaje)" wide>
          <div className="co-ks-form-grid">
            <Input label="Nº de serie" mono placeholder="Escanea o escribe" value={serial} onChange={(e) => setSerial(e.target.value)} hint="Admite ráfagas de escáner QR" icon="scan-barcode" />
            <Input label="Horas reales" type="number" suffix="h" value={hours} onChange={(e) => setHours(e.target.value)} />
            <Input label="PO formal del cliente" required error="Falta el PO escrito: sin él no se puede pasar a Y." defaultValue="" placeholder="PO-…" />
            <Input label="Importe" prefix="€" mono defaultValue={formatNumber(1284.4, 2)} disabled />
          </div>
        </Demo>
        <Demo label="Select (Base UI, Portal) y Combobox buscable" wide>
          <div className="co-ks-form-grid">
            <Select
              label="Departamento"
              value={dept}
              onChange={(e) => setDept(e.target.value)}
              options={[
                { value: 'electronica', label: 'SAT Electrónica' },
                { value: 'motores', label: 'Motores' },
                { value: 'madrid', label: 'Delegación Madrid' },
              ]}
            />
            <Select label="Prioridad" placeholder="Elige prioridad…" options={Object.values(PRIORITY_LABEL)} hint="Orden de la cola viva" />
            <Combobox label="Referencia de catálogo" mono items={COMBO_ITEMS} value={ref} onValueChange={(v) => setRef(v)} placeholder="Busca por referencia o familia" />
            <Select label="Rol que aprueba" size="sm" error="Selecciona un rol con permiso" options={['Resp_Departamento', 'Direccion']} placeholder="Selecciona…" />
          </div>
        </Demo>
        <Demo label="Checkbox · Radio · RadioGroup · Switch (Base UI)" wide>
          <div className="co-ks-form-grid">
            <div className="co-ks-stack-sm">
              <Checkbox label="Nota interna (no se envía al cliente)" checked={internal} onChange={(e) => setInternal(e.target.checked)} />
              <Checkbox label="Compra extracomunitaria" hint="Aduana 30 % sobre material" defaultChecked />
              <Checkbox label="Selección parcial" indeterminate />
              <Checkbox label="Bajo pedido" disabled />
            </div>
            <RadioGroup
              legend="Vía del expediente"
              name="via"
              value={via}
              onChange={setVia}
              options={[
                { value: 'reparacion', label: 'Reparación' },
                { value: 'intercambio_stock', label: 'Intercambio de stock', hint: 'Devolución en 12 días' },
                { value: 'garantia', label: 'Garantía' },
                { value: 'achatarrado', label: 'Achatarrado', disabled: true },
              ]}
            />
            <div className="co-ks-stack-sm">
              <span className="co-field__label">Transporte (Radio suelto, uso v1)</span>
              <Radio name="mode" value="courier" label="Courier del cliente" checked={mode === 'courier'} onChange={() => setMode('courier')} />
              <Radio name="mode" value="recoge" label="Recoge el cliente" checked={mode === 'recoge'} onChange={() => setMode('recoge')} />
            </div>
            <div className="co-ks-stack-sm">
              <Switch label="Visible en Portal Cliente" checked={portal} onChange={(e) => setPortal(e.target.checked)} />
              <Switch label="Recordatorios automáticos" defaultChecked />
              <Switch label="Bloqueado por rol" disabled />
            </div>
          </div>
        </Demo>
      </div>
    </Card>
  );
}

function Floating() {
  const [dialog, setDialog] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const toast = useToast();
  const [lastAction, setLastAction] = useState('—');
  const menuItems = [
    {
      type: 'group' as const,
      label: 'Expediente',
      items: [
        { label: 'Editar datos', icon: 'pencil', shortcut: ['E'], onSelect: () => setLastAction('Editar') },
        { label: 'Duplicar', icon: 'copy', shortcut: ['Ctrl', 'D'], onSelect: () => setLastAction('Duplicar') },
        { label: 'Mover a cola', icon: 'inbox', shortcut: ['M'], onSelect: () => setLastAction('Mover') },
      ],
    },
    { type: 'separator' as const },
    { type: 'checkbox' as const, label: 'Seguir expediente', checked: true, onCheckedChange: () => setLastAction('Seguir') },
    { label: 'Exportar PDF', icon: 'file-pdf', shortcut: ['Ctrl', 'P'], onSelect: () => setLastAction('PDF') },
    { type: 'separator' as const },
    { label: 'Archivar expediente', icon: 'trash-2', danger: true, onSelect: () => setLastAction('Archivar') },
  ];
  return (
    <Card id="cat-flotantes" icon="layers" title="Capas flotantes" eyebrow="Portal a document.body · --co-z-*">
      <div className="co-ks-demos">
        <Demo label="Dialog · Drawer">
          <div className="co-ks-row">
            <Button variant="secondary" icon="file-text" onClick={() => setDialog(true)}>
              Abrir Dialog
            </Button>
            <Button variant="secondary" icon="sidebar" onClick={() => setDrawer(true)}>
              Abrir Drawer
            </Button>
          </div>
          <Dialog
            open={dialog}
            onClose={() => setDialog(false)}
            eyebrow="RMA-2026-0166"
            title="Registrar PO del cliente"
            description="Crea el pedido de venta y pasa el expediente a Y."
            actions={
              <>
                <Button variant="ghost" onClick={() => setDialog(false)}>
                  Cancelar
                </Button>
                <Button icon="check" onClick={() => setDialog(false)}>
                  Registrar PO
                </Button>
              </>
            }
          >
            <div className="co-ks-stack-sm">
              <Input label="Nº de PO" mono placeholder="PO-…" />
              <Select label="Forma de pago" options={['Pago 13 · transferencia previa', 'Pago 34 · 30 días', 'Pago 57 · 60 días']} placeholder="Selecciona…" />
            </div>
          </Dialog>
          <Drawer open={drawer} onClose={() => setDrawer(false)} eyebrow="Utilidad" title="Pricing AI" description="Recalcula PV mínimo y margen neto real.">
            <KeyValueList
              items={[
                { label: 'Coste total', value: '412,60 €', mono: true, numeric: true },
                { label: 'PV mínimo', value: '736,79 €', mono: true, numeric: true },
                { label: 'Margen neto', value: <Badge tone="success">44,0 %</Badge> },
              ]}
            />
          </Drawer>
        </Demo>
        <Demo label="DropdownMenu · ContextMenu (atajos <kbd> a la derecha)">
          <div className="co-ks-row">
            <DropdownMenu
              label="Acciones del expediente"
              trigger={
                <Button variant="secondary" trailingIcon="chevron-down">
                  Acciones
                </Button>
              }
              items={menuItems}
            />
            <ContextMenu items={menuItems} label="Menú contextual" triggerClassName="co-ks-context">
              Clic derecho aquí
            </ContextMenu>
          </div>
          <p className="co-ks-note">Última acción: {lastAction}</p>
        </Demo>
        <Demo label="Popover · Tooltip · Toast">
          <div className="co-ks-row">
            <Popover
              title="Condiciones de oferta"
              closable
              trigger={
                <Button variant="secondary" icon="info">
                  Ver condiciones
                </Button>
              }
            >
              <KeyValueList
                layout="stacked"
                items={[
                  { label: 'Validez', value: '10 días naturales' },
                  { label: 'Devoluciones', value: 'No admitidas' },
                ]}
              />
            </Popover>
            <Tooltip content="Último contacto hace 3 días hábiles">
              <Button variant="ghost" icon="clock">
                Seguimiento
              </Button>
            </Tooltip>
            <Button variant="secondary" icon="bell" onClick={() => toast.add({ title: 'Presupuesto emitido', description: 'RMA-2026-0166 pasa a X.', tone: 'success' })}>
              Toast éxito
            </Button>
            <Button
              variant="secondary"
              icon="triangle-alert"
              onClick={() => toast.add({ title: 'Envío conjunto bloqueado (E64)', description: 'El RMA vinculado aún no está Preparado.', tone: 'warning' })}
            >
              Toast aviso
            </Button>
          </div>
        </Demo>
      </div>
    </Card>
  );
}

function Navigation() {
  const [tab, setTab] = useState('resumen');
  const tabItems = [
    { value: 'resumen', label: 'Resumen', icon: 'layout-grid' },
    { value: 'diagnostico', label: 'Diagnóstico técnico', count: 3 },
    { value: 'presupuesto', label: 'Presupuesto y economía' },
    { value: 'comunicaciones', label: 'Comunicaciones', count: 12 },
    { value: 'logistica', label: 'Logística y expedición' },
    { value: 'auditoria', label: 'Auditoría' },
  ];
  const nav = [
    { label: 'Colas', active: true },
    { label: 'Expedientes' },
    { label: 'WMS' },
    { label: 'Compras', menu: true },
    { label: 'Pricing AI' },
    { label: 'CRM' },
  ];
  const actions = (
    <>
      <Button size="sm" variant="secondary" icon="search" className="co-ks-hide-sm">
        Buscar <span className="co-kbd">
          <kbd>Ctrl</kbd>
          <kbd>K</kbd>
        </span>
      </Button>
      <IconButton icon="bell" label="Avisos" variant="ghost" size="sm" />
      <IconButton icon="user" label="Cuenta" variant="ghost" size="sm" />
    </>
  );
  const steps = [{ label: 'Recepción' }, { label: 'Diagnóstico' }, { label: 'Presupuesto', meta: 'Emitido 12/03' }, { label: 'Reparación' }, { label: 'Pruebas' }, { label: 'Envío' }];
  const iconSteps = steps.map((s, i) => ({ ...s, icon: ['inbox', 'file-search', 'calculator', 'wrench', 'gauge', 'truck'][i] }));
  return (
    <Card id="cat-navegacion" icon="sidebar" title="Estructura y navegación" eyebrow="TopBar · Tabs · Stepper · SectionHead · Card">
      <div className="co-ks-demos">
        <Demo label='TopBar tone="surface" (defecto ERP)' wide>
          <div className="co-ks-frame">
            <TopBar logo={<Logo height={22} />} product="Consola 360°" nav={nav} actions={actions} />
          </div>
        </Demo>
        <Demo label='TopBar tone="inverse" (prop explícita, aspecto v1)' wide>
          <div className="co-ks-frame">
            <TopBar logo={<Logo height={22} />} product="Consola 360°" nav={nav} actions={actions} tone="inverse" />
          </div>
        </Demo>
        <Demo label="Tabs underline (nowrap + scroll horizontal en móvil)" wide>
          <Tabs label="Secciones del expediente" value={tab} onChange={setTab} items={tabItems} />
        </Demo>
        <Demo label="Tabs segmented">
          <Tabs
            variant="segmented"
            label="Bandejas"
            items={[
              { value: 'hoy', label: 'Hoy', count: 8, content: <p className="co-ks-note">8 expedientes para hoy.</p> },
              { value: 'semana', label: 'Semana', count: 21, content: <p className="co-ks-note">21 esta semana.</p> },
              { value: 'bloq', label: 'Bloqueados', count: 2, content: <p className="co-ks-note">2 esperando al cliente.</p> },
            ]}
          />
        </Demo>
        <Demo label="Stepper 32px · con iconos / v1 sin iconos / en espera / incidencia / compacto" wide>
          <div className="co-ks-stack-sm">
            <Stepper steps={iconSteps} current={2} />
            <Stepper steps={steps} current={2} />
            <Stepper steps={iconSteps} current={3} status="blocked" />
            <Stepper steps={iconSteps} current={4} status="error" />
            <Stepper steps={iconSteps} current={2} size="compact" />
          </div>
        </Demo>
        <Demo label="Stepper vertical">
          <Stepper steps={iconSteps.slice(0, 4)} current={1} orientation="vertical" />
        </Demo>
        <Demo label="SectionHead page / section" wide>
          <div className="co-ks-stack-sm">
            <SectionHead
              level="page"
              eyebrow="SAT Electrónica"
              title="Colas vivas"
              lead="Expedientes ordenados por prioridad y SLA. Sustituye al Excel diario del RPA."
              actions={
                <>
                  <Button variant="secondary" icon="download">
                    Exportar
                  </Button>
                  <Button icon="plus">Nuevo RMA</Button>
                </>
              }
            />
            <SectionHead level="section" title="Partidas del presupuesto" lead="Se recalculan al cambiar horas o material." />
          </div>
        </Demo>
        <Demo label="Card · cabecera fina 36–38px (icon legacy absorbido sin tesela roja)" wide>
          <div className="co-ks-cards">
            <Card icon="wrench" title="Diagnóstico" eyebrow="Taller" actions={<IconButton icon="ellipsis" label="Más" variant="ghost" size="sm" />}>
              Fallo en etapa de potencia; sustituir IGBT y condensadores del bus DC.
            </Card>
            <Card icon="truck" title="Expedición" footer={<Button size="sm" variant="secondary" icon="printer">Imprimir etiqueta</Button>}>
              Courier del cliente · 2 bultos.
            </Card>
            <Card variant="raised" title="Card raised">
              Elevación sm/md según tema.
            </Card>
          </div>
        </Demo>
      </div>
    </Card>
  );
}

function Data() {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | null>('X');
  const [sort, setSort] = useState<TableSort | null>(null);
  const [selected, setSelected] = useState<string>('2');
  const rows = useMemo(
    () =>
      RMA_ROWS.filter((r) => (!statusFilter || r.status === statusFilter || statusFilter === 'all') && (`${r.code} ${r.customer} ${r.reference}`.toLowerCase().includes(query.toLowerCase()))),
    [query, statusFilter],
  );
  const columns = rmaColumns({
    status: (r) => <Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>,
    priority: (r) => (
      <Badge variant="dot" tone={r.priority === 1 ? 'danger' : r.priority === 2 ? 'warning' : 'neutral'}>
        {PRIORITY_LABEL[r.priority]}
      </Badge>
    ),
  });
  return (
    <Card id="cat-datos" icon="table" title="Datos" eyebrow="DataToolbar · FilterChip · Table · KeyValueList" flush>
      <div className="co-ks-data">
        <div className="co-ks-data__main">
          <DataToolbar
            search={{ value: query, onChange: setQuery, placeholder: 'Código, cliente o referencia' }}
            filters={
              <>
                <FilterChip label="Estado" value={statusFilter ? (STATUS_LABEL as Record<string, string>)[statusFilter] : undefined} onClear={() => setStatusFilter(null)} onClick={() => setStatusFilter('X')} />
                <FilterChip label="Prioridad" />
                <FilterChip label="Técnico" icon="user" />
              </>
            }
            summary={`${rows.length} de ${RMA_ROWS.length} expedientes`}
            actions={<IconButton icon="columns" label="Columnas" variant="ghost" size="sm" tooltip />}
          />
          <Table
            caption="Expedientes"
            columns={columns}
            rows={rows}
            sort={sort}
            onSortChange={setSort}
            selectedKey={selected}
            onRowClick={(r) => setSelected(r.id)}
            empty={<EmptyState size="compact" icon="filter-x" title="Ningún expediente con estos filtros" description="Quita un filtro o cambia la búsqueda." />}
          />
        </div>
        <aside className="co-ks-inspector" aria-label="Inspector (256px)">
          <span className="co-ks-demo__label">Inspector · columna de 256px</span>
          <KeyValueList
            items={[
              { label: 'Expediente', value: 'RMA-2026-0171', mono: true },
              { label: 'Estado', value: <><Badge tone="success">Aceptado</Badge><Badge variant="dot" tone="danger">Máquina parada</Badge><Badge tone="info">Envío conjunto</Badge></> },
              { label: 'Referencia', value: '6SL3120-1TE21-0AA3', mono: true },
              { label: 'Nº de serie', value: 'XAN905-001234-LONGSERIAL-0099', mono: true },
              { label: 'Ubicación WMS', value: '1A', mono: true },
              { label: 'Importe', value: eur(2410), mono: true, numeric: true },
              { label: 'Teléfono', value: <a href="tel:+34900000000">+34 900 000 000</a> },
            ]}
          />
        </aside>
      </div>
    </Card>
  );
}

function States() {
  return (
    <Card id="cat-estados" icon="activity" title="Estados y feedback" eyebrow="Badge · Tag · Alert · Stat · ProgressBar · Timeline · EmptyState · Skeleton">
      <div className="co-ks-demos">
        <Demo label="ProgressBar · parte de un total, con umbral opcional">
          <div className="co-ks-stack-sm">
            <ProgressBar label="Crédito dispuesto" value={12300} max={15000} valueText="12.300 € de 15.000 €" tone="warning" marker={{ value: 12000, label: 'Aviso al 80 %' }} note="Quedan 2.700 €" />
            <ProgressBar label="Etapa de disparo en cortocircuito" value={42} />
          </div>
        </Demo>
        <Demo label="Timeline · traza de un registro">
          <Timeline
            label="Traza de ejemplo"
            items={[
              { id: '1', icon: 'transfer', tone: 'info', title: 'Transferido a Comercial', actor: 'Admin SAT 01', when: '22/12 · 10:15', children: 'Motivo: el cliente pide precio de un equipo nuevo.' },
              { id: '2', icon: 'mail', title: 'Email entrante del cliente', when: '22/12 · 08:47' },
              { id: '3', icon: 'inbox', title: 'Expediente abierto', actor: 'Admin SAT 01', when: '21/12 · 09:40' },
            ]}
          />
        </Demo>
        <Demo label="Badge soft (con icono) · dot · outline · count">
          <div className="co-ks-stack-sm">
            <div className="co-ks-row">
              <Badge tone="success">Reparado</Badge>
              <Badge tone="warning">Pendiente cliente</Badge>
              <Badge tone="danger">Test KO</Badge>
              <Badge tone="info">En tránsito</Badge>
              <Badge>Borrador</Badge>
              <Badge tone="brand" icon={false}>
                Macro 224
              </Badge>
            </div>
            <div className="co-ks-row">
              <Badge variant="dot" tone="success">
                Operativo
              </Badge>
              <Badge variant="dot" tone="warning">
                SLA en riesgo
              </Badge>
              <Badge variant="dot" tone="danger">
                Máquina parada
              </Badge>
              <Badge dot tone="info">
                Sincronizando
              </Badge>
              <Badge variant="outline" tone="info" icon="lock">
                Solo interno
              </Badge>
              <Badge count={7} />
              <Badge count={128} tone="danger" />
            </div>
          </div>
        </Demo>
        <Demo label="Tag (estático · conmutable · eliminable)">
          <div className="co-ks-row">
            <Tag icon="cpu">SIMODRIVE 611</Tag>
            <Tag selected onClick={() => undefined}>
              FANUC
            </Tag>
            <Tag onClick={() => undefined}>LENZE</Tag>
            <Tag onRemove={() => undefined}>Taller externo</Tag>
          </div>
        </Demo>
        <Demo label="Alert compacta · acento izquierdo 2px" wide>
          <div className="co-ks-stack-sm">
            <Alert tone="info" title="Recordatorio programado">
              Se enviará el 2.º recordatorio en 5 días hábiles.
            </Alert>
            <Alert tone="success" title="Test de taller OK">
              Ya puedes emitir el albarán.
            </Alert>
            <Alert
              tone="warning"
              title="Envío conjunto pendiente (E64)"
              actions={
                <Button size="sm" variant="secondary" icon="route">
                  Ver RMA vinculado
                </Button>
              }
            >
              El transporte individual está bloqueado hasta que ambos RMAs estén Preparados.
            </Alert>
            <Alert tone="danger" title="No se puede crear el pedido" onDismiss={() => undefined}>
              Falta la aceptación escrita del cliente. Registra el PO para continuar.
            </Alert>
          </div>
        </Demo>
        <Demo label="Stat · StatGrid · variant inline" wide>
          <div className="co-ks-stack-sm">
            <StatGrid>
              <Stat label="RMAs abiertos" value="35" delta={{ value: '−12 %', direction: 'down', good: true }} note="Últimos 30 días · 412 expedientes" />
              <Stat label="Margen neto medio" value="41,8" unit="%" delta={{ value: '+2,1 pp', direction: 'up', good: true }} progress={72} />
              <Stat label="Plazo medio" value="6,4" unit="días" delta={{ value: '+0,8', direction: 'up', good: false }} note={<Sparkline values={[5.1, 5.4, 6.0, 5.8, 6.2, 6.4]} label="Plazo medio últimos 6 meses" />} />
            </StatGrid>
            <div className="co-ks-sticky-bar">
              <Stat variant="inline" label="Coste" value="412,60 €" />
              <Stat variant="inline" label="PV neto" value="736,79 €" />
              <Stat variant="inline" label="Margen" value="44,0 %" />
            </div>
          </div>
        </Demo>
        <Demo label="EmptyState · Skeleton">
          <div className="co-ks-stack-sm">
            <EmptyState
              icon="inbox"
              title="No hay expedientes en esta cola"
              description="Los nuevos RMAs aparecen aquí al registrarse en recepción."
              actions={
                <Button size="sm" variant="secondary" icon="plus">
                  Registrar entrada
                </Button>
              }
            />
            <Skeleton lines={3} />
            <div className="co-ks-row">
              <Skeleton variant="circle" />
              <Skeleton variant="rect" width={180} height={40} />
            </div>
          </div>
        </Demo>
      </div>
    </Card>
  );
}

function Charts() {
  return (
    <Card id="cat-graficas" icon="chart-column" title="Gráficas" eyebrow="ChartFrame · BarChart · LineChart · Sparkline">
      <div className="co-ks-charts">
        <BarChart
          title="Expedientes cerrados por mes"
          subtitle="Barra destacada en --co-data-highlight"
          data={MONTHS.slice(0, 8).map((m, i) => ({ label: m, value: [42, 51, 47, 63, 58, 71, 66, 74][i] ?? 0 }))}
          highlight="Jun"
          note="Fuente: ERP · 472 expedientes · enero–agosto 2026"
        />
        <BarChart
          title="Causas de rechazo"
          orientation="horizontal"
          categories={['Precio', 'Plazo', 'Irreparable', 'Sin respuesta']}
          series={[
            { name: 'Electrónica', values: [18, 9, 6, 12] },
            { name: 'Motores', values: [11, 7, 9, 5] },
          ]}
          note="Últimos 90 días"
        />
        <LineChart
          title="Margen neto real por departamento"
          labels={MONTHS}
          unit="%"
          decimals={1}
          series={[
            { name: 'Electrónica', values: [38, 39.5, 41, 40.2, 42.4, 43, 41.8, 44, 43.1, 45, 44.6, 46] },
            { name: 'Motores', values: [31, 32, 30.5, 33, 34.1, 33.8, 35, 36.2, 35.5, 37, 38.1, 37.6] },
            { name: 'Madrid', values: [28, 29.5, 30, 31.2, 30.8, 32, 33.5, 34, 33, 35.4, 36, 36.8] },
          ]}
          target={{ value: 40, label: 'Suelo de margen 40 %' }}
          note="Margen = (PV · (1 − comisión − rappel) − coste) / PV"
        />
      </div>
    </Card>
  );
}

function Iconography() {
  const v1 = Object.keys(V1_ICONS);
  const v2 = ICON_NAMES.filter((n) => !(n in V1_ICONS));
  return (
    <Card id="cat-iconos" icon="layout-grid" title="Iconografía y logo" eyebrow={`${v1.length} nombres v1 + ${v2.length} semánticos v2 · Phosphor`}>
      <div className="co-ks-demos">
        <Demo label="Logo · PNG oficiales (horizontal, apilado, isotipo y tono blanco)" wide>
          <div className="co-ks-row co-ks-row--logos">
            <Logo height={28} />
            <Logo variant="stacked" height={48} />
            <Logo variant="isotipo" height={28} />
            <span className="co-ks-inverse">
              <Logo height={24} tone="white" />
            </span>
          </div>
        </Demo>
        <Demo label="Pesos regular · duotone · fill · bold">
          <div className="co-ks-row">
            {(['regular', 'duotone', 'fill', 'bold'] as const).map((w) => (
              <span key={w} className="co-ks-icon-weight">
                <Icon name="wrench" size="lg" weight={w} />
                <code>{w}</code>
              </span>
            ))}
          </div>
        </Demo>
        <Demo label="Set v1 completo (Icon.names) — 100 % resuelto" wide>
          <ul className="co-ks-icons">
            {v1.map((n) => (
              <li key={n} title={n}>
                <Icon name={n} />
                <code>{n}</code>
              </li>
            ))}
          </ul>
        </Demo>
        <Demo label="Semánticos ERP v2" wide>
          <ul className="co-ks-icons">
            {v2.map((n) => (
              <li key={n} title={n}>
                <Icon name={n} />
                <code>{n}</code>
              </li>
            ))}
          </ul>
        </Demo>
      </div>
    </Card>
  );
}

/** Catálogo interactivo de los 40 componentes de @ds + banco de estrés de portales. */
export function ComponentsCatalog() {
  return (
    <>
      <header className="co-ks-pagehead">
        <h1 className="co-ks-pagehead__title">Catálogo de componentes</h1>
        <p className="co-ks-pagehead__text">
          Los 25 componentes drop-in de <code>@ds</code> y los 15 nuevos ERP v2 sobre <code>@base-ui/react</code> y <code>@phosphor-icons/react</code>.
          Tema y densidad se cambian arriba; todo lo flotante sale por Portal a <code>&lt;body&gt;</code>.
        </p>
      </header>
      <div className="co-ks-stack">
        <Actions />
        <Forms />
        <Floating />
        <Navigation />
        <Data />
        <States />
        <Charts />
        <Iconography />
        <Card id="cat-estres" icon="gauge" title="Banco de pruebas de estrés" eyebrow="Portales · pila de Escape · Ctrl+K · aria-sort">
          <StressBench />
        </Card>
      </div>
    </>
  );
}

import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Alert, Badge, Button, Card, Drawer, EmptyState, Icon, IconButton, Input, KeyValueList, Stat, StatGrid, Stepper, Table, Tabs, formatNumber,
  type IconName, type TabItem,
} from '@ds';
import { ACTIVITY, CASES, CASE_STEPS, DOCUMENTS, EMAILS, QUOTE_STEP, RELATED, SUPPLIER_OFFERS, WALL, type CaseRecord } from './demo/caseData';
import { CodeLink } from './demo/CodeLink';
import { useMediaQuery } from './demo/hooks';
import { RecordHead } from './demo/RecordHead';
import { RecordLink } from './demo/RecordLink';
import { CustomerTab, MaterialTab } from './demo/RecordTabs';
import { InboundNotice, InboundTab } from './demo/Triage';
import type { Workspace } from './demo/useWorkspace';
import { DemoQuotePricing } from './DemoQuotePricing';

const eur = (n: number, d = 2) => `${formatNumber(n, d)} €`;

type TabKey = 'resumen' | 'presupuesto' | 'proveedores' | 'emails' | 'muro' | 'carpeta' | 'actividad';

interface DemoCaseConsoleProps {
  workspace: Workspace;
  /** Vuelve al listado de objetos. */
  onBack: () => void;
}

/** Consola 360° apaisada: WorkspaceBar + un registro por pestaña (los visitados siguen montados). */
export function DemoCaseConsole({ workspace, onBack }: DemoCaseConsoleProps) {
  const { tabs, activeId, inbound, focus, openCase, openInbound, close } = workspace;
  const [visited, setVisited] = useState<readonly string[]>([]);
  if (activeId && !visited.includes(activeId)) setVisited([...visited, activeId]);

  // La pestaña activa siempre a la vista, también al abrirla desde un enlace.
  const scroller = useRef<HTMLElement>(null);
  useEffect(() => {
    const bar = scroller.current;
    const tab = bar?.querySelector<HTMLElement>('[data-active]');
    if (!bar || !tab) return;
    const [start, end] = [tab.offsetLeft, tab.offsetLeft + tab.offsetWidth];
    if (start < bar.scrollLeft) bar.scrollLeft = start;
    else if (end > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = end - bar.clientWidth;
    window.scrollTo({ top: 0 });
  }, [activeId]);

  return (
    <div className="co-demo-console">
      <div className="co-demo-workspace">
        <nav ref={scroller} aria-label="Registros abiertos">
          <ul>
            {tabs.map((t) => (
              <li key={t.id} data-active={t.id === activeId || undefined}>
                <button type="button" className="co-demo-workspace__tab" aria-current={t.id === activeId ? 'page' : undefined} onClick={() => focus(t.id)}>
                  {t.label}
                </button>
                <IconButton icon="x" size="sm" variant="ghost" label={`Cerrar ${t.label}`} className="co-demo-workspace__close" onClick={() => close(t.id)} />
              </li>
            ))}
          </ul>
        </nav>
        {inbound.linked ? null : <InboundNotice onOpen={openInbound} />}
      </div>
      {activeId === null ? (
        <EmptyState
          icon="folder-open"
          title="No hay expedientes abiertos"
          description="Abre uno desde el listado o recupera el último."
          actions={
            <>
              <Button variant="secondary" onClick={() => openCase({ code: CASES[0]!.code })}>
                Reabrir {CASES[0]!.code}
              </Button>
              <Button variant="ghost" onClick={onBack}>
                Ir al listado
              </Button>
            </>
          }
        />
      ) : null}
      {tabs
        .filter((t) => visited.includes(t.id) || t.id === activeId)
        .map((t) => {
          const active = t.id === activeId;
          switch (t.kind) {
            case 'case':
              return <CaseView key={t.id} record={t.record} active={active} onBack={onBack} workspace={workspace} />;
            case 'customer':
              return <CustomerTab key={t.id} name={t.name} active={active} workspace={workspace} opener={t.opener} onList={onBack} />;
            case 'material':
              return <MaterialTab key={t.id} reference={t.reference} active={active} workspace={workspace} opener={t.opener} onList={onBack} />;
            case 'inbound':
              return <InboundTab key={t.id} active={active} workspace={workspace} onBack={onBack} />;
          }
        })}
    </div>
  );
}

function nextAction(step: number, quote: string): { title: string; text: string; due: string; tab: TabKey; cta: string; icon: IconName } {
  if (step < QUOTE_STEP) return { title: 'Completar la revisión', text: 'Falta la foto de la placa para cerrar el informe D5.', due: 'Hoy · 17:00', tab: 'carpeta', cta: 'Abrir Carpeta', icon: 'file-search' };
  if (step === QUOTE_STEP) return { title: `Emitir ${quote}`, text: 'El cliente espera precio desde el 21/12 y tiene la línea 2 parada.', due: 'Hoy · 14:00', tab: 'presupuesto', cta: 'Abrir Presupuesto', icon: 'send' };
  if (step === QUOTE_STEP + 1) return { title: 'Confirmar respuesta', text: 'Llama al cliente si no contesta en 24 h y pide el PO por escrito.', due: 'Mañana · 10:00', tab: 'emails', cta: 'Abrir Emails', icon: 'phone' };
  if (step === 6) return { title: 'Preparar la expedición', text: 'Equipo reparado y probado. Falta la etiqueta de transporte.', due: 'Hoy · 16:30', tab: 'carpeta', cta: 'Abrir Carpeta', icon: 'truck' };
  if (step === 7) return { title: 'Expediente cerrado', text: 'No queda nada pendiente. La documentación sigue en la carpeta.', due: 'Sin vencimiento', tab: 'carpeta', cta: 'Abrir Carpeta', icon: 'folder' };
  return { title: 'Seguir la reparación', text: 'El taller ha recibido el material y tiene hueco en el banco 2.', due: '23/12 · 12:00', tab: 'actividad', cta: 'Abrir Actividad', icon: 'wrench' };
}

interface CaseViewProps {
  record: CaseRecord;
  active: boolean;
  onBack: () => void;
  workspace: Workspace;
}

function CaseView({ record, active, onBack, workspace }: CaseViewProps) {
  const wide = useMediaQuery('(min-width: 1680px)');
  const roomy = useMediaQuery('(min-width: 1200px)', true);
  const mobile = useMediaQuery('(max-width: 900px)');
  const [tab, setTab] = useState<TabKey>(record.step === QUOTE_STEP ? 'presupuesto' : 'resumen');
  const [issued, setIssued] = useState(false);
  // `null`: manda el ancho de pantalla hasta que el usuario decide.
  const [inspectorPref, setInspectorPref] = useState<boolean | null>(null);
  const [asidePref, setAsidePref] = useState<boolean | null>(null);
  const [drawer, setDrawer] = useState<'file' | 'next' | 'related' | null>(null);

  const step = issued ? QUOTE_STEP + 1 : record.step;
  const status = issued ? ({ label: 'Pend. respuesta', tone: 'info' } as const) : record.status;
  const inspectorOpen = inspectorPref ?? roomy;
  const asideOpen = wide && (asidePref ?? true);

  const goTab = (t: TabKey) => {
    setTab(t);
    setDrawer(null);
  };
  const openRelated = (code: string) => {
    setDrawer(null);
    if (code === record.quoteNumber) goTab('presupuesto');
    else if (code.startsWith('RFQ-')) goTab('proveedores');
    else if (code.startsWith('ALB-')) goTab('carpeta');
    else {
      // El histórico de 2025 no está en el listado: hereda equipo y cliente de este expediente.
      const past = RELATED.find((r) => r.code === code && r.kind === 'Mismo nº de serie');
      workspace.openCase({ code, ...(past ? { status: { label: past.status, tone: past.tone }, step: CASE_STEPS.length - 1, customer: record.customer, equipment: record.equipment } : {}) });
    }
  };

  const inspector = (
    <Inspector
      record={record}
      onCustomer={() => {
        setDrawer(null);
        workspace.openCustomer(record.customer.name);
      }}
      onMaterial={() => {
        setDrawer(null);
        workspace.openMaterial(record.equipment.reference);
      }}
    />
  );
  const next = <NextAction step={step} record={record} onGo={goTab} />;
  const related = <Related record={record} onOpen={openRelated} />;

  const items: (TabItem & { value: TabKey })[] = [
    { value: 'resumen', label: 'Resumen', content: <Summary record={record} step={step} /> },
    { value: 'presupuesto', label: 'Presupuesto', content: <DemoQuotePricing record={record} active={active && tab === 'presupuesto'} onIssued={() => setIssued(true)} /> },
    { value: 'proveedores', label: 'Proveedores', count: SUPPLIER_OFFERS.length, content: <Suppliers /> },
    { value: 'emails', label: 'Emails', count: EMAILS.length, content: <Emails record={record} /> },
    { value: 'muro', label: 'Muro', count: WALL.length, content: <Wall /> },
    { value: 'carpeta', label: 'Carpeta', count: DOCUMENTS.length, content: <Folder /> },
    { value: 'actividad', label: 'Actividad', content: <Activity record={record} /> },
  ];

  return (
    <article className="co-demo-case" hidden={!active} aria-label={`Expediente ${record.code}`}>
      <RecordHead eyebrow={record.series} title={record.code} onBack={onBack}>
        <Badge variant="dot" tone={status.tone}>
          {status.label}
        </Badge>
        <Badge tone={record.priority.tone} icon={record.priority.icon ?? false} title={record.priority.label} className="co-demo-case__priority">
          <span>{record.priority.label}</span>
        </Badge>
      </RecordHead>
      <div className="co-demo-case__stepper">
        <Stepper steps={CASE_STEPS} current={step} label="Ciclo del expediente" />
      </div>

      {mobile ? (
        <div className="co-demo-case__shortcuts" role="group" aria-label="Paneles del expediente">
          <Button variant="secondary" size="sm" icon="id-card" onClick={() => setDrawer('file')}>
            Ficha
          </Button>
          <Button variant="secondary" size="sm" icon="target" onClick={() => setDrawer('next')}>
            Siguiente acción
          </Button>
          <Button variant="secondary" size="sm" icon="layers" onClick={() => setDrawer('related')}>
            Relacionados
          </Button>
        </div>
      ) : null}

      <div className="co-demo-case__body" data-inspector={inspectorOpen ? 'open' : 'rail'} data-aside={asideOpen ? 'open' : 'rail'}>
        {mobile ? null : (
          <aside className="co-demo-inspector" aria-label="Ficha del expediente">
            {inspectorOpen ? (
              <>
                <IconButton
                  icon="chevron-left"
                  size="sm"
                  variant="ghost"
                  label="Plegar ficha"
                  className="co-demo-inspector__toggle"
                  aria-expanded
                  onClick={() => setInspectorPref(false)}
                />
                {inspector}
              </>
            ) : (
              <div className="co-demo-rail">
                <IconButton icon="id-card" size="sm" variant="ghost" label="Desplegar ficha" tooltip aria-expanded={false} onClick={() => setInspectorPref(true)} />
              </div>
            )}
          </aside>
        )}

        <section className="co-demo-center" aria-label="Contenido del expediente">
          <Tabs label="Secciones del expediente" value={tab} onChange={(v) => setTab(v as TabKey)} items={items} />
        </section>

        {mobile ? null : (
          <aside className="co-demo-aside" aria-label="Siguiente acción y relacionados">
            {asideOpen ? (
              <>
                <IconButton
                  icon="chevron-right"
                  size="sm"
                  variant="ghost"
                  label="Plegar panel derecho"
                  className="co-demo-inspector__toggle"
                  aria-expanded
                  onClick={() => setAsidePref(false)}
                />
                <PanelSection title="Siguiente acción">{next}</PanelSection>
                <PanelSection title="Relacionados">{related}</PanelSection>
              </>
            ) : (
              <div className="co-demo-rail">
                <IconButton icon="target" size="sm" variant="ghost" label="Siguiente acción" tooltip onClick={() => (wide ? setAsidePref(true) : setDrawer('next'))} />
                <IconButton icon="layers" size="sm" variant="ghost" label="Relacionados" tooltip onClick={() => (wide ? setAsidePref(true) : setDrawer('related'))} />
              </div>
            )}
          </aside>
        )}
      </div>

      <Drawer open={drawer === 'file'} active={active} onClose={() => setDrawer(null)} side="left" size="sm" title="Ficha del expediente">
        {inspector}
      </Drawer>
      <Drawer open={drawer === 'next'} active={active} onClose={() => setDrawer(null)} size="sm" title="Siguiente acción">
        {next}
      </Drawer>
      <Drawer open={drawer === 'related'} active={active} onClose={() => setDrawer(null)} size="sm" title="Relacionados">
        {related}
      </Drawer>
    </article>
  );
}

function PanelSection({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="co-demo-panel">
      <div className="co-demo-panel__head">
        <h2>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Inspector({ record, onCustomer, onMaterial }: { record: CaseRecord; onCustomer: () => void; onMaterial: () => void }) {
  const { customer, equipment, owners, credit } = record;
  const usage = credit.used / credit.limit;
  const tight = usage >= 0.8;
  return (
    <>
      <PanelSection title="Cliente">
        <p className="co-demo-panel__lead">
          <RecordLink hint="Abrir ficha de cliente" onOpen={onCustomer}>
            {customer.name}
          </RecordLink>
        </p>
        <Badge>{customer.tier}</Badge>
        <KeyValueList
          layout="stacked"
          className="co-demo-panel__kv"
          items={[
            { label: 'Contacto', value: customer.contact },
            { label: 'Teléfono', value: <a href={`tel:${customer.phone.replace(/\s/g, '')}`}>{customer.phone}</a> },
            { label: 'Email', value: <a href={`mailto:${customer.email}`}>{customer.email}</a> },
          ]}
        />
        {tight ? (
          <Alert tone="warning" title={`Crédito al ${formatNumber(usage * 100)} %`}>
            Quedan {eur(credit.limit - credit.used, 0)} de {eur(credit.limit, 0)}.
          </Alert>
        ) : null}
      </PanelSection>
      <PanelSection title="Equipo">
        <KeyValueList
          labelWidth="64px"
          items={[
            { label: 'Modelo', value: equipment.name },
            {
              label: 'Ref.',
              value: (
                <RecordLink mono hint="Abrir ficha de material" onOpen={onMaterial}>
                  {equipment.reference}
                </RecordLink>
              ),
            },
            { label: 'SN', value: equipment.serial, mono: true },
            { label: 'Ubicación', value: equipment.location, mono: true },
          ]}
        />
      </PanelSection>
      <PanelSection title="Ownership">
        <KeyValueList
          labelWidth="76px"
          items={[
            { label: 'Comercial', value: owners.commercial },
            { label: 'Técnico', value: owners.technician },
            { label: 'Admin', value: owners.admin },
            { label: 'Desde', value: owners.since },
            { label: 'SLA', value: <Badge variant="dot" tone={owners.tag.tone}>{owners.tag.label}</Badge> },
          ]}
        />
      </PanelSection>
    </>
  );
}

function NextAction({ step, record, onGo }: { step: number; record: CaseRecord; onGo: (t: TabKey) => void }) {
  const a = nextAction(step, record.quoteNumber);
  return (
    <div className="co-demo-next">
      <p className="co-demo-next__title">
        <Icon name={a.icon} size="md" weight="duotone" />
        {a.title}
      </p>
      <p className="co-demo-next__text">{a.text}</p>
      <p className="co-demo-next__due">
        <Icon name="clock" size="sm" /> {step === 7 ? a.due : `Vence: ${a.due}`}
      </p>
      <Button variant="secondary" size="sm" block trailingIcon="arrow-right" onClick={() => onGo(a.tab)}>
        {a.cta}
      </Button>
    </div>
  );
}

function Related({ record, onOpen }: { record: CaseRecord; onOpen: (code: string) => void }) {
  const items = RELATED.map((r) => (r.kind === 'Presupuesto' ? { ...r, code: record.quoteNumber } : r)).filter((r) => r.code !== record.code);
  return (
    <ul className="co-demo-related">
      {items.map((r) => (
        <li key={r.code}>
          <CodeLink onOpen={() => onOpen(r.code)}>{r.code}</CodeLink>
          <span className="co-demo-related__kind">{r.kind}</span>
          <Badge variant="dot" tone={r.tone}>
            {r.status}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

function Summary({ record, step }: { record: CaseRecord; step: number }) {
  return (
    <div className="co-demo-stack">
      <StatGrid>
        <Stat label="Días abierto" value={daysOpen(record)} note={`Desde el ${record.owners.since.slice(0, 10)}`} />
        <Stat label="Horas de taller" value={formatNumber(1.5, 1)} unit="h" note="Revisión en banco 2" />
        <Stat label="Coste acumulado" value={eur(87)} note="Solo revisión" />
        <Stat label="Etapa" value={`${step + 1}/${CASE_STEPS.length}`} note={CASE_STEPS[step]?.label} />
      </StatGrid>
      <Card title="Diagnóstico del taller" icon="wrench">
        <div className="co-demo-prose">
          <p>Dos drivers IGBT de puerta en cortocircuito y condensadores de bus al 60 % de su capacidad. La tarjeta de regulación responde y el resto de la etapa mide dentro de tolerancia.</p>
          <KeyValueList
            labelWidth="160px"
            items={[
              { label: 'Avería declarada', value: 'Fallo F29 al arrancar en carga' },
              { label: 'Reparable', value: <Badge tone="success">Sí, en taller propio</Badge> },
              { label: 'Horas estimadas', value: '5,5 h', mono: true },
              { label: 'Referencia', value: record.equipment.reference, mono: true },
            ]}
          />
        </div>
      </Card>
    </div>
  );
}

function Suppliers() {
  return (
    <Card title="Ofertas de proveedores" icon="globe" eyebrow="RFQ-2026-0093" flush>
      <Table
        caption="Ofertas de proveedores"
        density="compact"
        rows={SUPPLIER_OFFERS}
        columns={[
          { key: 'supplier', header: 'Proveedor' },
          { key: 'portal', header: 'Canal' },
          { key: 'condition', header: 'Condición' },
          { key: 'days', header: 'Días', align: 'right', sortable: true },
          { key: 'price', header: 'Precio + envío', align: 'right', mono: true, sortable: true, sortValue: (r) => r.price + r.shipping, render: (r) => eur(r.price + r.shipping) },
          { key: 'status', header: 'Estado', render: (r) => <Badge variant="dot" tone={r.tone}>{r.status}</Badge> },
        ]}
      />
    </Card>
  );
}

/** Los textos de ejemplo hablan del expediente principal: se adaptan al abierto. */
const localize = (text: string, record: CaseRecord): string =>
  text.replaceAll(CASES[0]!.customer.name, record.customer.name).replaceAll(CASES[0]!.quoteNumber, record.quoteNumber);

function daysOpen({ owners }: CaseRecord): number {
  const [d, m, y] = owners.since.slice(0, 10).split('/').map(Number);
  return Math.round((Date.UTC(2026, 11, 22) - Date.UTC(y!, m! - 1, d!)) / 86_400_000);
}

function Emails({ record }: { record: CaseRecord }) {
  return (
    <Card title="Emails del expediente" icon="mail" flush>
      <ul className="co-demo-list">
        {EMAILS.map((m) => (
          <li key={m.id}>
            <span className="co-demo-list__title">{m.subject}</span>
            <Badge variant="dot" tone={m.tone}>
              {m.status}
            </Badge>
            <span className="co-demo-list__meta">
              {localize(m.from, record)} · {m.when}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Wall() {
  const [notes, setNotes] = useState(WALL);
  const [text, setText] = useState('');
  const publish = () => {
    if (!text.trim()) return;
    setNotes((all) => [{ id: `n${all.length}`, who: 'Tú', when: 'Ahora', text: text.trim() }, ...all]);
    setText('');
  };
  return (
    <Card title="Muro" icon="note" eyebrow="Notas internas">
      <form
        className="co-demo-wall"
        onSubmit={(e) => {
          e.preventDefault();
          publish();
        }}
      >
        <Input aria-label="Nueva nota interna" placeholder="Escribe una nota para el equipo" value={text} onChange={(e) => setText(e.target.value)} fieldClassName="co-demo-wall__field" />
        <Button type="submit" variant="secondary" disabled={!text.trim()}>
          Publicar nota
        </Button>
      </form>
      <ul className="co-demo-list co-demo-list--notes">
        {notes.map((n) => (
          <li key={n.id}>
            <span className="co-demo-list__title">{n.who}</span>
            <span className="co-demo-list__meta">{n.when}</span>
            <p>{n.text}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Folder() {
  return (
    <Card title="Carpeta" icon="folder" flush>
      <Table
        caption="Documentos del expediente"
        density="compact"
        rows={DOCUMENTS}
        columns={[
          { key: 'name', header: 'Documento' },
          { key: 'kind', header: 'Origen' },
          { key: 'date', header: 'Fecha', align: 'right' },
          { key: 'size', header: 'Tamaño', align: 'right' },
        ]}
      />
    </Card>
  );
}

function Activity({ record }: { record: CaseRecord }) {
  return (
    <Card title="Actividad" icon="history" flush>
      <ol className="co-demo-list co-demo-list--log">
        {ACTIVITY.map((a) => (
          <li key={a.id}>
            <Icon name={a.icon} size="sm" />
            <span>{localize(a.text, record)}</span>
            <time className="co-demo-list__meta">{a.when}</time>
          </li>
        ))}
      </ol>
    </Card>
  );
}

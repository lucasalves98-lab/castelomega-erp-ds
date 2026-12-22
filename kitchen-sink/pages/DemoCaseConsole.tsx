import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert, Badge, Button, Drawer, EmptyState, Icon, IconButton, KeyValueList, Stepper, Tabs, formatNumber, type IconName, type TabItem } from '@ds';
import { creditLimit, pinnedNotes, type Account } from './demo/accounts';
import { CASES, QUOTE_STEP, RELATED, SUPPLIER_OFFERS, type CaseRecord } from './demo/caseData';
import { KINDS, originLabel, SUPPORT_EXIT_STEP } from './demo/caseFlow';
import { Activity, Emails, Folder, Summary, Suppliers, Wall } from './demo/CasePanels';
import { CodeLink } from './demo/CodeLink';
import { CustomerFile } from './demo/CustomerFile';
import { caseRow } from './demo/history';
import { useMediaQuery } from './demo/hooks';
import { MaterialFile } from './demo/MaterialFile';
import { RecordHead } from './demo/RecordHead';
import { RecordLink } from './demo/RecordLink';
import { RoleNotice } from './demo/RoleControl';
import { can } from './demo/roles';
import { CaseDialogs, TriageBar, type CaseLayer } from './demo/Triage';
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
  const { tabs, activeId, focus, openCase, openInbound, close } = workspace;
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
        {/* Aviso si el rol recorta lo que se ve; en las fichas ya manda su selector. */}
        {workspace.role !== 'Dirección' && tabs.find((t) => t.id === activeId)?.kind === 'case' ? <RoleNotice role={workspace.role} onRole={workspace.setRole} /> : null}
        {workspace.inboundPending ? (
          <Button variant="ghost" size="sm" icon="mail" className="co-demo-workspace__notice co-demo-workspace__notice--alert co-demo-iconize" onClick={openInbound}>
            Email sin vincular
          </Button>
        ) : null}
      </div>
      {activeId === null ? (
        <EmptyState
          icon="folder-open"
          title="No hay expedientes abiertos"
          description="Abre uno desde el listado o recupera el último."
          actions={
            <>
              <Button variant="secondary" onClick={() => openCase(CASES[0]!.code)}>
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
              return <CustomerFile key={t.id} name={t.name} active={active} workspace={workspace} opener={t.opener} onList={onBack} />;
            case 'material':
              return <MaterialFile key={t.id} reference={t.reference} active={active} workspace={workspace} opener={t.opener} onList={onBack} />;
          }
        })}
    </div>
  );
}

interface NextStep {
  title: string;
  text: string;
  due: string;
  icon: IconName;
  /** Pestaña que resuelve la acción; sin ella, la acción está en la barra de triaje. */
  tab?: TabKey;
  cta?: string;
}

function nextAction(record: CaseRecord, step: number): NextStep {
  const { kind, sender, quoteNumber, equipment } = record;
  const last = KINDS[kind].steps.length - 1;
  if (kind === 'sin_categorizar') {
    return sender
      ? { title: 'Identificar al remitente', text: 'Vincúlalo a su empresa para ver condiciones, notas e histórico.', due: 'Hoy · 13:00', icon: 'users', tab: 'emails', cta: 'Leer el email' }
      : { title: 'Decidir el tipo de caso', text: 'Hasta entonces no corre ningún plazo de taller ni de oferta.', due: 'Hoy · 13:00', icon: 'tag' };
  }
  if (step === last) return { title: 'Caso cerrado', text: 'No queda nada pendiente. La documentación sigue en la carpeta.', due: 'Sin vencimiento', icon: 'folder', tab: 'carpeta', cta: 'Abrir Carpeta' };
  if (kind === 'soporte_tecnico') {
    if (step === SUPPORT_EXIT_STEP) return { title: 'Cerrar o transformar', text: 'Si no se arregla en remoto, transforma el caso: el diagnóstico viaja con él.', due: 'Hoy · 17:00', icon: 'route', tab: 'resumen', cta: 'Ver el análisis' };
    if (step === 2) return { title: 'Esperar la prueba del cliente', text: 'Reclama la respuesta si no llega en 24 h.', due: 'Mañana · 10:00', icon: 'clock', tab: 'emails', cta: 'Abrir Emails' };
    return { title: 'Analizar el fallo', text: 'Revisa los adjuntos y pide al cliente la prueba que falte.', due: 'Hoy · 17:00', icon: 'file-search', tab: 'carpeta', cta: 'Abrir Carpeta' };
  }
  if (kind === 'oferta' && step < QUOTE_STEP) return { title: 'Buscar precio y plazo', text: 'Pide al menos tres respuestas antes de presupuestar.', due: 'Mañana · 12:00', icon: 'globe', tab: 'proveedores', cta: 'Abrir Proveedores' };
  if (step === 0) return { title: 'Recibir el equipo', text: equipment.reference ? `Envía al cliente la etiqueta para ${equipment.reference}.` : 'Pide al cliente la referencia y envíale la etiqueta.', due: 'Mañana · 10:00', icon: 'package', tab: 'emails', cta: 'Abrir Emails' };
  if (step === 1) return { title: 'Completar la revisión', text: 'Falta la foto de la placa para cerrar el informe D5.', due: 'Hoy · 17:00', icon: 'file-search', tab: 'carpeta', cta: 'Abrir Carpeta' };
  if (step === QUOTE_STEP) return { title: `Emitir ${quoteNumber}`, text: 'El cliente espera precio desde el 21/12 y tiene la línea 2 parada.', due: 'Hoy · 14:00', icon: 'send', tab: 'presupuesto', cta: 'Abrir Presupuesto' };
  if (step === QUOTE_STEP + 1) return { title: 'Confirmar respuesta', text: 'Llama al cliente si no contesta en 24 h y pide el PO por escrito.', due: 'Mañana · 10:00', icon: 'phone', tab: 'emails', cta: 'Abrir Emails' };
  if (step === 6) return { title: 'Preparar la expedición', text: 'Equipo reparado y probado. Falta la etiqueta de transporte.', due: 'Hoy · 16:30', icon: 'truck', tab: 'carpeta', cta: 'Abrir Carpeta' };
  return { title: 'Seguir la reparación', text: 'El taller ha recibido el material y tiene hueco en el banco 2.', due: '23/12 · 12:00', icon: 'wrench', tab: 'actividad', cta: 'Abrir Actividad' };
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
  const [tab, setTab] = useState<TabKey>(record.kind === 'sin_categorizar' ? 'emails' : record.kind !== 'soporte_tecnico' && record.step === QUOTE_STEP ? 'presupuesto' : 'resumen');
  const [issued, setIssued] = useState(false);
  // `null`: manda el ancho de pantalla hasta que el usuario decide.
  const [inspectorPref, setInspectorPref] = useState<boolean | null>(null);
  const [asidePref, setAsidePref] = useState<boolean | null>(null);
  const [drawer, setDrawer] = useState<'file' | 'next' | 'related' | null>(null);
  const [layer, setLayer] = useState<CaseLayer | null>(null);

  const step = issued ? QUOTE_STEP + 1 : record.step;
  const status = issued ? ({ label: 'Pend. respuesta', tone: 'info' } as const) : record.status;
  const inspectorOpen = inspectorPref ?? roomy;
  const asideOpen = wide && (asidePref ?? true);
  const finance = can(workspace.role, 'finance');
  const { kind } = record;
  const untyped = kind === 'sin_categorizar';
  const quoting = finance && !untyped && kind !== 'soporte_tecnico';

  const goTab = (t: TabKey) => {
    setTab(t);
    setDrawer(null);
  };
  const openRelated = (code: string) => {
    setDrawer(null);
    if (code === record.quoteNumber) goTab('presupuesto');
    else if (code.startsWith('RFQ-')) goTab('proveedores');
    else if (code.startsWith('ALB-')) goTab('carpeta');
    else workspace.openCase(code);
  };

  const seen = caseRow(record.code);
  const repeated = seen?.repeat && seen.open ? seen : null;

  const inspector = (
    <Inspector
      record={record}
      account={record.customer.name ? workspace.account(record.customer.name) : null}
      finance={finance}
      onTransfer={() => {
        setDrawer(null);
        setLayer({ type: 'transfer' });
      }}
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
    ...(untyped ? [] : [{ value: 'resumen' as const, label: 'Resumen', content: <Summary record={record} step={step} finance={finance} /> }]),
    ...(quoting
      ? [
          {
            value: 'presupuesto' as const,
            label: 'Presupuesto',
            // Sin número aún: el caso acaba de adoptar este ciclo.
            content: record.quoteNumber ? (
              <DemoQuotePricing record={record} active={active && tab === 'presupuesto'} onIssued={() => setIssued(true)} />
            ) : (
              <EmptyState icon="calculator" title="Sin presupuesto todavía" description={kind === 'oferta' ? 'Se crea al elegir proveedor y precio.' : 'Se crea al cerrar la revisión del equipo.'} />
            ),
          },
          { value: 'proveedores' as const, label: 'Proveedores', count: record.lines.length ? SUPPLIER_OFFERS.length : 0, content: <Suppliers record={record} /> },
        ]
      : []),
    { value: 'emails', label: 'Emails', count: record.emails.length, content: <Emails emails={record.emails} /> },
    { value: 'muro', label: 'Muro', count: record.wall.length, content: <Wall record={record} /> },
    { value: 'carpeta', label: 'Carpeta', count: record.documents.length, content: <Folder documents={record.documents} /> },
    { value: 'actividad', label: 'Actividad', content: <Activity record={record} /> },
  ];
  // Al cambiar de ciclo o de rol, la pestaña puede dejar de existir.
  if (!items.some((i) => i.value === tab)) setTab(items[0]!.value);

  return (
    <article className="co-demo-case" hidden={!active} aria-label={`Expediente ${record.code}`}>
      <RecordHead eyebrow={kind === 'rma' ? 'Serie 8' : `Cola ${record.queue}`} title={record.code} onBack={onBack}>
        <Badge variant="dot" tone={status.tone}>
          {status.label}
        </Badge>
        {kind !== 'rma' || record.previousCodes.length > 0 ? (
          <Badge icon="tag" variant={untyped ? 'outline' : 'soft'} className="co-demo-case__extra" data-testid="case-category">
            {untyped ? 'Sin categoría' : KINDS[kind].label}
          </Badge>
        ) : null}
        {record.priority.icon ? (
          <Badge tone={record.priority.tone} icon={record.priority.icon} title={record.priority.label} className="co-demo-case__priority">
            <span>{record.priority.label}</span>
          </Badge>
        ) : null}
        {repeated ? (
          <Badge tone={repeated.warranty ? 'warning' : 'info'} icon="history" className="co-demo-case__extra" title="El mismo nº de serie ya entró antes">
            {repeated.warranty ? 'Posible garantía' : 'Reincidente'}
          </Badge>
        ) : null}
        {record.originKind && record.supportRecord ? (
          <Badge icon="lock" variant="outline" className="co-demo-case__extra" data-testid="case-origin" title="Origen inmutable: detalle en Actividad">
            {originLabel(record.supportRecord)}
          </Badge>
        ) : null}
      </RecordHead>
      <div className="co-demo-case__stepper">
        <Stepper steps={KINDS[kind].steps} current={step} status={untyped || status.label === 'Esperando cliente' ? 'blocked' : 'active'} label="Ciclo del caso" />
        <TriageBar record={record} workspace={workspace} onLayer={setLayer} />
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
      <CaseDialogs layer={layer} active={active} record={record} workspace={workspace} onClose={() => setLayer(null)} onExit={() => setTab('actividad')} />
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

interface InspectorProps {
  record: CaseRecord;
  /** `null` mientras el remitente no esté vinculado a una empresa. */
  account: Account | null;
  finance: boolean;
  onCustomer: () => void;
  onMaterial: () => void;
  onTransfer: () => void;
}

function Inspector({ record, account, finance, onCustomer, onMaterial, onTransfer }: InspectorProps) {
  const { customer, equipment, owners, sender } = record;
  const limit = account ? creditLimit(account) : 0;
  const usage = account && limit > 0 ? account.creditUsed / limit : 0;
  const pinned = account ? pinnedNotes(account) : [];
  return (
    <>
      <PanelSection title="Cliente">
        {account ? (
          <>
            <p className="co-demo-panel__lead">
              <RecordLink hint="Abrir ficha de cliente" onOpen={onCustomer}>
                {customer.name}
              </RecordLink>
            </p>
            <Badge>{account.data['tier']}</Badge>
          </>
        ) : (
          <Badge variant="dot" tone="warning">
            Sin vincular
          </Badge>
        )}
        {pinned.slice(0, 2).map((n) => (
          <Alert key={n.id} tone={n.tone} icon="pin" className="co-demo-pinned">
            {n.text}
          </Alert>
        ))}
        {pinned.length > 2 ? <p className="co-demo-panel__more">Y {pinned.length - 2} más en la ficha del cliente</p> : null}
        <KeyValueList
          layout="stacked"
          className="co-demo-panel__kv"
          items={
            sender
              ? [{ label: 'Email', value: sender.email }]
              : [
                  { label: 'Contacto', value: customer.contact },
                  ...(customer.phone ? [{ label: 'Teléfono', value: <a href={`tel:${customer.phone.replace(/\s/g, '')}`}>{customer.phone}</a> }] : []),
                  { label: 'Email', value: <a href={`mailto:${customer.email}`}>{customer.email}</a> },
                ]
          }
        />
        {finance && account && usage >= 0.8 ? (
          <Alert tone="warning" title={`Crédito al ${formatNumber(usage * 100)} %`}>
            Quedan {eur(Math.max(0, limit - account.creditUsed), 0)} de {eur(limit, 0)}.
          </Alert>
        ) : null}
      </PanelSection>
      <PanelSection title="Equipo">
        {equipment.reference ? (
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
              ...(equipment.serial ? [{ label: 'SN', value: equipment.serial, mono: true }] : []),
              ...(equipment.location ? [{ label: 'Ubicación', value: equipment.location, mono: true }] : []),
            ]}
          />
        ) : (
          <p className="co-demo-panel__more">Sin equipo identificado</p>
        )}
      </PanelSection>
      <PanelSection title="Ownership">
        <KeyValueList
          labelWidth="76px"
          items={[
            { label: 'Cola', value: record.queue },
            { label: 'Comercial', value: owners.commercial },
            { label: 'Técnico', value: owners.technician },
            { label: 'Admin', value: owners.admin },
            { label: 'Desde', value: owners.since },
            { label: 'SLA', value: <Badge variant="dot" tone={owners.tag.tone}>{owners.tag.label}</Badge> },
            ...(record.previousCodes.length ? [{ label: 'Antes', value: record.previousCodes.join(', '), mono: true }] : []),
          ]}
        />
        <Button variant="secondary" size="sm" icon="transfer" onClick={onTransfer}>
          Transferir a otra cola
        </Button>
      </PanelSection>
    </>
  );
}

function NextAction({ step, record, onGo }: { step: number; record: CaseRecord; onGo: (t: TabKey) => void }) {
  const a = nextAction(record, step);
  const { tab } = a;
  return (
    <div className="co-demo-next">
      <p className="co-demo-next__title">
        <Icon name={a.icon} size="md" weight="duotone" />
        {a.title}
      </p>
      <p className="co-demo-next__text">{a.text}</p>
      <p className="co-demo-next__due">
        <Icon name="clock" size="sm" /> {a.due === 'Sin vencimiento' ? a.due : `Vence: ${a.due}`}
      </p>
      {tab ? (
        <Button variant="secondary" size="sm" block trailingIcon="arrow-right" onClick={() => onGo(tab)}>
          {a.cta}
        </Button>
      ) : null}
    </div>
  );
}

function Related({ record, onOpen }: { record: CaseRecord; onOpen: (code: string) => void }) {
  // Los documentos de ejemplo son de los expedientes con presupuesto; el resto solo enlaza lo suyo.
  const known = CASES.some((c) => c.id === record.id);
  const items = known
    ? RELATED.map((r) => (r.kind === 'Presupuesto' ? { ...r, code: record.quoteNumber } : r)).filter((r) => r.code !== record.code)
    : record.quoteNumber
      ? [{ code: record.quoteNumber, kind: 'Presupuesto', status: record.status.label, tone: record.status.tone }]
      : [];
  if (!items.length) return <p className="co-demo-panel__more">Aún no hay documentos vinculados a este caso.</p>;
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

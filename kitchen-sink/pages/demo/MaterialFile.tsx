/** Ficha Material / Referencia 360°: cinco pestañas que alimentan Pricing AI, Diagnosis AI y WMS. */
import { useMemo } from 'react';
import { Alert, Badge, BarChart, Card, EmptyState, KeyValueList, ProgressBar, Stat, StatGrid, Table, formatNumber, type TabItem } from '@ds';
import { CodeLink } from './CodeLink';
import { amount, caseColumns, caseFacets, FilterTable, SerialCell, type Facet } from './FilterTable';
import { dateEs, daysSince, MONTHS, type CaseRow } from './history';
import { useMediaQuery } from './hooks';
import { LIFECYCLE_TONE, materialProfile, MOVEMENT_TYPES, UNIT_LABEL, UNIT_STATES, UNIT_TONE, type Band, type MarketOffer, type MaterialProfile, type Movement, type Part, type Unit } from './materials';
import { RecordFile, type FileProps } from './RecordHead';
import { RecordLink } from './RecordLink';
import { can } from './roles';
import type { Workspace } from './useWorkspace';

const pct = (n: number | null, d = 0) => (n === null ? '—' : formatNumber(n * 100, d));

interface PaneProps {
  m: MaterialProfile;
  finance: boolean;
  workspace: Workspace;
}

export function MaterialFile({ reference, ...file }: FileProps & { reference: string }) {
  const { workspace } = file;
  const m = useMemo(() => materialProfile(reference, workspace.ledger), [reference, workspace.ledger]);
  const finance = can(workspace.role, 'finance');
  const pane: PaneProps = { m, finance, workspace };
  const tabs: TabItem[] = [
    { value: 'overview', label: 'Resumen técnico', content: <Overview {...pane} /> },
    { value: 'diagnosis', label: 'Diagnóstico e IA', content: <Diagnosis {...pane} /> },
    { value: 'cases', label: 'Casos y RMAs', count: m.rows.length, content: <Cases {...pane} /> },
    { value: 'stock', label: 'Stock y Almacén', count: m.units.length, content: <Stock {...pane} /> },
    ...(finance ? [{ value: 'pricing', label: 'Pricing y Facturación', content: <Pricing {...pane} /> }] : []),
  ];
  return (
    <RecordFile
      {...file}
      kind="Material"
      title={reference}
      tabs={tabs}
      badges={
        <>
          <Badge variant="dot" tone={LIFECYCLE_TONE[m.lifecycle]}>
            {m.lifecycle}
          </Badge>
          <Badge className="co-demo-case__extra">{m.family}</Badge>
        </>
      }
    />
  );
}

/** Existencias por estado: la misma lectura en Resumen y en Almacén. */
function Availability({ m }: { m: MaterialProfile }) {
  const low = m.count('RSE') < m.reorder;
  return (
    <>
      <StatGrid>
        <Stat label="Nuevos" value={m.count('Nuevo')} unit="uds." note="Para venta" />
        <Stat label="RSE disponibles" value={m.count('RSE')} unit="uds." note={`Reposición por debajo de ${m.reorder}`} />
        <Stat label="PS por reparar" value={m.count('PS')} unit="uds." note="Propiedad de CastelOmega" />
        <Stat label="Reservados" value={m.count('Reservado')} unit="uds." note="Con caso asignado" />
      </StatGrid>
      {low ? (
        <Alert tone="warning">
          <strong>Sin unidades para intercambio inmediato.</strong> {m.count('PS') ? `Hay ${m.count('PS')} PS por reparar: pasar una a banco repone el mínimo de ${m.reorder}.` : `El mínimo es ${m.reorder} y no hay PS que reparar: toca comprar.`}
        </Alert>
      ) : null}
    </>
  );
}

function Overview({ m, workspace }: PaneProps) {
  return (
    <div className="co-demo-record__grid">
      <div className="co-demo-record__main">
        <Availability m={m} />
        <Card title="Especificaciones" icon="cpu">
          <KeyValueList
            labelWidth="160px"
            items={[
              { label: 'Tensión', value: m.voltage },
              { label: 'Potencia', value: m.power },
              { label: 'Versión', value: m.version, mono: true },
              { label: 'Peso', value: m.weight },
              { label: 'Embalaje para portes', value: m.volume },
              { label: 'Banco de pruebas', value: m.bench },
            ]}
          />
        </Card>
        <Card title="Documentación técnica" icon="file-text" flush>
          <Table
            caption="Documentación técnica"
            density="compact"
            rows={m.documents}
            columns={[
              { key: 'name', header: 'Documento' },
              { key: 'kind', header: 'Tipo' },
              { key: 'size', header: 'Tamaño', align: 'right' },
            ]}
            empty={<EmptyState size="compact" icon="file-text" title="Sin documentación" description="Añade al menos el esquema de pruebas del banco." />}
          />
        </Card>
      </div>
      <div className="co-demo-record__side">
        <Card title="Identidad" icon="tag">
          <KeyValueList
            labelWidth="96px"
            items={[
              { label: 'Modelo', value: m.name },
              { label: 'Marca', value: m.brand },
              { label: 'Familia', value: m.family },
              { label: 'Tipo', value: m.type },
              { label: 'Ciclo de vida', value: <Badge variant="dot" tone={LIFECYCLE_TONE[m.lifecycle]}>{m.lifecycle}</Badge> },
            ]}
          />
        </Card>
        <Card title="Sucesoras y compatibles" icon="swap">
          {m.successors.length ? (
            <ul className="co-demo-related">
              {m.successors.map((s) => (
                <li key={s.reference}>
                  <RecordLink mono hint="Abrir ficha de material" onOpen={() => workspace.openMaterial(s.reference)}>
                    {s.reference}
                  </RecordLink>
                  <Badge>{s.relation}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="co-card__text">Ninguna registrada.</p>
          )}
        </Card>
      </div>
    </div>
  );
}

function Diagnosis({ m, finance, workspace }: PaneProps) {
  if (!m.failures.length) return <EmptyState icon="activity" title="Sin historial de averías" description="Diagnosis AI necesita al menos una revisión cerrada de esta referencia." />;
  const low = m.parts.filter((p) => p.drawer < p.min);
  return (
    <div className="co-demo-record__grid">
      <div className="co-demo-record__main">
        <StatGrid>
          <Stat label="Tasa de reparabilidad" value={pct(m.repairRate)} unit="%" note={`${m.diagnosed} equipos diagnosticados`} />
          <Stat label="Retorno en garantía" value={pct(m.returnRate)} unit="%" note={`${m.returned} de ${m.delivered} entregados`} />
          <Stat label="Horas reales por equipo" value={formatNumber(m.hours.diagnosis + m.hours.repair + m.hours.test, 1)} unit="h" note={`Diagnóstico ${formatNumber(m.hours.diagnosis, 1)} · reparación ${formatNumber(m.hours.repair, 1)} · pruebas ${formatNumber(m.hours.test, 1)}`} />
        </StatGrid>
        <Card title="Patrones de avería" icon="activity" eyebrow="Alimenta Diagnosis AI">
          <div className="co-demo-stack">
            {m.failures.map((f) => (
              <ProgressBar key={f.code} label={`${f.code} · ${f.label}`} value={f.share * 100} valueText={`${pct(f.share)} % · ${f.cases} ${f.cases === 1 ? 'caso' : 'casos'}`} />
            ))}
          </div>
        </Card>
        <Card title="Componentes habituales" icon="boxes" eyebrow="BOM típico" flush>
          <FilterTable<Part>
            caption="Componentes habituales de reparación"
            rows={m.parts}
            columns={[
              { key: 'code', header: 'Código', mono: true },
              { key: 'label', header: 'Componente' },
              { key: 'quantity', header: 'Por equipo', align: 'right', wide: true },
              {
                key: 'drawer',
                header: 'En cajón',
                align: 'right',
                render: (p) => (
                  <span className="co-demo-tags co-demo-tags--end">
                    {p.drawer < p.min ? <Badge tone="warning">{p.drawer ? 'Bajo mínimo' : 'Agotado'}</Badge> : null}
                    {p.drawer}
                  </span>
                ),
              },
              { key: 'min', header: 'Mínimo', align: 'right', wide: true },
              ...(finance ? [{ key: 'cost', header: 'Coste u.', align: 'right' as const, mono: true, wide: true, render: (p: Part) => amount(p.cost) }] : []),
            ]}
            empty={{ title: 'Sin componentes', description: 'Se rellenan con los consumos de taller.' }}
          />
        </Card>
      </div>
      <div className="co-demo-record__side">
        {low.length ? (
          <Alert tone="warning" title="Falta material para reparar">
            {low.map((p) => p.label).join(', ')}.
          </Alert>
        ) : null}
        <Card title="Informes D5 representativos" icon="file-search">
          <ul className="co-demo-related">
            {m.reports.map((r) => (
              <li key={r.code}>
                <CodeLink onOpen={() => workspace.openCase(r.caseCode)}>{r.code}</CodeLink>
                <span className="co-demo-related__kind">{r.failure}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Qué lee Diagnosis AI" icon="lock">
          <p className="co-card__text">Averías, componentes consumidos, horas fichadas y soportes cerrados en remoto. Nunca precios ni márgenes.</p>
        </Card>
      </div>
    </div>
  );
}

const MATERIAL_KINDS: Facet<CaseRow> = { ...caseFacets.kind, options: caseFacets.kind.options.filter((o) => o.value !== 'reclamacion') };
const FLAGS: Facet<CaseRow> = { key: 'flag', label: 'Avisos', all: 'Con y sin avisos', options: [{ value: 'repeat', label: 'Reincidentes' }, { value: 'warranty', label: 'En garantía' }], match: (r, v) => (v === 'repeat' ? r.repeat : r.warranty) };

function Cases({ m, finance, workspace }: PaneProps) {
  const c = caseColumns(workspace.openCase);
  return (
    <FilterTable
      caption="Casos con esta referencia"
      rows={m.rows}
      columns={[
        c.code,
        { ...c.kind, wide: true },
        { key: 'serial', header: 'Nº de serie', wide: true, render: (r) => <SerialCell row={r} /> },
        { key: 'customer', header: 'Cliente', wide: true, render: (r) => <RecordLink hint="Abrir ficha de cliente" onOpen={() => workspace.openCustomer(r.customer)}>{r.customer}</RecordLink> },
        c.status,
        c.date,
        ...(finance ? [c.amount] : []),
      ]}
      facets={[MATERIAL_KINDS, caseFacets.open, FLAGS]}
      search={{ label: 'Nº de serie o código', text: (r) => `${r.serial} ${r.code} ${r.customer}` }}
      empty={{ title: 'Sin casos', description: 'Ningún cliente ha enviado aún esta referencia.' }}
    />
  );
}

const UNIT_FACET: Facet<Unit> = { key: 'state', label: 'Estado', all: 'Todos los estados', options: UNIT_STATES.map((s) => ({ value: s, label: UNIT_LABEL[s] })), match: (u, v) => u.state === v };
const MOVE_FACET: Facet<Movement> = { key: 'type', label: 'Tipo de movimiento', all: 'Todos los movimientos', options: MOVEMENT_TYPES.map((t) => ({ value: t, label: t })), match: (x, v) => x.type === v };

function Stock({ m, workspace }: PaneProps) {
  return (
    <div className="co-demo-record__main">
      <Availability m={m} />
      <Card title="Unidades serializadas" icon="qr-code" flush>
        <FilterTable<Unit>
          caption="Unidades serializadas"
          rows={m.units}
          columns={[
            { key: 'serial', header: 'Nº de serie', mono: true },
            { key: 'qr', header: 'QR', mono: true, wide: true },
            { key: 'location', header: 'Ubicación', mono: true },
            { key: 'state', header: 'Estado', render: (u) => <Badge variant="dot" tone={UNIT_TONE[u.state]}>{u.state}</Badge> },
            { key: 'since', header: 'Antigüedad', align: 'right', wide: true, render: (u) => `${daysSince(u.since)} días` },
            { key: 'caseCode', header: 'Caso', wide: true, render: (u) => (u.caseCode ? <CodeLink onOpen={() => workspace.openCase(u.caseCode!)}>{u.caseCode}</CodeLink> : '—') },
          ]}
          facets={[UNIT_FACET]}
          empty={{ title: 'Sin unidades propias', description: 'Ni nuevas, ni RSE, ni por reparar.' }}
        />
      </Card>
      <Card title="Entradas, salidas y ventas" icon="transfer" flush>
        <div className="co-demo-movements">
          <FilterTable<Movement>
            caption="Movimientos de almacén"
            rows={m.movements}
            columns={[
              { key: 'date', header: 'Fecha', render: (x) => dateEs(x.date) },
              { key: 'type', header: 'Movimiento', render: (x) => <Badge>{x.type}</Badge> },
              { key: 'serial', header: 'Nº de serie', mono: true, wide: true, render: (x) => x.serial || '—' },
              { key: 'reason', header: 'Motivo', wide: true },
              { key: 'operator', header: 'Operario', wide: true },
              { key: 'document', header: 'Documento', render: (x) => (x.document === 'Inventario' ? x.document : <CodeLink onOpen={() => workspace.openCase(x.document)}>{x.document}</CodeLink>) },
            ]}
            facets={[MOVE_FACET]}
            search={{ label: 'Nº de serie o documento', text: (x) => `${x.serial} ${x.document}` }}
            empty={{ title: 'Sin movimientos', description: 'El primero será la recepción de una unidad.' }}
          />
        </div>
      </Card>
    </div>
  );
}

function Pricing({ m }: PaneProps) {
  const mobile = useMediaQuery('(max-width: 640px)');
  const { accepted, rejected } = m.band;
  if (!accepted) return <EmptyState icon="calculator" title="Sin precios propios" description="Pricing AI usará el mercado hasta que se acepte el primer presupuesto." />;
  const bands: (Band & { id: string; label: string })[] = [{ id: 'yes', label: 'Aceptados', ...accepted }, ...(rejected ? [{ id: 'no', label: 'Rechazados', ...rejected }] : [])];
  const freshest = Math.min(...m.market.map((o) => daysSince(o.seen)));
  const days = m.market.reduce((s, o) => s + o.days, 0) / m.market.length;
  return (
    <div className="co-demo-record__grid">
      <div className="co-demo-record__main">
        <StatGrid>
          <Stat label="Facturación 2026" value={amount(m.ytd, 0)} note={m.mix.map((x) => `${x.label} ${x.units}`).join(' · ')} />
          <Stat label="PVP medio de reparación" value={amount(m.pvp!, 0)} note={`Coste medio ${amount(m.cost!, 0)}`} />
          <Stat label="Margen neto real" value={pct(m.margin, 1)} unit="%" note="Suelo del 40 %" />
          <Stat label="Tasa de aceptación" value={pct(m.acceptance)} unit="%" note="Reparaciones con respuesta" />
        </StatGrid>
        <Card title="Banda de precios reales" icon="target" eyebrow="Entrada viva de Pricing AI" flush>
          <Table
            caption="Banda de precios reales de reparación"
            density="compact"
            rows={bands}
            columns={[
              { key: 'label', header: 'Presupuestos' },
              ...(mobile ? [] : [{ key: 'n', header: 'Nº', align: 'right' as const }]),
              ...(['p25', 'p50', 'p75', 'p90'] as const).map((k) => ({ key: k, header: k === 'p50' ? 'Mediana' : k.toUpperCase(), align: 'right' as const, mono: true, render: (r: Band) => formatNumber(r[k], 0) })),
            ]}
            footer="Euros sin IVA. Solo reparaciones: sin intercambios, suministros ni garantías."
          />
        </Card>
        <Card>
          <BarChart title="Volumen por mes" subtitle="Últimos 12 meses, presupuestos aceptados" categories={MONTHS} series={m.mix.map((x) => ({ name: x.label, values: x.months }))} unit="€" height={220} note={`Hasta el 22/12/2026 · ${m.mix.reduce((s, x) => s + x.units, 0)} unidades`} />
        </Card>
      </div>
      <div className="co-demo-record__side">
        <Card title="Mix de facturación" icon="chart-pie">
          <div className="co-demo-stack">
            {m.mix.map((x) => (
              <ProgressBar key={x.label} label={x.label} value={x.amount} max={m.ytd} valueText={`${amount(x.amount, 0)} · ${pct(m.ytd ? x.amount / m.ytd : 0)} %`} />
            ))}
          </div>
        </Card>
        <Card title="Radar de mercado" icon="globe" eyebrow="Precios de ejemplo">
          <div className="co-demo-stack">
            <ProgressBar label="Índice de escasez" value={m.scarcity} valueText={`${m.scarcity}/100`} tone={m.scarcity >= 70 ? 'warning' : 'neutral'} note={`Plazo medio ${formatNumber(days, 0)} días · último dato hace ${freshest} ${freshest === 1 ? 'día' : 'días'}`} />
            <ul className="co-demo-market" aria-label="Últimos precios vistos">
              {m.market.map((o) => (
                <Offer key={o.id} offer={o} />
              ))}
            </ul>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Offer({ offer: o }: { offer: MarketOffer }) {
  const age = daysSince(o.seen);
  return (
    <li>
      <span className="co-demo-market__source">{o.source}</span>
      <span className="co-mono">{amount(o.price)}</span>
      <span className="co-demo-list__meta">
        {o.condition} · {o.days} días
      </span>
      {age > 30 ? (
        <Badge tone="warning">Dato de hace {age} días</Badge>
      ) : (
        <span className="co-demo-list__meta">
          Hace {age} {age === 1 ? 'día' : 'días'}
        </span>
      )}
    </li>
  );
}

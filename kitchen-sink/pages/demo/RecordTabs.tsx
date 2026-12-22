import { Alert, Badge, Card, EmptyState, KeyValueList, Stat, StatGrid, Table, formatNumber, type TableColumn } from '@ds';
import { CodeLink } from './CodeLink';
import { customerProfile, historyOfCustomer, historyOfReference, materialProfile, type Contact, type HistoryRow } from './directory';
import { useMediaQuery } from './hooks';
import { stepOf } from './objectsData';
import { RecordHead } from './RecordHead';
import type { InboundCase, Workspace } from './useWorkspace';

const eur = (n: number, d = 2) => `${formatNumber(n, d)} €`;
const date = (iso: unknown) => String(iso).split('-').reverse().join('/');

interface RecordTabProps {
  active: boolean;
  workspace: Workspace;
  /** Pestaña de origen, si sigue abierta. */
  opener: string | null;
  onList: () => void;
}

/** Vuelve a la pestaña de origen sin cerrar la ficha; sin origen, al listado. */
function backProps({ workspace, opener, onList }: Omit<RecordTabProps, 'active'>) {
  const target = workspace.tabs.find((t) => t.id === opener);
  return target ? { back: `Volver a ${target.label}`, onBack: () => workspace.focus(target.id) } : { onBack: onList };
}

function useHistoryColumns(workspace: Workspace, last: TableColumn<HistoryRow>): TableColumn<HistoryRow>[] {
  const mobile = useMediaQuery('(max-width: 640px)');
  // El presupuesto se edita dentro de su expediente.
  const open = (r: HistoryRow) => workspace.openCase({ code: r.code });
  const columns: (TableColumn<HistoryRow> & { wide?: boolean })[] = [
    { key: 'code', header: 'Expediente', render: (r) => <CodeLink onOpen={() => open(r)}>{r.code}</CodeLink> },
    { key: 'quote', header: 'Presupuesto', wide: true, render: (r) => (r.quote ? <CodeLink onOpen={() => open(r)}>{r.quote}</CodeLink> : '—') },
    { ...last, wide: true },
    { key: 'status', header: 'Estado', render: (r) => <Badge variant="dot" tone={r.tone}>{r.status}</Badge> },
    { key: 'date', header: 'Entrada', align: 'right', wide: true, render: (r) => date(r['date']) },
    { key: 'amount', header: 'Importe', align: 'right', mono: true, render: (r) => eur(Number(r['amount'])) },
  ];
  return columns.filter((c) => !(mobile && c.wide)).map(({ wide: _, ...c }) => c);
}

function Contacts({ contacts }: { contacts: Contact[] }) {
  const mobile = useMediaQuery('(max-width: 640px)');
  const mail = (c: Contact) => <a href={`mailto:${c.email}`}>{c.email}</a>;
  const name = (c: Contact) => (
    <span className="co-demo-contact">
      {c.name}
      {c.isNew ? <Badge tone="info" icon={false}>Nuevo</Badge> : null}
    </span>
  );
  const columns: TableColumn<Contact>[] = mobile
    ? [
        {
          key: 'name',
          header: 'Contacto',
          render: (c) => (
            <span className="co-demo-objects__stack">
              {name(c)}
              <span>{[c.role, c.plant].filter(Boolean).join(' · ')}</span>
              {mail(c)}
              {c.phone ? <a href={`tel:${c.phone.replace(/\s/g, '')}`}>{c.phone}</a> : null}
            </span>
          ),
        },
      ]
    : [
        { key: 'name', header: 'Nombre', render: name },
        { key: 'role', header: 'Rol', render: (c) => c.role || '—' },
        { key: 'plant', header: 'Planta', render: (c) => c.plant || '—' },
        { key: 'email', header: 'Email', render: mail },
        { key: 'phone', header: 'Teléfono', render: (c) => (c.phone ? <a href={`tel:${c.phone.replace(/\s/g, '')}`}>{c.phone}</a> : '—') },
      ];
  return (
    <Card title="Contactos de la empresa" icon="users" flush actions={<Badge>{contacts.length}</Badge>}>
      <Table caption="Contactos de la empresa" density="compact" rows={contacts} columns={columns} empty={<EmptyState size="compact" icon="users" title="Sin contactos" description="Se añaden al vincular un email entrante." />} />
    </Card>
  );
}

/** Caso entrante ya vinculado a esta empresa: aparece en su histórico sin importe. */
const linkedCase = (inbound: InboundCase, name: string) => (inbound.linked?.company === name ? inbound : null);

export function CustomerTab({ name, ...props }: RecordTabProps & { name: string }) {
  const { workspace, active } = props;
  const profile = customerProfile(name);
  const rows = historyOfCustomer(name);
  const contacts = [...(workspace.added[name] ?? []), ...profile.contacts];
  const open = rows.filter((r) => r.scope === 'Abierto');
  const issued = rows.filter((r) => stepOf(r) > 2);
  const accepted = issued.filter((r) => stepOf(r) > 3);
  const pending = linkedCase(workspace.inbound, name);
  const { credit, fiscal } = profile;
  const usage = credit ? credit.used / credit.limit : 0;
  const columns = useHistoryColumns(workspace, { key: 'reference', header: 'Referencia', mono: true });

  return (
    <article className="co-demo-case" hidden={!active} aria-label={`Cliente ${name}`}>
      <RecordHead eyebrow="Cliente" title={name} {...backProps(props)}>
        <Badge variant="dot" tone={profile.status.tone}>
          {profile.status.label}
        </Badge>
        <Badge className="co-demo-case__extra">{profile.tier}</Badge>
      </RecordHead>
      <div className="co-demo-record">
        <div className="co-demo-record__grid">
          <div className="co-demo-record__main" data-density="compact">
            <StatGrid>
              <Stat label="Facturación 2026" value={eur(profile.billed, 0)} note="Todos los departamentos" />
              <Stat label="Expedientes abiertos" value={open.length} note={`${rows.length} en el último trimestre`} />
              <Stat label="En curso" value={eur(open.reduce((s, r) => s + Number(r['amount']), 0), 0)} note="Suma de expedientes abiertos" />
              <Stat label="Presupuestos aceptados" value={issued.length ? `${accepted.length}/${issued.length}` : '—'} note="Sobre los emitidos" />
            </StatGrid>
            <Contacts contacts={contacts} />
            <Card title="Histórico de expedientes y presupuestos" icon="history" flush>
              {pending ? (
                <p className="co-demo-record__pending">
                  <CodeLink onOpen={workspace.openInbound}>{pending.code}</CodeLink>
                  <span>{pending.subject}</span>
                  <Badge icon="tag">{pending.linked!.category}</Badge>
                </p>
              ) : null}
              <Table
                caption="Histórico de expedientes y presupuestos"
                density="compact"
                rows={rows}
                columns={columns}
                empty={<EmptyState size="compact" icon="history" title="Sin expedientes todavía" description="El primero aparecerá aquí al abrirlo." />}
              />
            </Card>
          </div>
          <div className="co-demo-record__side">
            <Card title="Perfil fiscal y comercial" icon="building-2">
              {fiscal ? (
                <KeyValueList
                  labelWidth="96px"
                  items={[
                    { label: 'Código', value: profile.code, mono: true },
                    { label: 'Razón social', value: fiscal.legalName },
                    { label: 'NIF', value: fiscal.taxId, mono: true },
                    { label: 'Dirección', value: fiscal.address },
                    { label: 'Tarifa', value: profile.tier },
                    { label: 'Comercial', value: fiscal.owner },
                  ]}
                />
              ) : (
                <Alert tone="info" title="Faltan los datos fiscales">
                  Administración debe completar el alta antes de emitir el primer presupuesto.
                </Alert>
              )}
            </Card>
            <Card title="Condiciones de crédito" icon="wallet">
              {credit && fiscal ? (
                <div className="co-demo-stack">
                  <Stat label="Crédito usado" value={formatNumber(usage * 100)} unit="%" progress={usage * 100} />
                  <KeyValueList
                    labelWidth="96px"
                    items={[
                      { label: 'Límite', value: eur(credit.limit, 0), mono: true },
                      { label: 'Dispuesto', value: eur(credit.used, 0), mono: true },
                      { label: 'Disponible', value: eur(credit.limit - credit.used, 0), mono: true },
                      { label: 'Forma de pago', value: fiscal.payment },
                    ]}
                  />
                  {usage >= 0.8 ? <Alert tone="warning">Por encima del 80 %: Administración revisa cada pedido nuevo.</Alert> : null}
                </div>
              ) : (
                <p className="co-card__text">Sin crédito asignado: solo pago anticipado.</p>
              )}
            </Card>
          </div>
        </div>
      </div>
    </article>
  );
}

export function MaterialTab({ reference, ...props }: RecordTabProps & { reference: string }) {
  const { workspace, active } = props;
  const m = materialProfile(reference);
  const rows = historyOfReference(reference);
  const usable = m.stock.filter((s) => s.use !== 'Solo piezas').reduce((n, s) => n + s.units, 0);
  const donors = m.stock.length ? m.stock.reduce((n, s) => n + s.units, 0) - usable : 0;
  const columns = useHistoryColumns(workspace, {
    key: 'customer',
    header: 'Cliente',
    render: (r) => (
      <a
        href="#abrir"
        className="co-demo-record-link"
        onClick={(e) => {
          e.preventDefault();
          workspace.openCustomer(String(r['customer']));
        }}
      >
        {r['customer']}
      </a>
    ),
  });

  return (
    <article className="co-demo-case" hidden={!active} aria-label={`Material ${reference}`}>
      <RecordHead eyebrow="Material" title={reference} {...backProps(props)}>
        <Badge variant="dot" tone={m.lifecycle.tone}>
          {m.lifecycle.label}
        </Badge>
        <Badge className="co-demo-case__extra">{m.family}</Badge>
      </RecordHead>
      <div className="co-demo-record">
        <div className="co-demo-record__grid">
          <div className="co-demo-record__main" data-density="compact">
            <StatGrid>
              <Stat label="Tasa de reparabilidad" value={m.repairRate ? formatNumber(m.repairRate * 100) : '—'} unit={m.repairRate ? '%' : undefined} progress={m.repairRate * 100} note="Equipos recibidos en 24 meses" />
              <Stat label="Banda de precio histórico" value={m.band ? `${formatNumber(m.band.low)}–${formatNumber(m.band.high)}` : '—'} unit={m.band ? '€' : undefined} note={m.band ? `P25–P75 de ${m.band.count} presupuestos emitidos` : 'Sin presupuestos emitidos'} />
              <Stat label="Stock WMS disponible" value={usable} unit="uds." note={donors ? `Más ${donors} donante para piezas` : 'Sin donantes para piezas'} />
              <Stat label="Expedientes abiertos" value={rows.filter((r) => r.scope === 'Abierto').length} note={`${rows.length} en el último trimestre`} />
            </StatGrid>
            <Card title="Expedientes con esta referencia" icon="history" flush>
              <Table caption="Expedientes con esta referencia" density="compact" rows={rows} columns={columns} empty="Ningún expediente con esta referencia." />
            </Card>
          </div>
          <div className="co-demo-record__side">
            <Card title="Ficha técnica" icon="cpu">
              <KeyValueList
                labelWidth="96px"
                items={[
                  { label: 'Modelo', value: m.name },
                  { label: 'Fabricante', value: m.brand },
                  { label: 'Familia', value: m.family },
                  { label: 'Obsolescencia', value: <Badge variant="dot" tone={m.lifecycle.tone}>{m.lifecycle.label}</Badge> },
                  { label: 'Sustituto', value: m.successor },
                  { label: 'Peso', value: m.weight },
                ]}
              />
            </Card>
            <Card title="Stock WMS" icon="warehouse" flush>
              <Table
                caption="Stock WMS"
                density="compact"
                rows={m.stock}
                columns={[
                  { key: 'location', header: 'Ubicación', mono: true },
                  { key: 'condition', header: 'Condición' },
                  { key: 'use', header: 'Uso' },
                  { key: 'units', header: 'Uds.', align: 'right' },
                ]}
                empty="Sin unidades en el almacén."
              />
            </Card>
          </div>
        </div>
      </div>
    </article>
  );
}

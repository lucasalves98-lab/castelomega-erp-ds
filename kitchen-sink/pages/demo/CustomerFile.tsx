/** Ficha Cliente 360°: seis pestañas sobre el mismo registro, recortadas según el rol. */
import { useId, useMemo, useState, type FormEvent } from 'react';
import {
  Alert, Badge, BarChart, Button, Card, Dialog, Drawer, EmptyState, IconButton, Input, KeyValueList, ProgressBar, Select, Stat, StatGrid, Switch, formatNumber, useToast, type TabItem,
} from '@ds';
import { accountFinance, BLOCKS, creditLimit, LIGHT_TONE, type Account, type AccountNote, type Contact, type FieldBlock, type Plant } from './accounts';
import { KINDS, TYPED_KINDS } from './caseFlow';
import { CodeLink } from './CodeLink';
import { ContactForm } from './ContactForm';
import { amount, caseColumns, caseFacets, FilterTable, type Facet, type FilterColumn } from './FilterTable';
import { dateEs, daysSince, MONTHS, type CaseRow, type QuoteState } from './history';
import { useMediaQuery } from './hooks';
import { RecordFile, type FileProps } from './RecordHead';
import { can, type Role } from './roles';
import type { Workspace } from './useWorkspace';

const pct = (n: number | null, d = 0) => (n === null ? '—' : formatNumber(n * 100, d));
const QUOTE_TONE: Record<QuoteState, 'success' | 'warning' | 'info' | 'neutral'> = { Aceptado: 'success', Rechazado: 'neutral', Vencido: 'warning', Pendiente: 'info', Borrador: 'neutral' };

interface PaneProps {
  account: Account;
  rows: readonly CaseRow[];
  role: Role;
  workspace: Workspace;
}

export function CustomerFile({ name, ...file }: FileProps & { name: string }) {
  const { workspace } = file;
  const { role, ledger } = workspace;
  const account = workspace.account(name);
  const rows = useMemo(() => ledger.filter((c) => c.customer === name), [ledger, name]);
  const quotes = rows.filter((r) => r.quote).length;
  const pane: PaneProps = { account, rows, role, workspace };
  const light = account.data['light']!;

  const tabs: TabItem[] = [
    { value: 'overview', label: 'Resumen', content: <Overview {...pane} /> },
    { value: 'contacts', label: 'Contactos', count: account.contacts.length, content: <Contacts {...pane} active={file.active} /> },
    { value: 'company', label: 'Datos de empresa', content: <Company key={role} {...pane} /> },
    { value: 'cases', label: 'Casos', count: rows.length, content: <Cases {...pane} /> },
    { value: 'quotes', label: 'Presupuestos', count: quotes, content: <Quotes {...pane} /> },
    ...(can(role, 'finance') ? [{ value: 'finance', label: 'Control y Facturación', content: <Finance {...pane} /> }] : []),
  ];

  return (
    <RecordFile
      {...file}
      kind="Cliente"
      title={name}
      tabs={tabs}
      badges={
        <>
          <Badge variant="dot" tone={LIGHT_TONE[light] ?? 'neutral'} title="Semáforo de crédito">
            {`Crédito: ${light}`}
          </Badge>
          <Badge className="co-demo-case__extra">{account.data['tier']}</Badge>
          {account.code ? null : (
            <Badge tone="info" className="co-demo-case__extra">
              Pendiente de alta
            </Badge>
          )}
        </>
      }
    />
  );
}

/* ── 1. Resumen ────────────────────────────────────────────────────── */
function Overview({ account, rows, role, workspace }: PaneProps) {
  const { data } = account;
  const finance = can(role, 'finance');
  const open = rows.filter((r) => r.open);
  const waiting = rows.filter((r) => r.quote?.state === 'Pendiente');
  // Un intercambio se espera de vuelta en 12 días naturales.
  const returns = rows.filter((r) => r.line === 'Intercambio' && r.quote?.state === 'Aceptado' && daysSince(r.date) <= 12);
  const repeats = open.filter((r) => r.repeat);
  return (
    <div className="co-demo-record__grid">
      <div className="co-demo-record__main">
        <StatGrid>
          <Stat label="Casos abiertos" value={open.length} note={TYPED_KINDS.filter((k) => open.some((r) => r.kind === k)).map((k) => `${KINDS[k].prefix} ${open.filter((r) => r.kind === k).length}`).join(' · ') || 'Ninguno en curso'} />
          <Stat label="Presupuestos sin respuesta" value={waiting.length} note={finance ? amount(waiting.reduce((s, r) => s + r.quote!.amount, 0), 0) : 'Pendientes del cliente'} />
          <Stat label="Intercambios por retornar" value={returns.length} note="Plazo de 12 días" />
          <Stat label="Equipos reincidentes" value={repeats.length} note={repeats.some((r) => r.warranty) ? 'Alguno en posible garantía' : 'Abiertos, mismo nº de serie'} />
        </StatGrid>
        <Notes account={account} role={role} workspace={workspace} />
        <Card title="Actividad y contexto" icon="factory">
          <KeyValueList
            labelWidth="160px"
            items={[
              { label: 'Sector', value: data['sector'] },
              { label: 'Planta y maquinaria', value: data['plantType'] || '—' },
              { label: 'Parque instalado', value: data['installed'] || '—' },
              { label: 'Criticidad de parada', value: <Badge tone={data['criticality']!.startsWith('Alta') ? 'warning' : 'neutral'}>{data['criticality']}</Badge> },
              { label: 'Centros', value: account.plants.map((p) => p.name).join(', ') || 'Sin centros registrados' },
            ]}
          />
        </Card>
      </div>
      <div className="co-demo-record__side">
        <Card title="Perfil fiscal y comercial" icon="building-2">
          <KeyValueList
            labelWidth="104px"
            items={[
              { label: 'Código', value: account.code ?? 'Pendiente de alta', mono: true },
              { label: 'Razón social', value: data['legalName'] || '—' },
              { label: 'NIF/CIF', value: data['taxId'] || '—', mono: true },
              { label: 'Tipo', value: data['tier'] },
              { label: 'Comercial', value: data['owner'] },
              ...(finance ? [{ label: 'Pago', value: data['payment'] }] : []),
              { label: 'Portes', value: `${data['freight']} · ${data['agency']}` },
            ]}
          />
        </Card>
        <Card title="Últimos casos" icon="history">
          <CaseList rows={rows.slice(0, 5)} onOpen={workspace.openCase} empty="Todavía no ha abierto ningún caso." />
        </Card>
      </div>
    </div>
  );
}

function CaseList({ rows, onOpen, empty }: { rows: readonly CaseRow[]; onOpen: (code: string) => void; empty: string }) {
  if (!rows.length) return <p className="co-card__text">{empty}</p>;
  return (
    <ul className="co-demo-related">
      {rows.map((r) => (
        <li key={r.id}>
          <CodeLink onOpen={() => onOpen(r.code)}>{r.code}</CodeLink>
          <span className="co-demo-related__kind">
            {KINDS[r.kind].label} · {dateEs(r.date)}
          </span>
          <Badge variant="dot" tone={r.tone}>
            {r.status}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

function Notes({ account, role, workspace }: Pick<PaneProps, 'account' | 'role' | 'workspace'>) {
  const [text, setText] = useState('');
  const [pin, setPin] = useState(true);
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const manage = can(role, 'edit:relations');
  const patch = (id: string, change: Partial<AccountNote>) => workspace.saveNotes(account.name, (all) => all.map((n) => (n.id === id ? { ...n, ...change } : n)));
  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    workspace.saveNotes(account.name, (all) => [{ id: `u${Date.now()}`, text: text.trim(), who: 'Tú', when: '22/12/2026', tone: 'info', pinned: pin }, ...all]);
    setText('');
  };
  return (
    <Card title="Notas internas" icon="note" eyebrow="Las fijadas salen en todos sus casos">
      {manage ? (
        <form className="co-demo-wall co-demo-notes__new" onSubmit={add}>
          <Input aria-label="Nueva nota del cliente" placeholder="Escribe una nota que deba conocer todo el equipo" value={text} onChange={(e) => setText(e.target.value)} fieldClassName="co-demo-wall__field" />
          <Switch label="Fijar" checked={pin} onCheckedChange={setPin} />
          <Button type="submit" variant="secondary" icon="plus" disabled={!text.trim()}>
            Añadir nota
          </Button>
        </form>
      ) : null}
      {account.notes.length === 0 ? <EmptyState size="compact" icon="note" title="Sin notas" description="Horarios, avisos o preferencias que eviten una llamada." /> : null}
      <ul className="co-demo-notes" aria-label="Notas del cliente">
        {account.notes.map((n) => (
          <li key={n.id} data-pinned={n.pinned || undefined}>
            {editing?.id === n.id ? (
              <form
                className="co-demo-wall"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!editing.text.trim()) return;
                  patch(n.id, { text: editing.text.trim() });
                  setEditing(null);
                }}
              >
                <Input aria-label="Editar nota" value={editing.text} onChange={(e) => setEditing({ id: n.id, text: e.target.value })} fieldClassName="co-demo-wall__field" autoFocus />
                <Button type="submit" variant="secondary" disabled={!editing.text.trim()}>
                  Guardar nota
                </Button>
                <Button variant="ghost" onClick={() => setEditing(null)}>
                  Cancelar
                </Button>
              </form>
            ) : (
              <>
                <p>{n.text}</p>
                <span className="co-demo-list__meta">
                  {n.who} · {n.when}
                </span>
                <span className="co-demo-notes__actions">
                  <Switch label="Fijar en expedientes" checked={n.pinned} disabled={!manage} onCheckedChange={(pinned) => patch(n.id, { pinned })} />
                  {manage ? (
                    <>
                      <IconButton icon="pencil" size="sm" variant="ghost" label="Editar nota" onClick={() => setEditing({ id: n.id, text: n.text })} />
                      <IconButton icon="trash-2" size="sm" variant="ghost" label="Borrar nota" onClick={() => workspace.saveNotes(account.name, (all) => all.filter((x) => x.id !== n.id))} />
                    </>
                  ) : null}
                </span>
              </>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ── 2. Contactos ──────────────────────────────────────────────────── */
function Contacts({ account, rows, role, workspace, active }: PaneProps & { active: boolean }) {
  const toast = useToast();
  const formId = useId();
  const [person, setPerson] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const mobile = useMediaQuery('(max-width: 640px)');
  const manage = can(role, 'edit:relations');
  const selected = account.contacts.find((c) => c.id === person) ?? null;
  const casesOf = (c: Contact) => rows.filter((r) => r.contact === c.name);
  const own = selected ? casesOf(selected) : [];

  const name = (c: Contact) => (
    <span className="co-demo-tags">
      <strong className="co-demo-strong">{c.name}</strong>
      {c.isNew ? (
        <Badge tone="info" icon={false}>
          Nuevo
        </Badge>
      ) : null}
    </span>
  );
  const columns: FilterColumn<Contact>[] = [
    { key: 'name', header: 'Nombre', render: (c) => (mobile ? <span className="co-demo-objects__stack">{name(c)}<span>{[c.job, c.plant].filter(Boolean).join(' · ')}</span></span> : name(c)) },
    { key: 'job', header: 'Cargo', wide: true, render: (c) => c.job || '—' },
    { key: 'plant', header: 'Planta / Centro', wide: true, render: (c) => c.plant || '—' },
    { key: 'role', header: 'Rol', render: (c) => <Badge>{c.role}</Badge> },
    { key: 'email', header: 'Email', wide: true },
    { key: 'phone', header: 'Teléfono', wide: true, render: (c) => c.phone || '—' },
    { key: 'active', header: 'Estado', wide: true, render: (c) => <Badge variant="dot" tone={c.active ? 'success' : 'neutral'}>{c.active ? 'Activo' : 'Baja'}</Badge> },
    { key: 'cases', header: 'Casos', align: 'right', sortValue: (c) => casesOf(c).length, render: (c) => casesOf(c).length },
  ];

  return (
    <>
      <FilterTable
        caption="Contactos de la empresa"
        rows={account.contacts}
        columns={columns}
        facets={[
          { key: 'plant', label: 'Planta', all: 'Todas las plantas', options: account.plants.map((p) => ({ value: p.name, label: p.name })), match: (c, v) => c.plant === v },
        ]}
        search={{ label: 'Buscar contacto', text: (c) => `${c.name} ${c.job} ${c.email}` }}
        onRowClick={(c) => setPerson(c.id)}
        empty={{ title: 'Sin contactos', description: 'Añade el primero o vincula un email entrante.' }}
        actions={
          manage ? (
            <Button variant="secondary" size="sm" icon="plus" onClick={() => setAdding(true)}>
              Añadir contacto
            </Button>
          ) : null
        }
      />
      <Drawer
        open={selected !== null}
        active={active}
        onClose={() => setPerson(null)}
        title={selected?.name ?? ''}
        eyebrow={selected ? [selected.job, selected.plant].filter(Boolean).join(' · ') : undefined}
        actions={
          selected ? (
            <Button
              icon="plus"
              onClick={() => {
                setPerson(null);
                workspace.newCase(account.name, selected);
              }}
            >
              Nuevo caso con este contacto
            </Button>
          ) : null
        }
      >
        {selected ? (
          <div className="co-demo-stack">
            <KeyValueList
              labelWidth="96px"
              items={[
                { label: 'Email', value: <a href={`mailto:${selected.email}`}>{selected.email}</a> },
                { label: 'Teléfono', value: selected.phone ? <a href={`tel:${selected.phone.replace(/\s/g, '')}`}>{selected.phone}</a> : '—' },
                { label: 'Rol', value: <Badge>{selected.role}</Badge> },
              ]}
            />
            <StatGrid>
              <Stat label="Casos" value={own.length} note={`Abiertos: ${own.filter((r) => r.open).length}`} />
              <Stat label="Aceptados" value={`${own.filter((r) => r.quote?.state === 'Aceptado').length}/${own.filter((r) => r.quote).length}`} note="De sus presupuestos" />
            </StatGrid>
            <section>
              <h3 className="co-demo-subhead">Casos gestionados con esta persona</h3>
              <CaseList
                rows={own}
                empty="Aún no ha gestionado ningún caso."
                onOpen={(code) => {
                  setPerson(null);
                  workspace.openCase(code);
                }}
              />
            </section>
          </div>
        ) : null}
      </Drawer>
      <Dialog
        open={adding}
        active={active}
        onClose={() => setAdding(false)}
        dismissible={false}
        title="Añadir contacto"
        description={account.name}
        actions={
          <>
            <Button variant="secondary" onClick={() => setAdding(false)}>
              Cancelar
            </Button>
            <Button type="submit" form={formId} icon="check">
              Guardar contacto
            </Button>
          </>
        }
      >
        <ContactForm
          id={formId}
          plants={account.plants.map((p) => p.name)}
          onSave={(contact) => {
            workspace.addContact(account.name, contact);
            setAdding(false);
            toast.add({ title: `${contact.name} añadido`, tone: 'success' });
          }}
        />
      </Dialog>
    </>
  );
}

/* ── 3. Datos de empresa ───────────────────────────────────────────── */
function Company({ account, role, workspace }: PaneProps) {
  const toast = useToast();
  const [draft, setDraft] = useState<{ data: Record<string, string>; plants: readonly Plant[] } | null>(null);
  const [tried, setTried] = useState(false);
  const editable = BLOCKS.some((b) => can(role, b.permission));
  const finance = can(role, 'finance');
  const start = () => {
    setTried(false);
    setDraft({ data: { ...account.data }, plants: account.plants });
  };
  const visible = (b: FieldBlock) => b.fields.filter((f) => !f.finance || finance);
  const errorOf = (f: FieldBlock['fields'][number], value: string) => (f.required && !value.trim() ? 'Este dato es obligatorio.' : (f.check?.(value.trim()) ?? null));
  const errors = draft ? BLOCKS.filter((b) => can(role, b.permission)).flatMap((b) => visible(b)).filter((f) => errorOf(f, draft.data[f.key] ?? '')) : [];
  const plantsOk = !draft || draft.plants.every((p) => p.name.trim() && p.address.trim());

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setTried(true);
    if (errors.length || !plantsOk) return;
    workspace.saveCompany(account.name, draft.data, draft.plants);
    setDraft(null);
    toast.add({ title: 'Ficha guardada', description: account.name, tone: 'success' });
  };
  const setPlant = (id: string, change: Partial<Plant>) => setDraft((d) => (d ? { ...d, plants: d.plants.map((p) => (p.id === id ? { ...p, ...change } : p)) } : d));
  const canPlants = can(role, 'edit:commercial');

  const block = (b: FieldBlock) => {
          const editing = draft && can(role, b.permission) ? draft : null;
          return (
            <Card
              key={b.id}
              title={b.title}
              icon={b.icon}
              actions={
                draft && !editing ? (
                  <Badge icon="lock" variant="outline">
                    Dirección o Admin SAT
                  </Badge>
                ) : undefined
              }
            >
              {editing ? (
                <div className="co-demo-link">
                  {visible(b).map((f) => {
                    const value = editing.data[f.key] ?? '';
                    const set = (v: string) => setDraft({ ...editing, data: { ...editing.data, [f.key]: v } });
                    const error = tried ? (errorOf(f, value) ?? undefined) : undefined;
                    return f.options ? (
                      <Select key={f.key} label={f.label} value={value} onValueChange={set} options={[...f.options]} />
                    ) : (
                      <Input key={f.key} label={f.label} value={value} onChange={(e) => set(e.target.value)} mono={f.mono} suffix={f.suffix} required={f.required} error={error} autoComplete="off" fieldClassName={f.wide ? 'co-demo-link__wide' : undefined} />
                    );
                  })}
                </div>
              ) : (
                <KeyValueList
                  labelWidth="160px"
                  items={visible(b).map((f) => {
                    const value = account.data[f.key] ?? '';
                    return { label: f.label, mono: f.mono, value: f.key === 'light' ? <Badge variant="dot" tone={LIGHT_TONE[value] ?? 'neutral'}>{value}</Badge> : f.key === 'limit' ? amount(creditLimit(account), 0) : value || '—' };
                  })}
                />
              )}
            </Card>
          );
  };
  const centres = (
        <Card
          title="Plantas y direcciones de entrega"
          icon="map-pin"
          actions={
            draft && canPlants ? (
              <Button variant="ghost" size="sm" icon="plus" onClick={() => setDraft({ ...draft, plants: [...draft.plants, { id: `new${draft.plants.length}`, name: '', address: '' }] })}>
                Añadir centro
              </Button>
            ) : undefined
          }
        >
          {draft && canPlants ? (
            <ul className="co-demo-plants">
              {draft.plants.map((p, i) => (
                <li key={p.id}>
                  <Input label="Centro" value={p.name} onChange={(e) => setPlant(p.id, { name: e.target.value })} error={tried && !p.name.trim() ? 'Escribe el nombre.' : undefined} />
                  <Input label="Dirección de entrega" value={p.address} onChange={(e) => setPlant(p.id, { address: e.target.value })} error={tried && !p.address.trim() ? 'Escribe la dirección.' : undefined} />
                  <IconButton icon="trash-2" variant="ghost" label={`Quitar ${p.name || `centro ${i + 1}`}`} onClick={() => setDraft({ ...draft, plants: draft.plants.filter((x) => x.id !== p.id) })} />
                </li>
              ))}
            </ul>
          ) : account.plants.length ? (
            <KeyValueList labelWidth="160px" items={account.plants.map((p) => ({ label: p.name, value: p.address }))} />
          ) : (
            <EmptyState size="compact" icon="map-pin" title="Sin centros" description="Añade al menos una dirección de entrega." />
          )}
        </Card>
  );

  return (
    <form className="co-demo-stack" noValidate onSubmit={save} aria-label="Datos de empresa">
      <div className="co-demo-editbar">
        <span>
          {draft
            ? errors.length && tried
              ? `Revisa ${errors.length === 1 ? 'un campo' : `${errors.length} campos`} antes de guardar.`
              : 'Estás editando la ficha.'
            : editable
              ? role === 'Comercial'
                ? 'Puedes editar los datos comerciales y logísticos.'
                : 'Puedes editar toda la ficha.'
              : 'Solo lectura para tu rol.'}
        </span>
        {draft ? (
          <>
            <Button variant="secondary" size="sm" onClick={() => setDraft(null)}>
              Cancelar
            </Button>
            <Button type="submit" size="sm" icon="save">
              Guardar
            </Button>
          </>
        ) : editable ? (
          <Button variant="secondary" size="sm" icon="pencil" onClick={start}>
            Editar ficha
          </Button>
        ) : null}
      </div>
      {/* Dos columnas independientes: cada tarjeta mide lo que necesita. */}
      <div className="co-demo-blocks">
        <div className="co-demo-blocks__col">
          {[BLOCKS[0]!, BLOCKS[2]!].map(block)}
          {centres}
        </div>
        <div className="co-demo-blocks__col">{[BLOCKS[1]!, BLOCKS[3]!].map(block)}</div>
      </div>
    </form>
  );
}

/* ── 4. Casos ──────────────────────────────────────────────────────── */
function Cases({ rows, role, workspace }: PaneProps) {
  const c = caseColumns(workspace.openCase);
  const facets = useMemo(() => [caseFacets.kind, caseFacets.origin, caseFacets.open, caseFacets.contact(rows)], [rows]);
  return (
    <FilterTable
      caption="Casos del cliente"
      rows={rows}
      columns={[
        c.code,
        { ...c.kind, wide: true },
        { key: 'reference', header: 'Referencia', wide: true, mono: true, render: (r) => r.reference || '—' },
        { key: 'contact', header: 'Contacto', wide: true },
        c.status,
        c.date,
        ...(can(role, 'finance') ? [c.amount] : []),
      ]}
      facets={facets}
      search={{ label: 'Código o referencia', text: (r) => `${r.code} ${r.previousCodes.join(' ')} ${r.reference} ${r.serial}` }}
      empty={{ title: 'Sin casos', description: 'El primero aparecerá aquí al abrirlo.' }}
    />
  );
}

/* ── 5. Presupuestos ───────────────────────────────────────────────── */
const QUOTE_FACET: Facet<CaseRow> = {
  key: 'state',
  label: 'Resultado',
  all: 'Todos los resultados',
  options: [{ value: 'Pendiente', label: 'Activos / Pendientes' }, { value: 'Aceptado', label: 'Aceptados' }, { value: 'Rechazado', label: 'Rechazados' }, { value: 'Borrador', label: 'Borradores' }, { value: 'Vencido', label: 'Vencidos' }],
  match: (r, v) => r.quote?.state === v,
};
function Quotes({ rows, role, workspace }: PaneProps) {
  const quoted = useMemo(() => rows.filter((r) => r.quote), [rows]);
  const c = caseColumns(workspace.openCase);
  return (
    <FilterTable
      caption="Presupuestos del cliente"
      rows={quoted}
      columns={[
        { key: 'quote', header: 'Presupuesto', sortValue: (r) => r.quote!.code, render: (r) => <CodeLink onOpen={() => workspace.openCase(r.code)}>{r.quote!.code}</CodeLink> },
        { ...c.code, wide: true },
        { key: 'state', header: 'Resultado', sortValue: (r) => r.quote!.state, render: (r) => <Badge variant="dot" tone={QUOTE_TONE[r.quote!.state]}>{r.quote!.state}</Badge> },
        { key: 'reason', header: 'Motivo de rechazo', wide: true, sortValue: (r) => r.quote!.reason, render: (r) => r.quote!.reason ?? '—' },
        { key: 'valid', header: 'Validez', align: 'right', wide: true, sortValue: (r) => r.quote!.validUntil, render: (r) => dateEs(r.quote!.validUntil) },
        ...(can(role, 'finance') ? [{ key: 'margin', header: 'Margen', align: 'right' as const, wide: true, sortValue: (r: CaseRow) => r.quote!.planned, render: (r: CaseRow) => `${pct(r.quote!.planned, 1)} %` }, c.amount] : []),
      ]}
      facets={[QUOTE_FACET]}
      search={{ label: 'Número de presupuesto', text: (r) => `${r.quote!.code} ${r.code}` }}
      empty={{ title: 'Sin presupuestos', description: 'Aparecerán aquí al emitir el primero.' }}
    />
  );
}

/* ── 6. Control y Facturación ──────────────────────────────────────── */
function Finance({ account, rows }: PaneProps) {
  const f = useMemo(() => accountFinance(account.name, rows), [account.name, rows]);
  const limit = creditLimit(account);
  const usage = limit ? account.creditUsed / limit : 0;
  const { support, rappel } = f;
  if (!f.orders) return <EmptyState icon="chart-line" title="Sin facturación en 2026" description="Los indicadores aparecen con el primer presupuesto aceptado." />;
  return (
    <div className="co-demo-record__grid">
      <div className="co-demo-record__main">
        <StatGrid className="co-demo-kpis">
          <Stat label="Facturación 2026" value={amount(f.ytd, 0)} delta={{ value: `+${pct(f.growth)} % sobre 2025`, direction: 'up', good: true }} />
          <Stat label="Margen neto real" value={pct(f.real, 1)} unit="%" delta={{ value: `${formatNumber((f.real! - f.planned!) * 100, 1)} pts frente al ${pct(f.planned, 1)} % previsto`, direction: f.real! < f.planned! ? 'down' : 'up', good: f.real! >= f.planned! }} />
          <Stat label="Tasa de aceptación" value={pct(f.acceptance)} unit="%" note={`${f.orders} presupuestos aceptados`} />
          <Stat label="Ticket medio" value={amount(f.ticket!, 0)} note="Por presupuesto aceptado" />
          <Stat label="DSO" value={f.dso} unit="días" note="Cobro medio; pactado a 30" />
          <Stat label="Garantías y retrabajos" value={pct(f.warranty)} unit="%" note={`${f.claims} sobre ${f.repairs} reparaciones`} />
        </StatGrid>
        <Card title="Retorno del soporte sin cargo" icon="phone" eyebrow="Preventa y posventa">
          <div className="co-demo-return">
            <Stat label="Horas dedicadas" value={formatNumber(support.hours, 1)} unit="h" note={`${support.cases} soportes sin cargo`} />
            <Stat label="Convertidos en RMA u oferta" value={support.converted} note="El mismo caso, sin perder traza" />
            <Stat label="Facturación generada" value={amount(support.revenue, 0)} note={support.hours ? `${amount(support.revenue / support.hours, 0)} por hora de soporte` : 'Sin horas registradas'} />
            <ProgressBar label="Tasa de conversión" value={(support.rate ?? 0) * 100} valueText={support.rate === null ? 'Sin datos' : `${pct(support.rate)} %`} note="Sobre los soportes ya cerrados" />
          </div>
        </Card>
        <Card>
          <BarChart title="Facturación mensual" subtitle="Presupuestos aceptados por mes de entrada" categories={MONTHS} series={[{ name: '2026', values: f.months }, { name: '2025', values: f.monthsBefore }]} unit="€" height={220} note={`Hasta el 22/12/2026 · ${f.orders} pedidos`} />
        </Card>
      </div>
      <div className="co-demo-record__side">
        <Card title="Mix de negocio" icon="chart-pie">
          <div className="co-demo-stack">
            {f.mix.map((m) => (
              <ProgressBar key={m.line} label={m.line} value={m.amount} max={f.ytd} valueText={`${amount(m.amount, 0)} · ${pct(m.amount / f.ytd)} %`} />
            ))}
          </div>
        </Card>
        <Card title="Riesgo y rappel" icon="wallet">
          <div className="co-demo-stack">
            <ProgressBar label="Crédito dispuesto" value={account.creditUsed} max={limit} tone={usage >= 1 ? 'danger' : usage >= 0.8 ? 'warning' : 'neutral'} valueText={`${amount(account.creditUsed, 0)} de ${amount(limit, 0)}`} marker={{ value: limit * 0.8, label: 'Aviso al 80 %' }} />
            {f.overdue.count ? (
              <Alert tone="warning">
                {f.overdue.count} facturas vencidas por {amount(f.overdue.amount, 0)}. La más antigua, {f.overdue.oldest} días.
              </Alert>
            ) : (
              <p className="co-card__text">Sin facturas vencidas.</p>
            )}
            {rappel.next ? (
              <ProgressBar
                label={`Rappel: escalón del ${formatNumber(rappel.next.rate, 1)} %`}
                value={f.ytd}
                max={rappel.next.from}
                valueText={`${amount(f.ytd, 0)} de ${amount(rappel.next.from, 0)}`}
                note={`Faltan ${amount(rappel.next.from - f.ytd, 0)}. Ahora aplica el ${formatNumber(rappel.current.rate, 1)} %.`}
              />
            ) : (
              <p className="co-card__text">Escalón máximo de rappel: {formatNumber(rappel.current.rate, 1)} %.</p>
            )}
          </div>
        </Card>
        {account.data['comment'] ? (
          <Card title="Comentario de crédito" icon="lock">
            <p className="co-card__text">{account.data['comment']}</p>
          </Card>
        ) : null}
      </div>
    </div>
  );
}

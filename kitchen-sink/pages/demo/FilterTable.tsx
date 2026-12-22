import { useMemo, useState, type ReactNode } from 'react';
import { Badge, DataToolbar, EmptyState, Input, Select, Table, formatNumber, type TableColumn, type TableSort } from '@ds';
import { KINDS } from './caseFlow';
import { CodeLink } from './CodeLink';
import { dateEs, type CaseRow } from './history';
import { useMediaQuery } from './hooks';

/** `wide`: columna que se retira en ≤ 640px. */
export type FilterColumn<Row> = TableColumn<Row> & { wide?: boolean };

export interface Facet<Row> {
  key: string;
  label: string;
  /** Texto de la opción que no filtra, p. ej. «Todos los tipos». */
  all: string;
  options: readonly { value: string; label: string }[];
  match: (row: Row, value: string) => boolean;
}

interface FilterTableProps<Row> {
  caption: string;
  rows: readonly Row[];
  columns: FilterColumn<Row>[];
  facets?: readonly Facet<Row>[];
  search?: { label: string; text: (row: Row) => string };
  rowKey?: string;
  empty: { title: string; description: string };
  onRowClick?: (row: Row) => void;
  /** Acciones a la derecha de la barra. */
  actions?: ReactNode;
}

/** Tabla densa con filtros por faceta y búsqueda instantánea. */
export function FilterTable<Row extends object>({ caption, rows, columns, facets = [], search, rowKey, empty, onRowClick, actions }: FilterTableProps<Row>) {
  const mobile = useMediaQuery('(max-width: 640px)');
  const [chosen, setChosen] = useState<Readonly<Record<string, string>>>({});
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<TableSort | null>(null);
  const shown = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return rows.filter((r) => facets.every((f) => !chosen[f.key] || f.match(r, chosen[f.key]!)) && (!search || words.every((w) => search.text(r).toLowerCase().includes(w))));
  }, [rows, facets, search, chosen, query]);
  const filtered = shown.length < rows.length;

  return (
    <div className="co-demo-filter" data-density="compact">
      <DataToolbar role="toolbar" aria-label={`Filtros de ${caption}`} summary={<span aria-live="polite">{`${shown.length} de ${rows.length}`}</span>} actions={actions}>
        {facets.map((f) => (
          <Select
            key={f.key}
            aria-label={f.label}
            size="sm"
            fieldClassName="co-demo-filter__facet"
            value={chosen[f.key] || 'all'}
            onValueChange={(v) => setChosen((c) => ({ ...c, [f.key]: v === 'all' ? '' : v }))}
            options={[{ value: 'all', label: f.all }, ...f.options]}
          />
        ))}
        {search ? <Input type="search" size="sm" icon="search" aria-label={search.label} placeholder={search.label} fieldClassName="co-demo-filter__search" value={query} onChange={(e) => setQuery(e.target.value)} /> : null}
      </DataToolbar>
      <div className="co-demo-filter__table">
        <Table
          caption={caption}
          density="compact"
          rows={shown}
          rowKey={rowKey}
          columns={columns.filter((c) => !(mobile && c.wide)).map(({ wide: _, ...c }) => c)}
          sort={sort}
          onSortChange={setSort}
          onRowClick={onRowClick}
          empty={<EmptyState size="compact" icon="list-search" title={filtered ? 'Ninguna fila coincide' : empty.title} description={filtered ? 'Cambia o quita algún filtro.' : empty.description} />}
        />
      </div>
    </div>
  );
}

const options = (values: Iterable<string>) => [...new Set(values)].filter(Boolean).sort((a, b) => a.localeCompare(b, 'es')).map((v) => ({ value: v, label: v }));

const KIND_FILTER = (['rma', 'oferta', 'soporte_tecnico', 'intervencion_campo', 'reclamacion'] as const).map((k) => ({ value: k, label: KINDS[k].label }));

/** Facetas de caso que comparten las fichas de cliente y de material. */
export const caseFacets = {
  kind: { key: 'kind', label: 'Tipo', all: 'Todos los tipos', options: KIND_FILTER, match: (r: CaseRow, v: string) => r.kind === v } satisfies Facet<CaseRow>,
  origin: { key: 'origin', label: 'Origen', all: 'Cualquier origen', options: [{ value: 'soporte_tecnico', label: 'Nacidos en Soporte' }], match: (r: CaseRow, v: string) => r.originKind === v } satisfies Facet<CaseRow>,
  open: { key: 'open', label: 'Estado', all: 'Abiertos y cerrados', options: [{ value: 'open', label: 'Abiertos' }, { value: 'closed', label: 'Cerrados' }], match: (r: CaseRow, v: string) => r.open === (v === 'open') } satisfies Facet<CaseRow>,
  contact: (rows: readonly CaseRow[]): Facet<CaseRow> => ({ key: 'contact', label: 'Contacto', all: 'Todos los contactos', options: options(rows.map((r) => r.contact)), match: (r, v) => r.contact === v }),
};

export const amount = (n: number, d = 2) => `${formatNumber(n, d)} €`;

/** Columnas de caso reutilizables; el importe solo existe con permiso económico. */
export function caseColumns(open: (code: string) => void) {
  return {
    code: { key: 'code', header: 'Caso', render: (r: CaseRow) => <CodeLink onOpen={() => open(r.code)}>{r.code}</CodeLink> } satisfies FilterColumn<CaseRow>,
    kind: {
      key: 'kind',
      header: 'Tipo',
      sortValue: (r: CaseRow) => KINDS[r.kind].label,
      render: (r: CaseRow) => (
        <span className="co-demo-tags">
          {KINDS[r.kind].label}
          {r.originKind ? <Badge icon="phone" variant="outline" title={`${r.previousCodes.join(', ')} · ${r.minutes} min de soporte`}>De Soporte</Badge> : null}
        </span>
      ),
    } satisfies FilterColumn<CaseRow>,
    status: { key: 'status', header: 'Estado', render: (r: CaseRow) => <Badge variant="dot" tone={r.tone}>{r.status}</Badge> } satisfies FilterColumn<CaseRow>,
    date: { key: 'date', header: 'Entrada', align: 'right', wide: true, render: (r: CaseRow) => dateEs(r.date) } satisfies FilterColumn<CaseRow>,
    amount: { key: 'amount', header: 'Importe', align: 'right', mono: true, wide: true, sortValue: (r: CaseRow) => r.quote?.amount ?? null, render: (r: CaseRow) => (r.quote ? amount(r.quote.amount) : '—') } satisfies FilterColumn<CaseRow>,
  };
}

/** Nº de serie con aviso de reincidencia o de posible garantía. */
export function SerialCell({ row }: { row: CaseRow }) {
  if (!row.serial) return <>—</>;
  return (
    <span className="co-demo-tags">
      <span className="co-mono">{row.serial}</span>
      {row.warranty ? <Badge tone="warning">Garantía</Badge> : row.repeat ? <Badge tone="info" icon="history">Reincidente</Badge> : null}
    </span>
  );
}

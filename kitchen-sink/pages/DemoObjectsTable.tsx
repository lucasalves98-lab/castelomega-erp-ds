import { useMemo, useState } from 'react';
import {
  Badge, Button, Checkbox, DataToolbar, DropdownMenu, EmptyState, FilterChip, IconButton, Input, Popover, Select, Table, Tabs, formatNumber, useToast,
  type TableColumn, type TableSort,
} from '@ds';
import { CodeLink } from './demo/CodeLink';
import { useMediaQuery } from './demo/hooks';
import { OBJECTS, type ObjectColumn, type ObjectDef, type ObjectKey, type ObjectRow } from './demo/objectsData';

type Filters = Record<string, string>;

const NUMERIC = new Set(['money', 'number', 'percent', 'date']);
const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const sameFilters = (a: Filters, b: Filters) => Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([k, v]) => b[k] === v);

interface DemoObjectsTableProps {
  onOpenCase: (code: string) => void;
  onOpenCustomer: (name: string) => void;
  /** Importes, márgenes y crédito solo con permiso económico. */
  finance: boolean;
}

/** Vista densa de los nueve objetos del ERP: Object Switcher, toolbar y tabla ordenable. */
export function DemoObjectsTable({ onOpenCase, onOpenCustomer, finance }: DemoObjectsTableProps) {
  const [current, setCurrent] = useState<ObjectKey>('expedientes');
  return (
    <div className="co-demo-objects">
      <h1 className="co-sr-only">Objetos</h1>
      <Tabs
        label="Objetos"
        value={current}
        onChange={(v) => setCurrent(v as ObjectKey)}
        items={OBJECTS.map((o) => ({
          value: o.key,
          label: o.label,
          count: o.rows.length,
          // Solo se monta la tabla del objeto activo.
          ...(o.key === current ? { content: <ObjectView key={o.key} def={o} onOpenCase={onOpenCase} onOpenCustomer={onOpenCustomer} finance={finance} /> } : {}),
        }))}
      />
    </div>
  );
}

function cell(c: ObjectColumn, r: ObjectRow, open: (code: string, r: ObjectRow) => void) {
  const v = r[c.key];
  if (v === undefined) return '—';
  switch (c.kind) {
    case 'code':
      return <CodeLink onOpen={() => open(String(v), r)}>{v}</CodeLink>;
    case 'status':
      return (
        <Badge variant="dot" tone={r.tone}>
          {v}
        </Badge>
      );
    case 'money':
      return `${formatNumber(Number(v), 2)} €`;
    case 'percent':
      return `${formatNumber(Number(v), c.decimals ?? 0)} %`;
    case 'number':
      return formatNumber(Number(v), c.decimals ?? 0);
    case 'date':
      return String(v).split('-').reverse().join('/');
    default:
      return <span title={String(v)}>{v}</span>;
  }
}

function ObjectView({ def: full, onOpenCase, onOpenCustomer, finance }: { def: ObjectDef } & DemoObjectsTableProps) {
  const toast = useToast();
  const def = useMemo(() => (finance ? full : { ...full, columns: full.columns.filter((c) => c.kind !== 'money' && c.kind !== 'percent') }), [full, finance]);
  const mobile = useMediaQuery('(max-width: 640px)');
  // En pantallas anchas todas las columnas tienen ancho: el sobrante se reparte en proporción.
  const wide = useMediaQuery('(min-width: 1600px)');
  const flow = useMediaQuery('(max-width: 900px)');
  const [filters, setFilters] = useState<Filters>(def.views[0]!.filters);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<TableSort | null>(null);
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set(def.columns.filter((c) => c.hidden).map((c) => c.key)));

  const saved = def.views.find((v) => sameFilters(v.filters, filters));
  const count = Object.keys(filters).length;
  const setFilter = (key: string, value: string) =>
    setFilters((f) => {
      const { [key]: _, ...rest } = f;
      return value ? { ...rest, [key]: value } : rest;
    });
  const reset = () => {
    setFilters({});
    setQuery('');
  };

  const rows = useMemo(() => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    return def.rows.filter((r) => {
      if (!Object.entries(filters).every(([k, v]) => r[k] === v)) return false;
      if (!words.length) return true;
      const text = fold(def.columns.map((c) => r[c.key]).join(' '));
      return words.every((w) => text.includes(w));
    });
  }, [def, filters, query]);

  const options = useMemo(
    () => Object.fromEntries(def.facets.map((f) => [f.key, [...new Set(def.rows.map((r) => String(r[f.key])))].sort((a, b) => a.localeCompare(b, 'es'))])),
    [def],
  );

  const open = (code: string, r: ObjectRow) => {
    // Un presupuesto se edita dentro de su expediente.
    const caseCode = code.startsWith('PRE-') ? String(r['caseCode']) : code;
    if (/^(RMA|COM|INT)-/.test(caseCode)) onOpenCase(caseCode);
    else if (code.startsWith('CLI-')) onOpenCustomer(String(r['name']));
    else toast.add({ title: `${code} no tiene ficha en esta preview`, description: 'Los casos, presupuestos y clientes abren la Consola 360°.', tone: 'info' });
  };
  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.add({ title: `${code} copiado`, tone: 'success' });
    } catch {
      toast.add({ title: 'El navegador no permite copiar', description: `Copia el código a mano: ${code}`, tone: 'warning' });
    }
  };

  // En móvil, código y nombre comparten celda para que el nombre no se quede sin ancho.
  const [code, name] = def.columns.filter((c) => c.essential);
  const stacked = (r: ObjectRow) => (
    <span className="co-demo-objects__stack">
      {cell(code!, r, open)}
      {cell(name!, r, open)}
    </span>
  );
  const columns: TableColumn<ObjectRow>[] = [
    ...def.columns
      .filter((c) => (mobile ? c.essential && c !== name : !hidden.has(c.key)))
      .map((c): TableColumn<ObjectRow> => ({
        key: c.key,
        header: c.header,
        ...(NUMERIC.has(c.kind) ? { align: 'right' as const } : {}),
        ...(c.kind === 'money' || c.kind === 'ref' ? { mono: true } : {}),
        ...(c.width && !(mobile && c === code) ? { width: c.width } : wide ? { width: 240 } : {}),
        render: (r) => (mobile && c === code ? stacked(r) : cell(c, r, open)),
      })),
    {
      key: 'actions',
      header: <span className="co-sr-only">Acciones</span>,
      align: 'right',
      width: 44,
      sortable: false,
      render: (r) => (
        <DropdownMenu
          label={`Acciones de ${r.code}`}
          align="end"
          trigger={<IconButton icon="ellipsis" size="sm" variant="ghost" label={`Acciones de ${r.code}`} />}
          items={[
            { label: `Abrir ${def.noun}`, icon: 'arrow-up-right', onSelect: () => open(r.code, r) },
            { label: 'Copiar código', icon: 'copy', onSelect: () => void copy(r.code) },
            { type: 'separator' },
            { label: `Filtrar por «${r.status}»`, icon: 'filter', onSelect: () => setFilters({ status: r.status }) },
          ]}
        />
      ),
    },
  ];

  const amounts = def.columns.find((c) => c.kind === 'money');
  const total = amounts ? rows.reduce((s, r) => s + Number(r[amounts.key]), 0) : null;

  return (
    <div className="co-demo-objects__view" data-density="compact">
      <DataToolbar
        aria-label={`Herramientas de ${def.label}`}
        role="toolbar"
        summary={
          <span aria-live="polite">
            {rows.length} de {def.rows.length}
            {total !== null && !mobile ? ` · ${formatNumber(total, 2)} €` : ''}
          </span>
        }
      >
        <Select
          aria-label="Vista guardada"
          size="sm"
          fieldClassName="co-demo-objects__saved"
          value={saved?.id ?? 'custom'}
          onValueChange={(id) => {
            const next = def.views.find((v) => v.id === id);
            if (next) setFilters(next.filters);
          }}
          options={[...def.views.map((v) => ({ value: v.id, label: v.label })), ...(saved ? [] : [{ value: 'custom', label: 'Vista sin guardar' }])]}
        />
        <Input
          type="search"
          aria-label={`Buscar en ${def.label}`}
          icon="search"
          size="sm"
          placeholder="Código, nombre o referencia"
          fieldClassName="co-demo-objects__search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {mobile ? null : (
          <Popover
            title="Columnas visibles"
            width={240}
            trigger={
              <Button variant="secondary" size="sm" icon="columns">
                Columnas
              </Button>
            }
          >
            <div className="co-demo-checks">
              {def.columns.map((c, i) => (
                <Checkbox
                  key={c.key}
                  label={c.header}
                  checked={!hidden.has(c.key)}
                  disabled={i === 0}
                  onCheckedChange={(on) =>
                    setHidden((h) => {
                      const next = new Set(h);
                      if (on) next.delete(c.key);
                      else next.add(c.key);
                      return next;
                    })
                  }
                />
              ))}
            </div>
          </Popover>
        )}
        <Popover
          title="Filtros"
          width={280}
          trigger={
            <Button variant="secondary" size="sm" icon="filter">
              {count ? `Filtros (${count})` : 'Filtros'}
            </Button>
          }
        >
          <div className="co-demo-filters">
            {def.facets.map((f) => (
              <Select
                key={f.key}
                label={f.label}
                size="sm"
                value={filters[f.key] ?? 'all'}
                onValueChange={(v) => setFilter(f.key, v === 'all' ? '' : v)}
                options={[{ value: 'all', label: 'Todos' }, ...(options[f.key] ?? []).map((o) => ({ value: o, label: o }))]}
              />
            ))}
            <Button variant="ghost" size="sm" icon="filter-x" disabled={count === 0} onClick={() => setFilters({})}>
              Quitar todos
            </Button>
          </div>
        </Popover>
        {mobile || count === 0 ? null : (
          <div className="co-data-toolbar__filters">
            {def.facets
              .filter((f) => filters[f.key])
              .map((f) => (
                <FilterChip key={f.key} label={f.label} value={filters[f.key]} onClear={() => setFilter(f.key, '')} />
              ))}
          </div>
        )}
      </DataToolbar>
      <Table
        caption={`${def.label}: ${rows.length} filas`}
        className="co-demo-objects__table"
        columns={columns}
        rows={rows}
        density="compact"
        sort={sort}
        onSortChange={setSort}
        maxHeight={flow ? undefined : '100%'}
        empty={
          <EmptyState
            size="compact"
            icon="list-search"
            title="Ninguna fila coincide"
            description="Prueba con otro término o quita los filtros."
            actions={
              <Button variant="secondary" size="sm" onClick={reset}>
                Quitar búsqueda y filtros
              </Button>
            }
          />
        }
      />
    </div>
  );
}

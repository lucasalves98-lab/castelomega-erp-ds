/** Nueve objetos del ERP con datos ficticios y deterministas (misma semilla, mismas filas). */
import type { StatusTone } from '@ds';
import { CASES } from './caseData';
import { CUSTOMERS, LEDGER, OWNERS, at, billed, build, day, daysAgo, expedientes, int, intervenciones, money, num, ofertas, presupuestos } from './history';

export type ObjectKey = 'expedientes' | 'ofertas' | 'presupuestos' | 'rfq' | 'compras' | 'albaranes' | 'campo' | 'clientes' | 'proveedores';

export interface ObjectRow {
  id: string;
  code: string;
  status: string;
  tone: StatusTone | 'neutral';
  /** «Abierto» o «Cerrado», para la vista guardada por defecto. */
  scope: string;
  [field: string]: string | number;
}

export type ColumnKind = 'code' | 'text' | 'ref' | 'status' | 'money' | 'number' | 'percent' | 'date';

export interface ObjectColumn {
  key: string;
  header: string;
  kind: ColumnKind;
  /** Ancho fijo en px; sin él, la columna reparte el espacio sobrante. */
  width?: number;
  /** Se mantiene en ≤ 640px. */
  essential?: boolean;
  /** Decimales en `number` y `percent` (por defecto 0). */
  decimals?: number;
  /** Oculta de inicio (se activa desde «Columnas»). */
  hidden?: boolean;
}

export interface SavedView {
  id: string;
  label: string;
  filters: Record<string, string>;
}

export interface ObjectDef {
  key: ObjectKey;
  label: string;
  /** Singular para mensajes («Abrir expediente»). */
  noun: string;
  columns: ObjectColumn[];
  facets: { key: string; label: string }[];
  views: SavedView[];
  rows: ObjectRow[];
}

const SUPPLIERS = ['Proveedor 12', 'Proveedor 27', 'Proveedor 31', 'Proveedor 04', 'Proveedor 19', 'Taller externo 02', 'Taller externo 05'];

const OPEN_FACETS = [
  { key: 'scope', label: 'Situación' },
  { key: 'status', label: 'Estado' },
  { key: 'owner', label: 'Responsable' },
];
const ALL: SavedView = { id: 'all', label: 'Todos', filters: {} };
const OPEN: SavedView = { id: 'open', label: 'Abiertos', filters: { scope: 'Abierto' } };

/** Los clientes con expedientes conservan nombre, crédito y nº de abiertos; el resto es relleno. */
const clientes = build(58, 101, [['Activo', 'success', 'Abierto'], ['Activo', 'success', 'Abierto'], ['Riesgo de crédito', 'warning', 'Abierto'], ['Inactivo', 'neutral', 'Cerrado']], (i, r) => {
  const n = 58 - i;
  const row = {
    code: `CLI-${num(1000 + n)}`, name: `${at(['Cliente Industrial', 'Distribuidor', 'Mantenimiento', 'Cliente Final'], r)} ${num(n, 3)}`, tier: at(['Final recurrente', 'Final top', 'Distribuidor', 'Mantenimiento'], r), open: int(r, 0, 9), credit: int(r, 5, 78), date: day(r, 60), amount: money(r, 1200, 86000),
  };
  // Los dos con número mayor que 58 ocupan las dos primeras filas.
  const name = CUSTOMERS.find((c) => Number(c.slice(-3)) === n) ?? CUSTOMERS.filter((c) => Number(c.slice(-3)) > 58)[i];
  if (!name) return row;
  const known = CASES.find((c) => c.customer.name === name);
  const credit = known ? Math.round((known.credit.used / known.credit.limit) * 100) : row.credit;
  const risk = credit >= 80;
  return {
    ...row, name, code: `CLI-1${name.slice(-3)}`, credit, tier: known?.customer.tier ?? row.tier, open: expedientes.filter((e) => e['customer'] === name && e.scope === 'Abierto').length,
    amount: billed(LEDGER.filter((c) => c.customer === name)),
    status: risk ? 'Riesgo de crédito' : 'Activo', tone: risk ? 'warning' : 'success', scope: 'Abierto',
  };
});

export const OBJECTS: readonly ObjectDef[] = [
  {
    key: 'expedientes', label: 'Expedientes', noun: 'expediente', rows: expedientes,
    facets: [{ key: 'scope', label: 'Situación' }, { key: 'dept', label: 'Departamento' }, { key: 'status', label: 'Estado' }, { key: 'priority', label: 'Prioridad' }],
    views: [{ id: 'team', label: 'Abiertos de SAT Electrónica', filters: { scope: 'Abierto', dept: 'SAT Electrónica' } }, { id: 'stopped', label: 'Máquina parada', filters: { scope: 'Abierto', priority: 'Máquina parada' } }, OPEN, ALL],
    columns: [
      { key: 'code', header: 'Expediente', kind: 'code', width: 118, essential: true },
      { key: 'customer', header: 'Cliente', kind: 'text', essential: true },
      { key: 'reference', header: 'Referencia', kind: 'ref', width: 156 },
      { key: 'status', header: 'Estado', kind: 'status', width: 152, essential: true },
      { key: 'priority', header: 'Prioridad', kind: 'text', width: 142 },
      { key: 'dept', header: 'Departamento', kind: 'text', width: 128, hidden: true },
      { key: 'owner', header: 'Responsable', kind: 'text', width: 112 },
      { key: 'date', header: 'Entrada', kind: 'date', width: 104 },
      { key: 'amount', header: 'Importe', kind: 'money', width: 104 },
    ],
  },
  {
    key: 'ofertas', label: 'Ofertas', noun: 'oferta', facets: OPEN_FACETS, views: [OPEN, ALL],
    rows: ofertas,
    columns: [
      { key: 'code', header: 'Oferta', kind: 'code', width: 132, essential: true },
      { key: 'customer', header: 'Cliente', kind: 'text', essential: true },
      { key: 'reference', header: 'Referencia', kind: 'ref', width: 166 },
      { key: 'via', header: 'Vía', kind: 'text', width: 112 },
      { key: 'status', header: 'Estado', kind: 'status', width: 120, essential: true },
      { key: 'owner', header: 'Responsable', kind: 'text', width: 120 },
      { key: 'date', header: 'Fecha', kind: 'date', width: 104 },
      { key: 'amount', header: 'Importe', kind: 'money', width: 108 },
    ],
  },
  {
    key: 'presupuestos', label: 'Presupuestos', noun: 'presupuesto', facets: OPEN_FACETS, views: [OPEN, ALL],
    rows: presupuestos,
    columns: [
      { key: 'code', header: 'Presupuesto', kind: 'code', width: 148, essential: true },
      { key: 'customer', header: 'Cliente', kind: 'text', essential: true },
      { key: 'caseCode', header: 'Expediente', kind: 'code', width: 132 },
      { key: 'status', header: 'Estado', kind: 'status', width: 128, essential: true },
      { key: 'margin', header: 'Margen', kind: 'percent', decimals: 1, width: 88 },
      { key: 'owner', header: 'Responsable', kind: 'text', width: 120 },
      { key: 'date', header: 'Fecha', kind: 'date', width: 104 },
      { key: 'amount', header: 'Importe', kind: 'money', width: 108 },
    ],
  },
  {
    key: 'rfq', label: 'RFQ', noun: 'petición de oferta', facets: [OPEN_FACETS[0]!, OPEN_FACETS[1]!, { key: 'supplier', label: 'Proveedor' }], views: [OPEN, ALL],
    rows: build(12, 53, [['Pendiente', 'warning', 'Abierto'], ['Respondida', 'success', 'Abierto'], ['Caducada', 'neutral', 'Cerrado']], (i, r) => ({
      code: `RFQ-2026-${num(96 - i)}`, supplier: at(SUPPLIERS, r), caseCode: expedientes[i === 3 ? 0 : i + 2]!.code, reference: String(expedientes[i === 3 ? 0 : i + 2]!['reference']), days: int(r, 2, 21), date: daysAgo(1 + i), amount: money(r, 120, 3900),
    })),
    columns: [
      { key: 'code', header: 'RFQ', kind: 'code', width: 124, essential: true },
      { key: 'supplier', header: 'Proveedor', kind: 'text', essential: true },
      { key: 'caseCode', header: 'Expediente', kind: 'code', width: 132 },
      { key: 'reference', header: 'Referencia', kind: 'ref', width: 170 },
      { key: 'status', header: 'Estado', kind: 'status', width: 124, essential: true },
      { key: 'days', header: 'Plazo (días)', kind: 'number', width: 108 },
      { key: 'date', header: 'Enviada', kind: 'date', width: 104 },
      { key: 'amount', header: 'Mejor precio', kind: 'money', width: 120 },
    ],
  },
  {
    key: 'compras', label: 'Compras', noun: 'pedido de compra', facets: [OPEN_FACETS[0]!, OPEN_FACETS[1]!, { key: 'type', label: 'Tipo' }], views: [OPEN, ALL],
    rows: build(18, 71, [['Pedido', 'info', 'Abierto'], ['En tránsito', 'info', 'Abierto'], ['Con retraso', 'warning', 'Abierto'], ['Recibido', 'success', 'Cerrado']], (i, r) => ({
      code: `PC-2026-${num(212 - i)}`, supplier: at(SUPPLIERS, r), type: at(['Material', 'Taller externo', 'Transporte'], r), caseCode: expedientes[i + 4]!.code, owner: at(OWNERS, r), date: daysAgo(i), amount: money(r, 20, 2900),
    })),
    columns: [
      { key: 'code', header: 'Pedido', kind: 'code', width: 124, essential: true },
      { key: 'supplier', header: 'Proveedor', kind: 'text', essential: true },
      { key: 'type', header: 'Tipo', kind: 'text', width: 124 },
      { key: 'caseCode', header: 'Expediente', kind: 'code', width: 132 },
      { key: 'status', header: 'Estado', kind: 'status', width: 126, essential: true },
      { key: 'owner', header: 'Responsable', kind: 'text', width: 120 },
      { key: 'date', header: 'Fecha', kind: 'date', width: 104 },
      { key: 'amount', header: 'Importe', kind: 'money', width: 104 },
    ],
  },
  {
    key: 'albaranes', label: 'Albaranes', noun: 'albarán', facets: [OPEN_FACETS[0]!, OPEN_FACETS[1]!, { key: 'direction', label: 'Sentido' }], views: [OPEN, ALL],
    rows: build(37, 89, [['Preparado', 'info', 'Abierto'], ['En tránsito', 'info', 'Abierto'], ['Entregado', 'success', 'Cerrado'], ['Recibido', 'success', 'Cerrado']], (i, r) => ({
      code: `ALB-2026-${num(412 - i)}`, direction: i === 0 ? 'Entrada' : at(['Entrada', 'Salida'], r), customer: String(expedientes[i]!['customer']), caseCode: expedientes[i]!.code, carrier: at(['Transporte 24 h', 'Recoge el cliente', 'Reparto propio'], r), packages: int(r, 1, 4), date: daysAgo(5 + i * 0.6),
    })),
    columns: [
      { key: 'code', header: 'Albarán', kind: 'code', width: 124, essential: true },
      { key: 'direction', header: 'Sentido', kind: 'text', width: 96 },
      { key: 'customer', header: 'Cliente', kind: 'text', essential: true },
      { key: 'caseCode', header: 'Expediente', kind: 'code', width: 132 },
      { key: 'carrier', header: 'Transporte', kind: 'text', width: 140 },
      { key: 'status', header: 'Estado', kind: 'status', width: 120, essential: true },
      { key: 'packages', header: 'Bultos', kind: 'number', width: 84 },
      { key: 'date', header: 'Fecha', kind: 'date', width: 104 },
    ],
  },
  {
    key: 'campo', label: 'Campo', noun: 'intervención', facets: [OPEN_FACETS[0]!, OPEN_FACETS[1]!, { key: 'technician', label: 'Técnico' }], views: [OPEN, ALL],
    rows: intervenciones,
    columns: [
      { key: 'code', header: 'Intervención', kind: 'code', width: 126, essential: true },
      { key: 'customer', header: 'Cliente', kind: 'text', essential: true },
      { key: 'service', header: 'Servicio', kind: 'text', width: 180 },
      { key: 'technician', header: 'Técnico', kind: 'text', width: 110 },
      { key: 'status', header: 'Estado', kind: 'status', width: 120, essential: true },
      { key: 'hours', header: 'Horas', kind: 'number', decimals: 1, width: 80 },
      { key: 'date', header: 'Fecha', kind: 'date', width: 104 },
      { key: 'amount', header: 'Importe', kind: 'money', width: 108 },
    ],
  },
  {
    key: 'clientes', label: 'Clientes', noun: 'cliente', facets: [{ key: 'status', label: 'Estado' }, { key: 'tier', label: 'Tipo' }], views: [{ id: 'active', label: 'Activos', filters: { status: 'Activo' } }, ALL],
    rows: clientes,
    columns: [
      { key: 'code', header: 'Código', kind: 'code', width: 104, essential: true },
      { key: 'name', header: 'Cliente', kind: 'text', essential: true },
      { key: 'tier', header: 'Tipo', kind: 'text', width: 140 },
      { key: 'status', header: 'Estado', kind: 'status', width: 150, essential: true },
      { key: 'open', header: 'Exp. abiertos', kind: 'number', width: 116 },
      { key: 'credit', header: 'Crédito usado', kind: 'percent', width: 120 },
      { key: 'date', header: 'Último pedido', kind: 'date', width: 118 },
      { key: 'amount', header: 'Facturación 2026', kind: 'money', width: 144 },
    ],
  },
  {
    key: 'proveedores', label: 'Proveedores', noun: 'proveedor', facets: [{ key: 'status', label: 'Estado' }, { key: 'channel', label: 'Canal' }], views: [{ id: 'approved', label: 'Homologados', filters: { status: 'Homologado' } }, ALL],
    rows: build(16, 113, [['Homologado', 'success', 'Abierto'], ['Homologado', 'success', 'Abierto'], ['En evaluación', 'info', 'Abierto'], ['Bloqueado', 'danger', 'Cerrado']], (i, r) => ({
      code: `PRV-${num(316 - i)}`, name: `Proveedor ${num(16 - i, 2)}`, channel: at(['Canal oficial', 'Mercado UE', 'Stock internacional', 'Taller externo'], r), otd: int(r, 71, 99), days: int(r, 2, 18), date: day(r, 45), amount: money(r, 900, 42000),
    })),
    columns: [
      { key: 'code', header: 'Código', kind: 'code', width: 104, essential: true },
      { key: 'name', header: 'Proveedor', kind: 'text', essential: true },
      { key: 'channel', header: 'Canal', kind: 'text', width: 160 },
      { key: 'status', header: 'Estado', kind: 'status', width: 134, essential: true },
      { key: 'otd', header: 'Entregas a tiempo', kind: 'percent', width: 140 },
      { key: 'days', header: 'Plazo medio (días)', kind: 'number', width: 146 },
      { key: 'date', header: 'Último pedido', kind: 'date', width: 118 },
      { key: 'amount', header: 'Compras 2026', kind: 'money', width: 126 },
    ],
  },
];

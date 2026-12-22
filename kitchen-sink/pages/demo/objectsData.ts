/** Nueve objetos del ERP con datos ficticios y deterministas (misma semilla, mismas filas). */
import type { StatusTone } from '@ds';
import { CASES, linesFor, makeCase, type CaseRecord } from './caseData';
import { computeEconomics, type QuoteLine } from './quoteEngine';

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

type Status = [label: string, tone: ObjectRow['tone'], scope: 'Abierto' | 'Cerrado'];

/** Generador congruencial: estable entre recargas y entre navegadores. */
function random(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

const CUSTOMERS = ['Cliente Industrial 014', 'Distribuidor Norte 003', 'Mantenimiento Sur 021', 'Cliente Industrial 007', 'Distribuidor Este 011', 'Cliente Final 102', 'Cliente Industrial 032', 'Mantenimiento Centro 009', 'Distribuidor Levante 018', 'Cliente Final 087'];
const SUPPLIERS = ['Proveedor 12', 'Proveedor 27', 'Proveedor 31', 'Proveedor 04', 'Proveedor 19', 'Taller externo 02', 'Taller externo 05'];
const REFS = ['6SN1118-0DH21-0AA0', '6SL3120-1TE21-0AA3', 'A06B-6079-H106', 'EVS9324-ES', '6SE7022-6TC61', '3RW4027-1BB14', '6ES7138-4CA01-0AA0', '1FK7063-5AF71-1KA0'];
const OWNERS = ['Comercial 01', 'Comercial 02', 'Comercial 03', 'Admin SAT 01'];
const DEPTS = ['SAT Electrónica', 'SAT Electrónica', 'SAT Electrónica', 'Motores'];
const PRIORITIES = ['Normal', 'Normal', 'Urgente', 'Máquina parada', 'Reparación directa'];

const at = <T,>(list: readonly T[], r: () => number): T => list[Math.floor(r() * list.length)]!;
const int = (r: () => number, min: number, max: number) => Math.floor(min + r() * (max - min + 1));
const money = (r: () => number, min: number, max: number) => Math.round((min + r() * (max - min)) * 20) / 20;
const daysAgo = (n: number): string => new Date(Date.UTC(2026, 11, 22) - Math.round(n) * 86_400_000).toISOString().slice(0, 10);
const day = (r: () => number, back: number): string => daysAgo(int(r, 0, back));
const plusDays = (iso: string, n: number): string => new Date(Date.parse(iso) + n * 86_400_000).toISOString().slice(0, 10);
const num = (n: number, digits = 4) => String(n).padStart(digits, '0');

function build(count: number, seed: number, statuses: readonly Status[], row: (i: number, r: () => number) => { code: string } & Record<string, string | number>): ObjectRow[] {
  const r = random(seed);
  return Array.from({ length: count }, (_, i) => {
    const [status, tone, scope] = at(statuses, r);
    const data = row(i, r);
    return { status, tone, scope, ...data, id: data.code };
  });
}

const OPEN_FACETS = [
  { key: 'scope', label: 'Situación' },
  { key: 'status', label: 'Estado' },
  { key: 'owner', label: 'Responsable' },
];
const ALL: SavedView = { id: 'all', label: 'Todos', filters: {} };
const OPEN: SavedView = { id: 'open', label: 'Abiertos', filters: { scope: 'Abierto' } };

const expedientes = build(64, 11, [
  ['Pend. presupuesto', 'warning', 'Abierto'], ['Pend. información', 'info', 'Abierto'], ['Pend. respuesta', 'warning', 'Abierto'], ['Aceptado', 'success', 'Abierto'],
  ['Pend. material', 'info', 'Abierto'], ['Reparado', 'success', 'Abierto'], ['Finalizado', 'neutral', 'Cerrado'],
], (i, r) => {
  const known = CASES[i];
  const base = { code: `RMA-2026-${num(153 - i)}`, customer: at(CUSTOMERS, r), reference: at(REFS, r), priority: at(PRIORITIES, r), dept: at(DEPTS, r), owner: at(OWNERS, r), date: daysAgo(6 + (i - CASES.length) * 0.6), amount: money(r, 180, 5200) };
  return known
    ? { ...base, code: known.code, customer: known.customer.name, reference: known.equipment.reference, priority: known.priority.label, dept: 'SAT Electrónica', owner: known.owners.commercial, status: known.status.label, tone: known.status.tone, scope: 'Abierto', date: '2026-12-17' }
    : base;
});

const STEP: Record<string, number> = { 'Pend. información': 1, 'Pend. presupuesto': 2, 'Pend. respuesta': 3, Aceptado: 4, 'Pend. material': 5, Reparado: 6, Finalizado: 7 };
const stepOf = (row: ObjectRow): number => CASES.find((c) => c.code === row.code)?.step ?? STEP[row.status] ?? 0;

/** Partidas de cada expediente: ya emitidas superan el suelo; en borrador, no. El importe de la fila sale de ellas. */
const LINES = new Map<string, QuoteLine[]>();
for (const row of expedientes) {
  const spread = (Number(row.code.slice(-2)) % 9) / 100;
  const lines = CASES.find((c) => c.code === row.code)?.lines ?? linesFor(Number(row['amount']), stepOf(row) > 2 ? 0.7 + spread : 0.94 + spread);
  LINES.set(row.code, lines);
  row['amount'] = computeEconomics(lines).net;
}

/** Un presupuesto por expediente, con su mismo importe. Los de la demo conservan su número. */
const presupuestos = build(41, 37, [['', 'neutral', 'Abierto']], (i) => {
  const code = `PRE-8-2026-${num(288 - i)}`;
  const known = CASES.find((c) => c.quoteNumber === code);
  const owner = expedientes.find((e) => e.code === known?.code) ?? expedientes[i + 5]!;
  const econ = computeEconomics(LINES.get(owner.code)!);
  const step = stepOf(owner);
  const [status, tone] = step < 2 ? ['Borrador', 'neutral'] : step === 2 ? ['Bajo el suelo', 'warning'] : step === 3 ? ['Emitido', 'info'] : ['Aceptado', 'success'];
  return { code, customer: owner['customer']!, caseCode: owner.code, status: status!, tone: tone!, scope: step > 3 ? 'Cerrado' : 'Abierto', margin: Number(((econ.margin ?? 0) * 100).toFixed(1)), owner: owner['owner']!, date: [daysAgo(1 + i * 0.6), plusDays(String(owner['date']), 2)].sort()[1]!, amount: econ.net };
});

const PRIORITY: Record<string, CaseRecord['priority']> = Object.fromEntries(CASES.map((c) => [c.priority.label, c.priority]));

/** Ficha completa de un expediente del listado, coherente con lo que mostraba su fila. */
export function caseFromCode(code: string): CaseRecord {
  const known = CASES.find((c) => c.code === code);
  const row = expedientes.find((e) => e.code === code);
  if (known || !row) return known ?? makeCase({ code });
  const base = makeCase({ code });
  const text = (k: string) => String(row[k]);
  return {
    ...base,
    status: { label: row.status, tone: row.tone },
    priority: PRIORITY[text('priority')] ?? base.priority,
    step: stepOf(row),
    lines: LINES.get(code)!,
    customer: { ...base.customer, name: text('customer'), contact: 'Compras', phone: '+34 900 000 000', email: 'compras@cliente.example' },
    equipment: { ...base.equipment, name: 'Equipo industrial', reference: text('reference'), serial: `SN-${code.slice(-4)}` },
    owners: { ...base.owners, commercial: text('owner'), since: text('date').split('-').reverse().join('/') },
    credit: { used: 1800, limit: 12000 },
    quoteNumber: String(presupuestos.find((q) => q['caseCode'] === code)?.code ?? base.quoteNumber),
  };
}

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
    rows: build(23, 23, [['En estudio', 'info', 'Abierto'], ['Enviada', 'warning', 'Abierto'], ['Ganada', 'success', 'Cerrado'], ['Perdida', 'neutral', 'Cerrado']], (i, r) => ({
      code: `COM-2026-${num(140 - i)}`, customer: at(CUSTOMERS, r), reference: at(REFS, r), via: at(['Nuevo', 'Rehabilitado', 'Intercambio'], r), owner: at(OWNERS, r), date: daysAgo(1 + i * 1.2), amount: money(r, 400, 9800),
    })),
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
    rows: build(7, 97, [['Planificada', 'info', 'Abierto'], ['En curso', 'warning', 'Abierto'], ['Cerrada', 'success', 'Cerrado']], (i, r) => ({
      code: `INT-2026-${num(58 - i)}`, customer: at(CUSTOMERS, r), service: at(['Puesta en marcha', 'Diagnóstico en planta', 'Sustitución de motor'], r), technician: at(['Técnico 03', 'Técnico 05', 'Técnico 08'], r), hours: int(r, 4, 32) / 2, date: daysAgo(i * 2), amount: money(r, 280, 2400),
    })),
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
    rows: build(58, 101, [['Activo', 'success', 'Abierto'], ['Activo', 'success', 'Abierto'], ['Riesgo de crédito', 'warning', 'Abierto'], ['Inactivo', 'neutral', 'Cerrado']], (i, r) => ({
      code: `CLI-${num(1058 - i)}`, name: `${at(['Cliente Industrial', 'Distribuidor', 'Mantenimiento', 'Cliente Final'], r)} ${num(58 - i, 3)}`, tier: at(['Final recurrente', 'Final top', 'Distribuidor', 'Mantenimiento'], r), open: int(r, 0, 9), credit: int(r, 5, 96), date: day(r, 60), amount: money(r, 1200, 86000),
    })),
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

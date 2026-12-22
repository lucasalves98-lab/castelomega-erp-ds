/**
 * Libro único de casos de la demo (ficticio y determinista). De aquí salen el
 * listado de Objetos, el histórico de cliente y material, la facturación, la
 * conversión de soporte y las bandas de precio: una cifra, un origen.
 */
import type { StatusTone } from '@ds';
import { CASES, linesFor } from './caseData';
import { RESULT_LABEL, type CaseKind, type SupportResult } from './caseFlow';
import type { ObjectRow } from './objectsData';
import { computeEconomics, type QuoteLine } from './quoteEngine';

type Tone = StatusTone | 'neutral';
type Status = [label: string, tone: Tone, scope: 'Abierto' | 'Cerrado'];

/** Generador congruencial: estable entre recargas y entre navegadores. */
export function random(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

export const CUSTOMERS = ['Cliente Industrial 014', 'Distribuidor Norte 003', 'Mantenimiento Sur 021', 'Cliente Industrial 007', 'Distribuidor Este 011', 'Cliente Final 102', 'Cliente Industrial 032', 'Mantenimiento Centro 009', 'Distribuidor Levante 018', 'Cliente Final 087'];
/** Referencias con su precio de reparación habitual: los importes giran a su alrededor. */
export const REF_PRICE: Record<string, number> = {
  '6SN1118-0DH21-0AA0': 1145, '6SL3120-1TE21-0AA3': 2480, 'A06B-6079-H106': 860, 'EVS9324-ES': 1890, '6SE7022-6TC61': 1320, '3RW4027-1BB14': 340, '6ES7138-4CA01-0AA0': 260, '1FK7063-5AF71-1KA0': 1680,
};
export const REFS = Object.keys(REF_PRICE);
export const OWNERS = ['Comercial 01', 'Comercial 02', 'Comercial 03', 'Admin SAT 01'];
const DEPTS = ['SAT Electrónica', 'SAT Electrónica', 'SAT Electrónica', 'Motores'];
const PRIORITIES = ['Normal', 'Normal', 'Urgente', 'Máquina parada', 'Reparación directa'];

export const TODAY = Date.UTC(2026, 11, 22);
const DAY = 86_400_000;
const cents = (n: number) => Math.round(n * 100) / 100;
export const at = <T,>(list: readonly T[], r: () => number): T => list[Math.floor(r() * list.length)]!;
export const int = (r: () => number, min: number, max: number) => Math.floor(min + r() * (max - min + 1));
export const money = (r: () => number, min: number, max: number) => Math.round((min + r() * (max - min)) * 20) / 20;
export const daysAgo = (n: number): string => new Date(TODAY - Math.round(n) * DAY).toISOString().slice(0, 10);
export const day = (r: () => number, back: number): string => daysAgo(int(r, 0, back));
export const plusDays = (iso: string, n: number): string => new Date(Date.parse(iso) + n * DAY).toISOString().slice(0, 10);
export const daysSince = (iso: string): number => Math.round((TODAY - Date.parse(iso)) / DAY);
export const num = (n: number, digits = 4) => String(n).padStart(digits, '0');
export const dateEs = (iso: string) => iso.split('-').reverse().join('/');

export function build(count: number, seed: number, statuses: readonly Status[], row: (i: number, r: () => number) => { code: string } & Record<string, string | number>): ObjectRow[] {
  const r = random(seed);
  return Array.from({ length: count }, (_, i) => {
    const [status, tone, scope] = at(statuses, r);
    const data = row(i, r);
    return { status, tone, scope, ...data, id: data.code };
  });
}

export const expedientes = build(64, 11, [
  ['Pend. presupuesto', 'warning', 'Abierto'], ['Pend. información', 'info', 'Abierto'], ['Pend. respuesta', 'warning', 'Abierto'], ['Aceptado', 'success', 'Abierto'],
  ['Pend. material', 'info', 'Abierto'], ['Reparado', 'success', 'Abierto'], ['Finalizado', 'neutral', 'Cerrado'],
], (i, r) => {
  const known = CASES[i];
  const reference = at(REFS, r);
  const base = { code: `RMA-2026-${num(153 - i)}`, customer: at(CUSTOMERS, r), reference, priority: at(PRIORITIES, r), dept: at(DEPTS, r), owner: at(OWNERS, r), date: daysAgo(6 + (i - CASES.length) * 0.6), amount: money(r, 0.86 * REF_PRICE[reference]!, 1.14 * REF_PRICE[reference]!) };
  return known
    ? { ...base, code: known.code, customer: known.customer.name, reference: known.equipment.reference, priority: known.priority.label, dept: 'SAT Electrónica', owner: known.owners.commercial, status: known.status.label, tone: known.status.tone, scope: 'Abierto', date: '2026-12-17' }
    : base;
});

const STEP: Record<string, number> = { 'Pend. información': 1, 'Pend. presupuesto': 2, 'Pend. respuesta': 3, Aceptado: 4, 'Pend. material': 5, Reparado: 6, Finalizado: 7 };
const stepOf = (row: ObjectRow): number => CASES.find((c) => c.code === row.code)?.step ?? STEP[row.status] ?? 0;

/** Partidas de cada expediente: ya emitidas superan el suelo; en borrador, no. El importe de la fila sale de ellas. */
export const LINES = new Map<string, QuoteLine[]>();
for (const row of expedientes) {
  const spread = (Number(row.code.slice(-2)) % 9) / 100;
  const lines = CASES.find((c) => c.code === row.code)?.lines ?? linesFor(Number(row['amount']), stepOf(row) > 2 ? 0.7 + spread : 0.94 + spread);
  LINES.set(row.code, lines);
  row['amount'] = computeEconomics(lines).net;
}

/** Un presupuesto por expediente, con su mismo importe. Los de la demo conservan su número. */
const taken = new Set(CASES.map((c) => c.quoteNumber));
const free = Array.from({ length: 64 }, (_, i) => `PRE-8-2026-${num(288 - i)}`).filter((c) => !taken.has(c));
export const presupuestos: ObjectRow[] = expedientes
  .map((owner) => {
    const code = CASES.find((c) => c.code === owner.code)?.quoteNumber ?? free.shift()!;
    const econ = computeEconomics(LINES.get(owner.code)!);
    const step = stepOf(owner);
    const [status, tone]: [string, Tone] = step < 2 ? ['Borrador', 'neutral'] : step === 2 ? ['Bajo el suelo', 'warning'] : step === 3 ? ['Emitido', 'info'] : ['Aceptado', 'success'];
    return { id: code, code, customer: owner['customer']!, caseCode: owner.code, status, tone, scope: step > 3 ? 'Cerrado' : 'Abierto', margin: Number((econ.margin * 100).toFixed(1)), owner: owner['owner']!, date: plusDays(String(owner['date']), 2), amount: econ.net };
  })
  .sort((a, b) => b.code.localeCompare(a.code));

export const ofertas = build(23, 23, [['En estudio', 'info', 'Abierto'], ['Enviada', 'warning', 'Abierto'], ['Ganada', 'success', 'Cerrado'], ['Perdida', 'neutral', 'Cerrado']], (i, r) => {
  const reference = at(REFS, r);
  return { code: `COM-2026-${num(140 - i)}`, customer: at(CUSTOMERS, r), reference, via: at(['Nuevo', 'Rehabilitado', 'Intercambio'], r), owner: at(OWNERS, r), date: daysAgo(1 + i * 1.2), amount: money(r, 1.1 * REF_PRICE[reference]!, 2.4 * REF_PRICE[reference]!) };
});

export const intervenciones = build(7, 97, [['Planificada', 'info', 'Abierto'], ['En curso', 'warning', 'Abierto'], ['Cerrada', 'success', 'Cerrado']], (i, r) => ({
  code: `INT-2026-${num(58 - i)}`, customer: at(CUSTOMERS, r), service: at(['Puesta en marcha', 'Diagnóstico en planta', 'Sustitución de motor'], r), technician: at(['Técnico 03', 'Técnico 05', 'Técnico 08'], r), hours: int(r, 4, 32) / 2, date: daysAgo(i * 2), amount: money(r, 280, 2400),
}));

/* ── Contactos ─────────────────────────────────────────────────────── */
const PEOPLE = [['Ana Ruiz', 'Marc Soler', 'Óscar Peña'], ['Laura Vidal', 'Iván Prieto', 'Sara Conde'], ['Nuria Costa', 'Pablo Serra', 'Hugo Ferrer'], ['Elena Marín', 'Jordi Roca', 'Clara Vives']] as const;
/** [compras, mantenimiento, administración, técnico de planta] de cada empresa. */
export function peopleOf(company: string): readonly [string, string, string, string] {
  const buyer = CASES.find((c) => c.customer.name === company)?.customer.contact ?? 'Compras';
  return [buyer, ...PEOPLE[Number(company.slice(-3)) % PEOPLE.length]!];
}

/* ── Libro de casos ────────────────────────────────────────────────── */
export type QuoteState = 'Borrador' | 'Pendiente' | 'Aceptado' | 'Rechazado' | 'Vencido';
export type BusinessLine = 'Reparación' | 'Intercambio' | 'Suministro' | 'Campo';

export interface CaseQuote {
  code: string;
  state: QuoteState;
  amount: number;
  cost: number;
  /** Margen neto al presupuestar y al cerrar (fracción). */
  planned: number;
  real: number;
  validUntil: string;
  reason: string | null;
}

export interface CaseRow {
  id: string;
  code: string;
  previousCodes: string[];
  kind: CaseKind;
  originKind: 'soporte_tecnico' | null;
  customer: string;
  contact: string;
  reference: string;
  serial: string;
  status: string;
  tone: Tone;
  open: boolean;
  /** Entrada, ISO. */
  date: string;
  owner: string;
  line: BusinessLine | null;
  quote: CaseQuote | null;
  /** Minutos de soporte sin cargo y su resultado. */
  minutes: number;
  result: SupportResult | null;
  /** Mismo nº de serie que un caso anterior. */
  repeat: boolean;
  /** Entró dentro de los 6 meses de garantía de la reparación previa. */
  warranty: boolean;
}

const REASONS = ['Precio', 'Plazo de entrega', 'Compra equipo nuevo', 'Sin presupuesto este año', 'Reparado por otro proveedor'];
const SERIAL_PREFIX: Record<string, string> = {
  '6SN1118-0DH21-0AA0': 'T-J1704', '6SL3120-1TE21-0AA3': 'XAN905-00', 'A06B-6079-H106': 'V1234', 'EVS9324-ES': '13101234', '6SE7022-6TC61': 'D-A9900', '3RW4027-1BB14': 'LQ-88', '6ES7138-4CA01-0AA0': 'S-C2X', '1FK7063-5AF71-1KA0': 'YF-F6',
};
const serialOf = (reference: string, n: number) => `${SERIAL_PREFIX[reference]}${num(1000 + n * 37)}`;

const COMMISSION = 0.05; // comisión 3 % + rappel 2 %, como en quoteEngine
function quote(code: string, state: QuoteState, amount: number, planned: number, drift: number, date: string, reason: string | null): CaseQuote {
  return { code, state, amount, planned, real: planned - drift, cost: cents(amount * (1 - COMMISSION - (planned - drift))), validUntil: plusDays(date, 30), reason };
}

const blank = { previousCodes: [] as string[], originKind: null, minutes: 0, result: null, repeat: false, warranty: false, quote: null, line: null };

function ledger(): CaseRow[] {
  const r = random(577);
  const rows: CaseRow[] = [];
  // Peso extra para el cliente y la referencia protagonistas.
  const someone = () => (r() < 0.24 ? CUSTOMERS[0]! : at(CUSTOMERS, r));
  const something = () => (r() < 0.22 ? REFS[0]! : at(REFS, r));
  const person = (company: string) => peopleOf(company)[at([0, 1, 1, 3, 3, 2], r)]!;
  const outcome = (): [QuoteState, string | null] => {
    const p = r();
    return p < 0.66 ? ['Aceptado', null] : p < 0.89 ? ['Rechazado', at(REASONS, r)] : ['Vencido', null];
  };

  for (const e of expedientes) {
    const [customer, reference, date] = [String(e['customer']), String(e['reference']), String(e['date'])];
    const p = presupuestos.find((q) => q['caseCode'] === e.code)!;
    const planned = Number(p['margin']) / 100;
    const known = CASES.find((c) => c.code === e.code);
    const state: QuoteState = p.status === 'Aceptado' ? 'Aceptado' : p.status === 'Emitido' ? 'Pendiente' : 'Borrador';
    rows.push({
      ...blank, id: e.code, code: e.code, kind: 'rma', customer, reference, date, owner: String(e['owner']), contact: known ? known.customer.contact : person(customer), serial: known?.equipment.serial ?? serialOf(reference, int(r, 1, 260)),
      status: e.status, tone: e.tone, open: e.scope === 'Abierto', line: 'Reparación', quote: quote(p.code, state, Number(e['amount']), planned, r() * 0.05 - 0.01, date, null),
    });
  }
  for (const o of ofertas) {
    const [customer, reference, date] = [String(o['customer']), String(o['reference']), String(o['date'])];
    const state: QuoteState = ({ 'En estudio': 'Borrador', Enviada: 'Pendiente', Ganada: 'Aceptado', Perdida: 'Rechazado' } as const)[o.status]!;
    rows.push({
      ...blank, id: o.code, code: o.code, kind: 'oferta', customer, reference, date, owner: String(o['owner']), contact: person(customer), serial: '', status: o.status, tone: o.tone, open: o.scope === 'Abierto',
      line: o['via'] === 'Intercambio' ? 'Intercambio' : 'Suministro', quote: quote(o.code.replace('COM', 'PRE-1'), state, Number(o['amount']), 0.41 + r() * 0.06, r() * 0.04, date, state === 'Rechazado' ? at(REASONS, r) : null),
    });
  }
  for (const f of intervenciones) {
    const [customer, date] = [String(f['customer']), String(f['date'])];
    rows.push({ ...blank, id: f.code, code: f.code, kind: 'intervencion_campo', customer, reference: something(), date, owner: String(f['technician']), contact: person(customer), serial: '', status: f.status, tone: f.tone, open: f.scope === 'Abierto', line: 'Campo', quote: quote(f.code.replace('INT', 'PRE-4'), 'Aceptado', Number(f['amount']), 0.44, r() * 0.05, date, null) });
  }

  // Archivo del año: numeración y fechas descienden a la vez desde donde acaba lo reciente.
  const archive = (prefix: string, count: number, from: number, span: number, make: (code: string, date: string) => Partial<CaseRow> & Pick<CaseRow, 'kind' | 'status'>) => {
    for (let n = count; n > 0; n--) {
      const code = `${prefix}-2026-${num(n)}`;
      const date = daysAgo(from + ((count - n) * span) / count);
      const customer = someone();
      rows.push({ ...blank, id: code, code, customer, contact: person(customer), reference: something(), serial: '', tone: 'neutral', open: false, date, owner: at(OWNERS, r), ...make(code, date) });
    }
  };
  const priced = (prefix: string, line: BusinessLine, low: number, high: number) => (code: string, date: string): Partial<CaseRow> => {
    const reference = something();
    const [state, reason] = outcome();
    const amount = cents((low + r() * (high - low)) * REF_PRICE[reference]! * (state === 'Aceptado' ? 1 : 1.12));
    return { reference, line, quote: quote(code.replace(/^[A-Z]+/, prefix), state, amount, 0.41 + r() * 0.08, r() * 0.06 - 0.01, date, reason) };
  };
  const ended = (row: Partial<CaseRow>, won: string, lost: string) => (row.quote!.state === 'Aceptado' ? won : row.quote!.state === 'Vencido' ? 'Presupuesto vencido' : lost);
  archive('RMA', 89, 43, 312, (code, date) => {
    const row = priced('PRE-8', 'Reparación', 0.86, 1.14)(code, date);
    return { ...row, kind: 'rma', serial: serialOf(row.reference!, int(r, 1, 260)), status: ended(row, 'Finalizado', 'Devuelto sin reparar') };
  });
  archive('COM', 117, 30, 320, (code, date) => {
    const row = priced('PRE-1', r() < 0.45 ? 'Intercambio' : 'Suministro', 1.1, 2.2)(code, date);
    return { ...row, kind: 'oferta', status: ended(row, 'Ganada', 'Perdida') };
  });
  archive('INT', 51, 16, 330, (code, date) => ({ kind: 'intervencion_campo', status: 'Cerrada', line: 'Campo', quote: quote(code.replace('INT', 'PRE-4'), 'Aceptado', money(r, 280, 1500), 0.44, r() * 0.05, date, null) }));
  // Cada reclamación devuelve un equipo entregado en los meses anteriores.
  archive('REC', 6, 9, 330, (_, date) => {
    const before = rows.filter((x) => x.kind === 'rma' && x.quote?.state === 'Aceptado' && x.date < plusDays(date, -20) && x.date > plusDays(date, -170));
    const { customer, contact, reference, serial } = before.length ? at(before, r) : { ...rows.find((x) => x.kind === 'rma')!, serial: '' };
    return { kind: 'reclamacion', status: 'Resuelta en garantía', customer, contact, reference, serial, warranty: true };
  });

  // Soporte: lo convertido vive en el caso al que dio lugar; lo resuelto en remoto, en su propia fila.
  for (let n = 41; n > 0; n--) {
    const code = `SUP-2026-${num(n)}`;
    const date = daysAgo(4 + ((41 - n) * 340) / 41);
    const minutes = int(r, 3, 18) * 5;
    const target = r() < 0.5 ? rows.filter((x) => (x.kind === 'rma' || x.kind === 'oferta') && !x.originKind && !CASES.some((c) => c.code === x.code) && x.date >= date).sort((a, b) => a.date.localeCompare(b.date))[0] : undefined;
    if (target) {
      Object.assign(target, { originKind: 'soporte_tecnico', previousCodes: [code], minutes, result: target.kind === 'rma' ? 'convertido_rma' : 'convertido_oferta' } satisfies Partial<CaseRow>);
      continue;
    }
    const customer = someone();
    rows.push({ ...blank, id: code, code, kind: 'soporte_tecnico', customer, contact: person(customer), reference: something(), serial: '', status: RESULT_LABEL.resuelto_remoto, tone: 'success', open: false, date, owner: 'TEC-03', minutes, result: 'resuelto_remoto' });
  }

  // Reparación previa del equipo protagonista, ya fuera de garantía.
  const first = CASES[0]!;
  rows.push({ ...blank, id: 'RMA-2025-0731', code: 'RMA-2025-0731', kind: 'rma', customer: first.customer.name, contact: first.customer.contact, reference: first.equipment.reference, serial: first.equipment.serial, status: 'Finalizado', tone: 'neutral', open: false, date: '2025-10-21', owner: 'Comercial 02', line: 'Reparación', quote: quote('PRE-8-2025-1204', 'Aceptado', 1090, 0.44, 0.01, '2025-10-21', null) });

  // Reincidencia y garantía (6 meses de reparación), por orden de entrada.
  const last = new Map<string, CaseRow>();
  rows.sort((a, b) => a.date.localeCompare(b.date) || a.code.localeCompare(b.code));
  for (const row of rows) {
    if (!row.serial) continue;
    const key = `${row.reference}|${row.serial}`;
    const before = last.get(key);
    if (before) {
      row.repeat = true;
      if (before.quote?.state === 'Aceptado' && Date.parse(row.date) - Date.parse(before.date) < 183 * DAY) row.warranty = true;
    }
    last.set(key, row);
  }
  return rows.reverse();
}

/** Lo más reciente, primero. */
export const LEDGER: readonly CaseRow[] = ledger();
export const caseRow = (code: string): CaseRow | undefined => LEDGER.find((c) => c.code === code || c.previousCodes.includes(code));

/* ── Agregados ─────────────────────────────────────────────────────── */
export const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
export const sumOf = (rows: readonly CaseRow[], f: (q: CaseQuote) => number): number => rows.reduce((s, c) => s + (c.quote ? f(c.quote) : 0), 0);
export const inYear = (rows: readonly CaseRow[], year = 2026) => rows.filter((c) => c.date.startsWith(String(year)));
export const accepted = (rows: readonly CaseRow[]) => rows.filter((c) => c.quote?.state === 'Aceptado');
export const billed = (rows: readonly CaseRow[]) => sumOf(accepted(inYear(rows)), (q) => q.amount);
export const byMonth = (rows: readonly CaseRow[]): number[] => MONTHS.map((_, m) => Math.round(billed(rows.filter((c) => Number(c.date.slice(5, 7)) === m + 1))));
/** Aceptados sobre los que ya tienen respuesta (o han vencido). `null` sin datos. */
export function acceptance(rows: readonly CaseRow[]): number | null {
  const decided = rows.filter((c) => c.quote && ['Aceptado', 'Rechazado', 'Vencido'].includes(c.quote.state));
  return decided.length ? accepted(decided).length / decided.length : null;
}
/** Percentil por posición sobre valores ordenados. */
export function percentile(values: readonly number[], p: number): number | null {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length ? sorted[Math.round((sorted.length - 1) * p)]! : null;
}

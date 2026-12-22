/**
 * Ficha maestra de cada referencia (datos ficticios: no proceden del catálogo
 * de ningún fabricante) e indicadores calculados sobre el libro de casos.
 */
import type { StatusTone } from '@ds';
import { accepted, acceptance, at, byMonth, daysAgo, inYear, int, num, percentile, plusDays, random, sumOf, type BusinessLine, type CaseRow } from './history';

type Tone = StatusTone | 'neutral';
export type Lifecycle = 'Activo' | 'En cancelación' | 'Descatalogado' | 'Sin datos';
export const LIFECYCLE_TONE: Record<Lifecycle, Tone> = { Activo: 'success', 'En cancelación': 'info', Descatalogado: 'warning', 'Sin datos': 'neutral' };

export type UnitState = 'Nuevo' | 'RSE' | 'PS' | 'Reservado';
export const UNIT_STATES: readonly UnitState[] = ['Nuevo', 'RSE', 'PS', 'Reservado'];
/** Qué significa cada estado de una unidad serializada. */
export const UNIT_LABEL: Record<UnitState, string> = { Nuevo: 'Nuevo', RSE: 'RSE · listo para intercambio', PS: 'PS · por reparar', Reservado: 'Reservado' };
export const UNIT_TONE: Record<UnitState, Tone> = { Nuevo: 'success', RSE: 'info', PS: 'warning', Reservado: 'neutral' };

export interface Unit {
  id: string;
  serial: string;
  qr: string;
  location: string;
  state: UnitState;
  since: string;
  caseCode: string | null;
}
export type MovementType = 'Entrada' | 'Ubicación' | 'Picking' | 'Venta / Intercambio' | 'Expedición' | 'Cambio de estado';
export const MOVEMENT_TYPES: readonly MovementType[] = ['Entrada', 'Ubicación', 'Picking', 'Venta / Intercambio', 'Expedición', 'Cambio de estado'];
export interface Movement {
  id: string;
  date: string;
  type: MovementType;
  serial: string;
  operator: string;
  reason: string;
  document: string;
}
export interface Failure {
  code: string;
  label: string;
  /** Fracción de los casos con diagnóstico. */
  share: number;
}
export interface Part {
  id: string;
  code: string;
  label: string;
  quantity: number;
  drawer: number;
  min: number;
  cost: number;
}
export interface MarketOffer {
  id: string;
  source: string;
  kind: 'Portal' | 'Proveedor homologado' | 'Taller externo';
  condition: string;
  price: number;
  days: number;
  seen: string;
}

interface Seed {
  name: string;
  brand: string;
  family: string;
  type: string;
  lifecycle: Lifecycle;
  successors: { reference: string; relation: 'Sucesora' | 'Compatible' | 'Sustituta' }[];
  voltage: string;
  power: string;
  version: string;
  weight: string;
  volume: string;
  bench: string;
  repairRate: number;
  failures: [code: string, label: string, share: number][];
  /** nº de unidades por estado: [Nuevo, RSE, PS, Reservado]. */
  units: [number, number, number, number];
  /** Unidades RSE por debajo de las cuales se repone. */
  reorder: number;
  scarcity: number;
}

const DRIVE_FAILURES: Seed['failures'] = [
  ['F-DRV', 'Driver de puerta en cortocircuito', 0.34], ['F-CAP', 'Condensadores de bus degradados', 0.27], ['F-ENC', 'Conector de encoder con soldadura fría', 0.18], ['F-CTL', 'Fuente auxiliar fuera de rango', 0.12],
];
const MODULE_FAILURES: Seed['failures'] = [['F-ALI', 'Etapa de alimentación abierta', 0.46], ['F-CON', 'Contactos quemados', 0.31]];

const SEEDS: Record<string, Seed> = {
  '6SN1118-0DH21-0AA0': {
    name: 'SIMODRIVE 611 · regulación', brand: 'Siemens', family: 'Accionamientos', type: 'Tarjeta de regulación de 2 ejes', lifecycle: 'Descatalogado',
    successors: [{ reference: '6SN1118-0DM21-0AA0', relation: 'Compatible' }, { reference: '6SL3120-1TE21-0AA3', relation: 'Sucesora' }],
    voltage: '600 V DC (bus)', power: 'Según módulo de potencia', version: 'HW C · FW 11.02', weight: '0,6 kg', volume: '32 × 24 × 8 cm', bench: 'Banco 2 · útil SD-611', repairRate: 0.91,
    failures: DRIVE_FAILURES, units: [0, 0, 2, 1], reorder: 1, scarcity: 78,
  },
  '6SL3120-1TE21-0AA3': { name: 'SINAMICS S120 · módulo motor', brand: 'Siemens', family: 'Accionamientos', type: 'Módulo de potencia de 1 eje', lifecycle: 'En cancelación', successors: [{ reference: '6SL3120-1TE21-0AA4', relation: 'Sucesora' }], voltage: '600 V DC (bus)', power: '4,8 kW', version: 'HW B · FW 4.8', weight: '4,5 kg', volume: '45 × 35 × 20 cm', bench: 'Banco 1 · útil S120', repairRate: 0.86, failures: DRIVE_FAILURES, units: [1, 2, 2, 1], reorder: 2, scarcity: 46 },
  'A06B-6079-H106': { name: 'Amplificador servo', brand: 'FANUC', family: 'Accionamientos', type: 'Amplificador de 1 eje', lifecycle: 'Descatalogado', successors: [{ reference: 'A06B-6114-H106', relation: 'Sustituta' }], voltage: '283–325 V DC', power: '11,8 kW', version: 'HW 05', weight: '5,2 kg', volume: '45 × 35 × 20 cm', bench: 'Banco 3 · útil α', repairRate: 0.83, failures: DRIVE_FAILURES, units: [0, 1, 3, 0], reorder: 1, scarcity: 64 },
  'EVS9324-ES': { name: 'Servoconvertidor 9300', brand: 'Lenze', family: 'Accionamientos', type: 'Servoconvertidor', lifecycle: 'Descatalogado', successors: [{ reference: 'E94ASHE0074', relation: 'Sucesora' }], voltage: '400 V AC', power: '3 kW', version: 'HW 1A · FW 7.0', weight: '5,3 kg', volume: '45 × 35 × 20 cm', bench: 'Banco 1', repairRate: 0.79, failures: DRIVE_FAILURES, units: [0, 1, 1, 0], reorder: 1, scarcity: 58 },
  '6SE7022-6TC61': { name: 'MASTERDRIVES · convertidor', brand: 'Siemens', family: 'Accionamientos', type: 'Convertidor compacto', lifecycle: 'Descatalogado', successors: [{ reference: '6SL3120-1TE21-0AA3', relation: 'Sustituta' }], voltage: '400 V AC', power: '11 kW', version: 'HW E · FW 2.5', weight: '12 kg', volume: '60 × 40 × 30 cm', bench: 'Banco 1', repairRate: 0.88, failures: DRIVE_FAILURES, units: [0, 1, 2, 1], reorder: 1, scarcity: 61 },
  '3RW4027-1BB14': { name: 'Arrancador suave', brand: 'Siemens', family: 'Control de motor', type: 'Arrancador suave S0', lifecycle: 'En cancelación', successors: [{ reference: '3RW5055-6AB14', relation: 'Sucesora' }], voltage: '200–480 V AC', power: '15 kW', version: 'HW E08', weight: '0,8 kg', volume: '20 × 15 × 15 cm', bench: 'Banco 4', repairRate: 0.62, failures: MODULE_FAILURES, units: [3, 0, 1, 0], reorder: 1, scarcity: 22 },
  '6ES7138-4CA01-0AA0': { name: 'Módulo de potencia ET 200S', brand: 'Siemens', family: 'Periferia', type: 'Módulo de alimentación', lifecycle: 'En cancelación', successors: [{ reference: '6ES7193-6BP00', relation: 'Sustituta' }], voltage: '24 V DC', power: '10 A', version: 'HW 3', weight: '0,1 kg', volume: '10 × 10 × 5 cm', bench: 'Banco 4', repairRate: 0.54, failures: MODULE_FAILURES, units: [6, 0, 0, 0], reorder: 0, scarcity: 18 },
  '1FK7063-5AF71-1KA0': { name: 'Servomotor 1FK7', brand: 'Siemens', family: 'Motores', type: 'Servomotor síncrono', lifecycle: 'Activo', successors: [], voltage: '600 V DC (bus)', power: '2,3 kW', version: 'Eje liso, sin freno', weight: '11 kg', volume: '45 × 30 × 30 cm', bench: 'Banco de motores', repairRate: 0.93, failures: [['F-ROD', 'Rodamientos con holgura', 0.44], ['F-ENC', 'Encoder sin señal', 0.29], ['F-BOB', 'Derivación de bobinado a masa', 0.14]], units: [1, 1, 1, 0], reorder: 1, scarcity: 31 },
};
const NO_DATA: Seed = { name: 'Equipo sin ficha técnica', brand: '—', family: 'Sin clasificar', type: '—', lifecycle: 'Sin datos', successors: [], voltage: '—', power: '—', version: '—', weight: '—', volume: '—', bench: '—', repairRate: 0, failures: [], units: [0, 0, 0, 0], reorder: 0, scarcity: 0 };

const seedOf = (reference: string): Seed => SEEDS[reference] ?? NO_DATA;
export const materialName = (reference: string): string => seedOf(reference).name;

const PARTS: Record<string, Part[]> = {
  Accionamientos: [
    { id: 'b1', code: 'E-11820', label: 'Driver IGBT de puerta', quantity: 2, drawer: 14, min: 6, cost: 64.5 },
    { id: 'b2', code: 'E-10473', label: 'Condensador 470 µF / 450 V', quantity: 4, drawer: 22, min: 12, cost: 18.4 },
    { id: 'b3', code: 'E-10911', label: 'Relé de precarga 24 V', quantity: 1, drawer: 3, min: 5, cost: 7.2 },
    { id: 'b4', code: 'E-12035', label: 'Ventilador 60 × 60 mm', quantity: 1, drawer: 0, min: 4, cost: 11.9 },
    { id: 'b5', code: 'E-10288', label: 'Conector encoder X411', quantity: 1, drawer: 9, min: 4, cost: 5.6 },
  ],
  Motores: [
    { id: 'b1', code: 'M-6205', label: 'Rodamiento 6205 C3', quantity: 2, drawer: 18, min: 8, cost: 9.8 },
    { id: 'b2', code: 'M-0412', label: 'Encoder absoluto', quantity: 1, drawer: 1, min: 2, cost: 212 },
    { id: 'b3', code: 'M-0077', label: 'Retén de eje', quantity: 1, drawer: 11, min: 6, cost: 3.4 },
  ],
};
const SMALL_PARTS: Part[] = [{ id: 'b1', code: 'E-10044', label: 'Borna de potencia', quantity: 1, drawer: 8, min: 4, cost: 2.9 }, { id: 'b2', code: 'E-10310', label: 'Fusible interno', quantity: 1, drawer: 30, min: 10, cost: 0.8 }];

const SHELVES = ['1A-07', '2B-03', '3C-11', '4D-03', '4D-08', '1B-02'];
const OPERATORS = ['Almacén 01', 'Almacén 02', 'Técnico 03'];

function unitsOf(reference: string, open: readonly CaseRow[]): Unit[] {
  const r = random(reference.length * 131 + Number(reference.replace(/\D/g, '').slice(0, 6)));
  const reserved = [...open.filter((c) => c.kind === 'oferta'), ...open.filter((c) => c.status === 'Pend. material')];
  let taken = 0;
  return seedOf(reference).units.flatMap((count, s) =>
    Array.from({ length: count }, (_, i): Unit => {
      const state = UNIT_STATES[s]!;
      const serial = `ST-${reference.slice(0, 4)}-${num(210 + s * 20 + i, 4)}`;
      return { id: serial, serial, qr: `QR-${num(int(r, 2000, 9999))}`, location: at(SHELVES, r), state, since: daysAgo(int(r, 6, 210)), caseCode: state === 'Reservado' ? (reserved[taken++]?.code ?? null) : null };
    }),
  );
}

/** Entradas y salidas de los equipos de cliente (del libro) más las de las unidades propias. */
function movementsOf(rows: readonly CaseRow[], units: readonly Unit[]): Movement[] {
  const r = random(rows.length * 97 + 13);
  const out: Movement[] = [];
  const add = (date: string, type: MovementType, serial: string, reason: string, document: string) => {
    if (date <= '2026-12-22') out.push({ id: `mv${out.length}`, date, type, serial, operator: at(OPERATORS, r), reason, document });
  };
  for (const c of rows) {
    if (c.kind === 'rma' || c.kind === 'reclamacion') {
      add(c.date, 'Entrada', c.serial, 'Recepción de equipo de cliente', c.code);
      add(plusDays(c.date, 1), 'Ubicación', c.serial, `Estantería ${at(SHELVES, r)}`, c.code);
      if (!c.open) add(plusDays(c.date, 9), 'Expedición', c.serial, c.quote?.state === 'Aceptado' || c.warranty ? 'Equipo reparado' : 'Devolución sin reparar', c.code);
    } else if (c.line === 'Intercambio' && c.quote?.state === 'Aceptado') {
      const serial = `ST-${c.reference.slice(0, 4)}-${c.code.slice(-4)}`;
      add(plusDays(c.date, 1), 'Picking', serial, 'Unidad RSE para intercambio', c.code);
      add(plusDays(c.date, 1), 'Venta / Intercambio', serial, 'Intercambio con retorno a 12 días', c.code);
      add(plusDays(c.date, 2), 'Expedición', serial, 'Entrega en 24 h', c.code);
    }
  }
  for (const u of units) add(u.since, 'Cambio de estado', u.serial, `Pasa a ${u.state}`, u.caseCode ?? 'Inventario');
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

function marketOf(reference: string, base: number): MarketOffer[] {
  const s = seedOf(reference).scarcity;
  if (!s || !base) return [];
  const p = (k: number) => Math.round(base * k * 2) / 2;
  return [
    { id: 'k1', source: 'JC Electronics', kind: 'Portal', condition: 'Rehabilitado', price: p(1.1), days: 4, seen: daysAgo(1) },
    { id: 'k2', source: 'SparePartsNow', kind: 'Portal', condition: 'Usado', price: p(0.82), days: 6, seen: daysAgo(3) },
    { id: 'k3', source: 'DreamlandPLC', kind: 'Portal', condition: 'Nuevo sin caja', price: p(1.74), days: 9, seen: daysAgo(8) },
    { id: 'k4', source: 'eBay', kind: 'Portal', condition: 'Usado', price: p(0.61), days: 12, seen: daysAgo(2) },
    ...(seedOf(reference).lifecycle === 'Descatalogado' ? [] : [{ id: 'k5', source: 'Mall Siemens', kind: 'Portal' as const, condition: 'Nuevo', price: p(2.3), days: 15, seen: daysAgo(5) }]),
    { id: 'k6', source: 'Proveedor 27', kind: 'Proveedor homologado', condition: 'Rehabilitado', price: p(1.05), days: 4, seen: daysAgo(12) },
    { id: 'k7', source: 'Taller externo 02', kind: 'Taller externo', condition: 'Reparación externa', price: p(0.58), days: 7, seen: daysAgo(41) },
  ];
}

export interface Band {
  n: number;
  p25: number;
  p50: number;
  p75: number;
  p90: number;
}
function bandOf(rows: readonly CaseRow[]): Band | null {
  const values = rows.flatMap((c) => (c.quote ? [c.quote.amount] : []));
  if (!values.length) return null;
  const q = (p: number) => percentile(values, p)!;
  return { n: values.length, p25: q(0.25), p50: q(0.5), p75: q(0.75), p90: q(0.9) };
}

/** Mall Siemens no aparece si la referencia ya no está a la venta. */
export function materialProfile(reference: string, ledger: readonly CaseRow[]) {
  const seed = seedOf(reference);
  const rows = ledger.filter((c) => c.reference === reference);
  const year = inYear(rows);
  const repairs = rows.filter((c) => c.kind === 'rma');
  const diagnosed = repairs.filter((c) => !['Pend. información', 'Pend. recepción'].includes(c.status));
  const units = unitsOf(reference, rows.filter((c) => c.open));
  // Las intervenciones de campo facturan horas, no la referencia.
  const won = accepted(year.filter((c) => c.kind !== 'intervencion_campo'));
  const ytd = sumOf(won, (q) => q.amount);
  // La banda compara lo comparable: solo reparaciones, sin intercambio ni suministro.
  const quoted = repairs.filter((c) => c.quote);
  const band = { accepted: bandOf(accepted(quoted)), rejected: bandOf(quoted.filter((c) => c.quote!.state === 'Rechazado')) };
  const wonRepairs = accepted(repairs);
  const pvp = wonRepairs.length ? sumOf(wonRepairs, (q) => q.amount) / wonRepairs.length : null;
  const reports = repairs.filter((c) => !c.open && c.quote?.state === 'Aceptado').slice(0, seed.failures.length ? 3 : 0);
  const months = (line: BusinessLine) => byMonth(rows.filter((c) => c.line === line));
  const delivered = repairs.filter((c) => !c.open && c.quote?.state === 'Aceptado').length;
  const returned = rows.filter((c) => c.warranty).length;
  return {
    ...seed,
    reference,
    rows,
    documents: seed === NO_DATA ? [] : [
      { id: 'd1', name: `Datasheet ${reference}.pdf`, kind: 'Datasheet', size: '1,2 MB' },
      { id: 'd2', name: `Manual ${seed.name.split(' · ')[0]}.pdf`, kind: 'Manual', size: '8,6 MB' },
      { id: 'd3', name: `Esquema de pruebas · ${seed.bench.split(' · ')[0]}.pdf`, kind: 'Pruebas', size: '640 kB' },
    ],
    units,
    count: (state: UnitState) => units.filter((u) => u.state === state).length,
    movements: movementsOf(rows, units),
    failures: seed.failures.map(([code, label, share]): Failure & { cases: number } => ({ code, label, share, cases: Math.round(share * diagnosed.length) })),
    diagnosed: diagnosed.length,
    parts: seed === NO_DATA ? [] : (PARTS[seed.family] ?? SMALL_PARTS),
    hours: { diagnosis: 1.4, repair: 3.6, test: 0.9 },
    returnRate: delivered ? returned / delivered : null,
    returned, delivered,
    reports: reports.map((c, i) => ({ code: `D5-${c.code.slice(4)}`, caseCode: c.code, failure: seed.failures[i % seed.failures.length]![1], serial: c.serial })),
    ytd,
    mix: ([['Reparación', 'Reparación'], ['Intercambio', 'Intercambio'], ['Suministro', 'Venta']] as const).map(([line, label]) => {
      const own = accepted(year.filter((c) => c.line === line));
      return { label, amount: sumOf(own, (q) => q.amount), units: own.length, months: months(line) };
    }),
    band,
    pvp,
    cost: wonRepairs.length ? sumOf(wonRepairs, (q) => q.cost) / wonRepairs.length : null,
    margin: pvp ? sumOf(wonRepairs, (q) => q.amount * q.real) / sumOf(wonRepairs, (q) => q.amount) : null,
    acceptance: acceptance(quoted),
    market: marketOf(reference, band.accepted?.p50 ?? 0),
  };
}
export type MaterialProfile = ReturnType<typeof materialProfile>;

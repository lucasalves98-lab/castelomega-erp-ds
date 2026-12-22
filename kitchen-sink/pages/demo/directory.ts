/** Fichas de cliente y de material derivadas de las mismas filas que muestra Objetos. */
import type { StatusTone } from '@ds';
import { CASES, makeCase, type CaseRecord } from './caseData';
import { LINES, OBJECTS, expedientes, presupuestos, stepOf, type ObjectRow } from './objectsData';

type Tone = StatusTone | 'neutral';

export interface Contact {
  id: string;
  name: string;
  role: string;
  plant: string;
  email: string;
  phone: string;
  /** Dado de alta desde el triaje de un email. */
  isNew?: boolean;
}

export interface CustomerProfile {
  name: string;
  /** `null`: empresa creada en el triaje, pendiente de alta fiscal. */
  code: string | null;
  tier: string;
  status: { label: string; tone: Tone };
  credit: { used: number; limit: number } | null;
  billed: number;
  fiscal: { legalName: string; taxId: string; address: string; payment: string; owner: string } | null;
  contacts: Contact[];
}

const clientes = OBJECTS.find((o) => o.key === 'clientes')!.rows;
export const COMPANIES: string[] = [...new Set(clientes.map((c) => String(c['name'])))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));

/** «Cliente Industrial 014» → «cliente014.example». */
export const domainOf = (company: string): string => {
  const words = company.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().split(/\s+/);
  return `${words[0]}${/^\d+$/.test(words.at(-1)!) ? words.at(-1) : ''}.example`;
};
export const companyByEmail = (email: string): string | null => COMPANIES.find((c) => domainOf(c) === email.split('@')[1]) ?? null;

const PEOPLE = [['Ana Ruiz', 'Marc Soler'], ['Laura Vidal', 'Iván Prieto'], ['Nuria Costa', 'Pablo Serra'], ['Elena Marín', 'Jordi Roca']] as const;

export function customerProfile(name: string): CustomerProfile {
  const row = clientes.find((c) => c['name'] === name);
  if (!row) return { name, code: null, tier: 'Sin clasificar', status: { label: 'Pendiente de alta', tone: 'info' }, credit: null, billed: 0, fiscal: null, contacts: [] };
  const known = CASES.find((c) => c.customer.name === name);
  const n = Number(name.slice(-3));
  const domain = domainOf(name);
  const limit = Math.max(3, Math.round(Number(row['amount']) / 4000)) * 1000;
  const [first, second] = PEOPLE[n % PEOPLE.length]!;
  const phone = known?.customer.phone ?? `+34 900 000 ${String(n).padStart(3, '0')}`;
  return {
    name,
    code: row.code,
    tier: String(row['tier']),
    status: { label: row.status, tone: row.tone },
    credit: known?.credit ?? { limit, used: Math.round((limit * Number(row['credit'])) / 100) },
    billed: Number(row['amount']),
    fiscal: { legalName: `${name}, S. L.`, taxId: `B-DEMO-${String(n).padStart(3, '0')}`, address: `Polígono Industrial, nave ${n}`, payment: 'Transferencia a 30 días', owner: known?.owners.commercial ?? 'Comercial 01' },
    contacts: [
      { id: 'c1', name: known?.customer.contact ?? 'Compras', role: 'Compras', plant: 'Oficina central', email: known?.customer.email ?? `compras@${domain}`, phone },
      { id: 'c2', name: first, role: 'Jefatura de mantenimiento', plant: 'Planta 1', email: `mantenimiento@${domain}`, phone: phone.replace('900 000', '900 001') },
      { id: 'c3', name: second, role: 'Administración', plant: 'Oficina central', email: `facturas@${domain}`, phone: phone.replace('900 000', '900 002') },
    ],
  };
}

export interface HistoryRow extends ObjectRow {
  quote: string;
}
const quoteOf = (code: string): string => String(presupuestos.find((q) => q['caseCode'] === code)?.code ?? '');
const history = (match: (row: ObjectRow) => boolean): HistoryRow[] => expedientes.filter(match).map((row) => ({ ...row, quote: quoteOf(row.code) }) as HistoryRow);
export const historyOfCustomer = (name: string): HistoryRow[] => history((r) => r['customer'] === name);
export const historyOfReference = (reference: string): HistoryRow[] => history((r) => r['reference'] === reference);

export interface MaterialProfile {
  reference: string;
  name: string;
  brand: string;
  family: string;
  lifecycle: { label: string; tone: Tone };
  successor: string;
  weight: string;
  /** Fracción de equipos recibidos que se reparan. */
  repairRate: number;
  stock: { id: string; location: string; condition: string; units: number; use: string }[];
  /** P25–P75 de lo presupuestado y emitido con esa referencia. */
  band: { low: number; high: number; count: number } | null;
}

type MaterialSeed = Pick<MaterialProfile, 'name' | 'brand' | 'family' | 'lifecycle' | 'successor' | 'weight' | 'repairRate'>;
const RETIRED = { label: 'Descatalogado', tone: 'warning' } as const;
const PHASING = { label: 'Fin de fabricación anunciado', tone: 'info' } as const;
const CURRENT = { label: 'En catálogo', tone: 'success' } as const;
/** Datos de ejemplo: no proceden del catálogo de ningún fabricante. */
const MATERIALS: Record<string, MaterialSeed> = {
  '6SN1118-0DH21-0AA0': { name: 'SIMODRIVE 611 · regulación', brand: 'Siemens', family: 'Accionamientos', lifecycle: RETIRED, successor: 'Sin sustituto directo', weight: '0,6 kg', repairRate: 0.91 },
  '6SL3120-1TE21-0AA3': { name: 'SINAMICS S120 · módulo motor', brand: 'Siemens', family: 'Accionamientos', lifecycle: PHASING, successor: 'Consultar', weight: '4,5 kg', repairRate: 0.86 },
  'A06B-6079-H106': { name: 'Amplificador servo', brand: 'FANUC', family: 'Accionamientos', lifecycle: RETIRED, successor: 'Consultar', weight: '5,2 kg', repairRate: 0.83 },
  'EVS9324-ES': { name: 'Servoconvertidor 9300', brand: 'Lenze', family: 'Accionamientos', lifecycle: RETIRED, successor: 'Consultar', weight: '5,3 kg', repairRate: 0.79 },
  '6SE7022-6TC61': { name: 'MASTERDRIVES · convertidor', brand: 'Siemens', family: 'Accionamientos', lifecycle: RETIRED, successor: 'Consultar', weight: '12 kg', repairRate: 0.88 },
  '3RW4027-1BB14': { name: 'Arrancador suave', brand: 'Siemens', family: 'Control de motor', lifecycle: PHASING, successor: 'Consultar', weight: '0,8 kg', repairRate: 0.62 },
  '6ES7138-4CA01-0AA0': { name: 'Módulo de potencia ET 200S', brand: 'Siemens', family: 'Periferia', lifecycle: PHASING, successor: 'Consultar', weight: '0,1 kg', repairRate: 0.54 },
  '1FK7063-5AF71-1KA0': { name: 'Servomotor 1FK7', brand: 'Siemens', family: 'Motores', lifecycle: CURRENT, successor: 'No aplica', weight: '11 kg', repairRate: 0.93 },
};
const DONOR = { id: 's1', location: '4D-03', condition: 'Donante', units: 1, use: 'Solo piezas' };
const STOCK: Record<string, MaterialProfile['stock']> = {
  '6SN1118-0DH21-0AA0': [DONOR],
  '6SL3120-1TE21-0AA3': [{ id: 's1', location: '1A-07', condition: 'Rehabilitado', units: 2, use: 'Intercambio' }, { ...DONOR, id: 's2' }],
  '1FK7063-5AF71-1KA0': [{ id: 's1', location: '3B-02', condition: 'Nuevo', units: 1, use: 'Venta' }],
};

export function materialProfile(reference: string): MaterialProfile {
  const seed = MATERIALS[reference] ?? { name: 'Equipo sin ficha técnica', brand: '—', family: '—', lifecycle: { label: 'Sin datos', tone: 'neutral' as const }, successor: '—', weight: '—', repairRate: 0 };
  const prices = expedientes.filter((e) => e['reference'] === reference && stepOf(e) > 2).map((e) => Number(e['amount'])).sort((a, b) => a - b);
  const at = (p: number) => prices[Math.round((prices.length - 1) * p)]!;
  return { ...seed, reference, stock: STOCK[reference] ?? [], band: prices.length ? { low: at(0.25), high: at(0.75), count: prices.length } : null };
}

const PRIORITY: Record<string, CaseRecord['priority']> = Object.fromEntries(CASES.map((c) => [c.priority.label, c.priority]));

/** Ficha completa de un expediente del listado, coherente con lo que mostraba su fila. */
export function caseFromCode(code: string): CaseRecord {
  const known = CASES.find((c) => c.code === code);
  const row = expedientes.find((e) => e.code === code);
  if (known || !row) return known ?? makeCase({ code });
  const base = makeCase({ code });
  const text = (k: string) => String(row[k]);
  const customer = customerProfile(text('customer'));
  const contact = customer.contacts[0]!;
  return {
    ...base,
    status: { label: row.status, tone: row.tone },
    priority: PRIORITY[text('priority')] ?? base.priority,
    step: stepOf(row),
    lines: LINES.get(code)!,
    customer: { name: customer.name, tier: customer.tier, contact: contact.name, phone: contact.phone, email: contact.email },
    equipment: { ...base.equipment, name: materialProfile(text('reference')).name, reference: text('reference'), serial: `SN-${code.slice(-4)}` },
    owners: { ...base.owners, commercial: text('owner'), since: text('date').split('-').reverse().join('/') },
    credit: customer.credit!,
    quoteNumber: quoteOf(code) || base.quoteNumber,
  };
}

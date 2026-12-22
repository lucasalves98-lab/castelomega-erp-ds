/** Ficha maestra de cada cliente (datos ficticios) y sus indicadores, calculados sobre el libro de casos. */
import { CASES } from './caseData';
import { accepted, acceptance, billed, byMonth, inYear, num, peopleOf, sumOf, type BusinessLine, type CaseRow, CUSTOMERS } from './history';
import { OBJECTS } from './objectsData';
import type { Permission } from './roles';

export type DecisionRole = 'Técnico' | 'Compras' | 'Facturación' | 'Principal';
export const DECISION_ROLES: readonly DecisionRole[] = ['Principal', 'Técnico', 'Compras', 'Facturación'];

export interface Contact {
  id: string;
  name: string;
  job: string;
  plant: string;
  role: DecisionRole;
  email: string;
  phone: string;
  active: boolean;
  isNew?: boolean;
}
export interface Plant {
  id: string;
  name: string;
  address: string;
}
export interface AccountNote {
  id: string;
  text: string;
  who: string;
  when: string;
  tone: 'info' | 'warning';
  /** Se muestra en la mini-ficha de todos los casos del cliente. */
  pinned: boolean;
}

export interface FieldDef {
  key: string;
  label: string;
  options?: readonly string[];
  mono?: boolean;
  /** Solo con permiso económico: ni se lee ni se edita sin él. */
  finance?: boolean;
  /** Texto largo: ocupa la fila entera al editar. */
  wide?: boolean;
  suffix?: string;
  required?: boolean;
  /** Mensaje de error, o `null` si es válido. */
  check?: (value: string) => string | null;
}
export interface FieldBlock {
  id: string;
  title: string;
  icon: string;
  permission: Permission;
  fields: readonly FieldDef[];
}

const LIGHTS = ['OK', 'Vigilar', 'Bloqueado'] as const;
export const TIERS = ['Final recurrente', 'Final top', 'Distribuidor', 'Mantenimiento', 'Sin clasificar'];

/** Bloques de «Datos de empresa». Un solo sitio decide etiqueta, validación y quién puede tocar cada dato. */
export const BLOCKS: readonly FieldBlock[] = [
  {
    id: 'fiscal', title: 'Identidad fiscal', icon: 'building-2', permission: 'edit:fiscal',
    fields: [
      { key: 'legalName', label: 'Razón social', required: true },
      { key: 'taxId', label: 'NIF/CIF', mono: true, required: true, check: (v) => (/^[A-Z]-?[A-Z0-9-]{7,}$/i.test(v) ? null : 'Escribe un NIF/CIF completo, como B-12345678.') },
      { key: 'address', label: 'Dirección fiscal', required: true, wide: true },
    ],
  },
  {
    id: 'profile', title: 'Clasificación y perfil', icon: 'factory', permission: 'edit:commercial',
    fields: [
      { key: 'tier', label: 'Tipo de cliente', options: TIERS },
      { key: 'sector', label: 'Sector', options: ['Automoción', 'Alimentación', 'Metal', 'Papel y cartón', 'Plástico', 'Distribución técnica', 'Mantenimiento industrial', 'Sin definir'] },
      { key: 'size', label: 'Empleados', options: ['1–49', '50–249', '250–999', '1.000 o más', 'Sin definir'] },
      { key: 'plantType', label: 'Planta y maquinaria', wide: true },
      { key: 'installed', label: 'Parque instalado', wide: true },
      { key: 'criticality', label: 'Criticidad de parada', options: ['Alta · línea única', 'Media · con respaldo', 'Baja', 'Sin definir'] },
      { key: 'segment', label: 'Facturación estimada', options: ['< 10 M€', '10–50 M€', '50–250 M€', '> 250 M€', 'Sin definir'], finance: true },
      { key: 'owner', label: 'Comercial asignado', options: ['Comercial 01', 'Comercial 02', 'Comercial 03', 'Sin asignar'] },
    ],
  },
  {
    id: 'logistics', title: 'Logística y facturación', icon: 'truck', permission: 'edit:commercial',
    fields: [
      { key: 'agency', label: 'Agencia', options: ['Transporte 24 h', 'Agencia del cliente', 'Reparto propio'] },
      { key: 'freight', label: 'Portes por defecto', options: ['Debidos', 'Pagados', 'Incluidos en precio'] },
      { key: 'deliveryNote', label: 'Albarán', options: ['Valorado', 'Sin valorar', 'Sin valorar, con PO visible'] },
      { key: 'payment', label: 'Condiciones de pago', options: ['Transferencia a 30 días', 'Confirming a 60 días', 'Pago anticipado'], finance: true },
    ],
  },
  {
    id: 'credit', title: 'Crédito', icon: 'wallet', permission: 'edit:fiscal',
    fields: [
      { key: 'light', label: 'Semáforo', options: LIGHTS },
      { key: 'limit', label: 'Límite', suffix: '€', mono: true, finance: true, required: true, check: (v) => (/^\d+$/.test(v.replace(/\./g, '')) ? null : 'Escribe un importe entero, como 15000.') },
      { key: 'comment', label: 'Comentario', finance: true, wide: true },
    ],
  },
];

export interface Account {
  name: string;
  /** `null`: empresa creada al vincular un contacto, pendiente de alta. */
  code: string | null;
  data: Readonly<Record<string, string>>;
  plants: readonly Plant[];
  contacts: readonly Contact[];
  notes: readonly AccountNote[];
  creditUsed: number;
}

const clientes = OBJECTS.find((o) => o.key === 'clientes')!.rows;
export const COMPANIES: string[] = [...new Set(clientes.map((c) => String(c['name'])))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));

/** «Cliente Industrial 014» → «cliente014.example». */
export const domainOf = (company: string): string => {
  const words = company.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().split(/\s+/);
  return `${words[0]}${/^\d+$/.test(words.at(-1)!) ? words.at(-1) : ''}.example`;
};
export const companyByEmail = (email: string): string | null => COMPANIES.find((c) => domainOf(c) === email.split('@')[1]) ?? null;

const SECTORS = [
  { sector: 'Automoción', plantType: 'Estampación y soldadura robotizada', installed: 'SIMODRIVE 611, SINAMICS S120, robots de 6 ejes' },
  { sector: 'Alimentación', plantType: 'Envasado y paletizado', installed: 'MASTERDRIVES, SIMATIC ET 200S' },
  { sector: 'Metal', plantType: 'Mecanizado CNC', installed: 'FANUC serie α, SIMODRIVE 611' },
  { sector: 'Papel y cartón', plantType: 'Bobinado y corte', installed: 'Lenze 9300, MASTERDRIVES' },
];
const UNKNOWN: Record<string, string> = Object.fromEntries(BLOCKS.flatMap((b) => b.fields.map((f) => [f.key, f.options?.includes('Sin definir') ? 'Sin definir' : (f.options?.at(-1) ?? '')])));

export function seedAccount(name: string): Account {
  const row = clientes.find((c) => c['name'] === name);
  if (!row) return { name, code: null, data: { ...UNKNOWN, tier: 'Sin clasificar', agency: 'Transporte 24 h', freight: 'Debidos', payment: 'Pago anticipado', light: 'Vigilar', limit: '0', comment: 'Alta pendiente de Administración.' }, plants: [], contacts: [], notes: [], creditUsed: 0 };
  const known = CASES.find((c) => c.customer.name === name);
  const n = Number(name.slice(-3));
  const domain = domainOf(name);
  const people = peopleOf(name);
  const phone = known?.customer.phone ?? `+34 900 000 ${num(n, 3)}`;
  const limit = known?.credit.limit ?? Math.max(3, Math.round(Number(row['amount']) / 4000)) * 1000;
  const used = known?.credit.used ?? Math.round((limit * Number(row['credit'])) / 100);
  const vip = name === CUSTOMERS[0];
  const contact = (i: 0 | 1 | 2 | 3, job: string, plant: string, role: DecisionRole, email: string): Contact => ({ id: `c${i}`, name: people[i], job, plant, role, email: `${email}@${domain}`, phone: phone.replace('900 000', `900 00${i}`), active: true });
  return {
    name,
    code: row.code,
    data: {
      legalName: `${name}, S. L.`, taxId: `B-DEMO-${num(n, 3)}`, address: `Polígono Industrial, nave ${n}`,
      tier: String(row['tier']), size: vip ? '250–999' : ['50–249', '250–999', '1–49'][n % 3]!, criticality: vip || n % 2 === 0 ? 'Alta · línea única' : 'Media · con respaldo', segment: vip ? '50–250 M€' : ['50–250 M€', '10–50 M€', '< 10 M€'][n % 3]!, owner: known?.owners.commercial ?? 'Comercial 01',
      ...(vip ? SECTORS[0]! : SECTORS[n % SECTORS.length]!),
      agency: 'Transporte 24 h', freight: 'Debidos', deliveryNote: vip ? 'Sin valorar, con PO visible' : 'Sin valorar', payment: 'Transferencia a 30 días',
      light: used / limit >= 0.8 ? 'Vigilar' : 'OK', limit: String(limit), comment: used / limit >= 0.8 ? 'Dos facturas vencidas en noviembre, ya reclamadas. Consultar antes de ampliar.' : 'Paga en plazo.',
    },
    plants: [
      { id: 'p1', name: 'Oficina central', address: `Polígono Industrial, nave ${n}` },
      { id: 'p2', name: 'Planta Norte', address: `Carretera Norte, km ${n + 3} · muelle 2` },
      { id: 'p3', name: 'Planta Sur', address: `Avenida Sur, ${n + 40} · recepción de 7:00 a 14:00` },
    ],
    contacts: [
      contact(0, 'Compras', 'Oficina central', 'Compras', 'compras'),
      contact(1, 'Jefatura de mantenimiento', 'Planta Norte', 'Principal', 'mantenimiento'),
      contact(2, 'Administración', 'Oficina central', 'Facturación', 'facturas'),
      contact(3, 'Técnico de automatización', 'Planta Sur', 'Técnico', 'automatizacion'),
    ],
    notes: vip
      ? [
          { id: 'n1', text: 'Línea 2 sin respaldo: avisar por teléfono en menos de 1 h si hay máquina parada.', who: 'Comercial 02', when: '03/12/2026', tone: 'warning', pinned: true },
          { id: 'n2', text: 'Los albaranes deben llevar el número de PO o los rechazan en recepción.', who: 'Admin SAT 01', when: '14/10/2026', tone: 'info', pinned: true },
          { id: 'n3', text: 'Prefieren reparación propia a intercambio, salvo parada de más de 48 h.', who: 'Comercial 02', when: '22/06/2026', tone: 'info', pinned: false },
        ]
      : [],
    creditUsed: used,
  };
}

export const pinnedNotes = (a: Account): AccountNote[] => a.notes.filter((n) => n.pinned);
export const creditLimit = (a: Account): number => Number((a.data['limit'] ?? '0').replace(/\./g, ''));
export const LIGHT_TONE: Record<string, 'success' | 'warning' | 'danger'> = { OK: 'success', Vigilar: 'warning', Bloqueado: 'danger' };

/* ── Control de cuenta ─────────────────────────────────────────────── */
export const LINES_OF_BUSINESS: readonly BusinessLine[] = ['Reparación', 'Intercambio', 'Suministro', 'Campo'];
const RAPPEL = [
  { from: 0, rate: 0 }, { from: 15000, rate: 1 }, { from: 30000, rate: 1.5 }, { from: 60000, rate: 2 }, { from: 100000, rate: 3 },
];

export interface SupportReturn {
  cases: number;
  hours: number;
  converted: number;
  /** Convertidos sobre soportes cerrados. */
  rate: number | null;
  revenue: number;
}
export function supportReturn(rows: readonly CaseRow[]): SupportReturn {
  const all = inYear(rows).filter((c) => c.kind === 'soporte_tecnico' || c.originKind === 'soporte_tecnico');
  const closed = all.filter((c) => c.result !== null);
  const converted = all.filter((c) => c.originKind === 'soporte_tecnico');
  return { cases: all.length, hours: all.reduce((s, c) => s + c.minutes, 0) / 60, converted: converted.length, rate: closed.length ? converted.length / closed.length : null, revenue: billed(converted) };
}

export function accountFinance(name: string, rows: readonly CaseRow[]) {
  const year = inYear(rows);
  const won = accepted(year);
  const ytd = billed(rows);
  const n = Number(name.slice(-3)) || 0;
  // 2025 no está en el libro: se reconstruye con un crecimiento fijo por cliente.
  const growth = 0.06 + (n % 9) / 100;
  const shape = byMonth(rows);
  const previous = shape.map((_, m) => Math.round((((shape[m]! + shape[(m + 5) % 12]!) / 2) / (1 + growth))));
  const scale = previous.reduce((a, b) => a + b, 0) ? ytd / (1 + growth) / previous.reduce((a, b) => a + b, 0) : 0;
  const margin = (key: 'planned' | 'real') => (ytd ? sumOf(won, (q) => q.amount * q[key]) / ytd : null);
  const repairs = year.filter((c) => c.kind === 'rma' && c.quote?.state === 'Aceptado').length;
  const claims = year.filter((c) => c.kind === 'reclamacion' || (c.kind === 'rma' && c.warranty)).length;
  const next = RAPPEL.find((t) => t.from > ytd) ?? null;
  const current = [...RAPPEL].reverse().find((t) => t.from <= ytd)!;
  return {
    ytd, growth,
    months: shape,
    monthsBefore: previous.map((v) => Math.round(v * scale)),
    mix: LINES_OF_BUSINESS.map((line) => ({ line, amount: billed(rows.filter((c) => c.line === line)) })),
    planned: margin('planned'), real: margin('real'),
    acceptance: acceptance(year),
    ticket: won.length ? ytd / won.length : null, orders: won.length,
    dso: 34 + (n % 5) * 4,
    warranty: repairs ? claims / repairs : null, claims, repairs,
    overdue: n % 7 === 0 ? { count: 2, amount: 1840, oldest: 23 } : { count: 0, amount: 0, oldest: 0 },
    support: supportReturn(rows),
    rappel: { current, next },
  };
}

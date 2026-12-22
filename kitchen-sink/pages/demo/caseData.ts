/** Datos de ejemplo 100 % ficticios para las vistas críticas (sin clientes ni equipos reales). */
import type { StatusTone } from '@ds';
import type { CaseKind, LogEntry, Queue, SupportDraft, SupportRecord } from './caseFlow';
import { itemsNet, type QuoteLine } from './quoteEngine';

type Tone = StatusTone | 'neutral';

/** Posición de «Presupuesto» en los ciclos de RMA y de Oferta. */
export const QUOTE_STEP = 2;

/** Precio de las partidas aceptado en el histórico de la referencia (banda P75), para DEFAULT_LINES. */
export const PRICE_ANCHOR = 1145;

export const DEFAULT_LINES: QuoteLine[] = [
  { id: 'l1', code: '208', kind: 'servicio', description: 'Reparación de tarjeta de regulación', quantity: 1, unitCost: 232, unitPrice: 420 },
  { id: 'l2', code: 'MO-02', kind: 'mano_obra', description: 'Test dinámico en banco con carga', quantity: 1, unitCost: 87, unitPrice: 135 },
  { id: 'l3', code: 'E-10473', kind: 'material', description: 'Condensador de bus 470 µF / 450 V', quantity: 4, unitCost: 18.4, unitPrice: 31 },
  { id: 'l4', code: 'E-11820', kind: 'material', description: 'Driver IGBT de puerta (importación)', quantity: 2, unitCost: 64.5, unitPrice: 98, customs: true },
];

const cents = (n: number) => Math.round(n * 100) / 100;

/** Las mismas partidas a otra escala: `net` fija el importe y `cost` abarata (< 1) o encarece el coste. */
export function linesFor(net: number, cost: number): QuoteLine[] {
  const k = net / itemsNet(DEFAULT_LINES);
  return DEFAULT_LINES.map((l) => ({ ...l, unitCost: cents(l.unitCost * k * cost), unitPrice: cents(l.unitPrice * k) }));
}

/** Precio histórico de un expediente: coincide con lo emitido; en borrador queda por encima. */
export const anchorFor = (lines: readonly QuoteLine[], step: number): number =>
  step > QUOTE_STEP ? cents(itemsNet(lines)) : Math.round((itemsNet(lines) * PRICE_ANCHOR) / itemsNet(DEFAULT_LINES));

export interface Mail {
  id: string;
  when: string;
  from: string;
  subject: string;
  status: string;
  tone: Tone;
  body?: readonly string[];
  attachment?: string;
}
export interface Doc {
  id: string;
  name: string;
  kind: string;
  date: string;
  size: string;
}
export interface WallNote {
  id: string;
  who: string;
  when: string;
  text: string;
}

export interface CaseRecord {
  /** Estable: no cambia aunque el caso adopte otro código. */
  id: string;
  code: string;
  previousCodes: readonly string[];
  kind: CaseKind;
  originKind: 'soporte_tecnico' | null;
  /** Trabajo de soporte en curso; al salir se congela en `supportRecord`. */
  support: SupportDraft | null;
  supportRecord: SupportRecord | null;
  queue: Queue;
  /** Email entrante de un contacto que aún no está en el directorio. */
  sender: { email: string; suggested: string | null } | null;
  /** Diagnóstico de taller, si ya hay revisión. */
  findings: string | null;
  emails: readonly Mail[];
  documents: readonly Doc[];
  wall: readonly WallNote[];
  log: LogEntry[];
  status: { label: string; tone: Tone };
  priority: { label: string; tone: Tone; icon?: string };
  step: number;
  customer: { name: string; tier: string; contact: string; phone: string; email: string };
  equipment: { name: string; reference: string; serial: string; location: string };
  owners: { commercial: string; technician: string; admin: string; since: string; tag: { label: string; tone: Tone } };
  credit: { used: number; limit: number };
  quoteNumber: string;
  lines: QuoteLine[];
}

export const EMPTY_EQUIPMENT: CaseRecord['equipment'] = { name: '', reference: '', serial: '', location: '' };

const EMAILS: Mail[] = [
  { id: 'e1', when: '21/12/2026 · 16:12', from: 'Cliente Industrial 014', subject: '¿Tenéis ya el presupuesto? Línea 2 parada', status: 'Sin responder', tone: 'warning', body: ['Buenas tardes: seguimos con la línea 2 parada. ¿Nos podéis pasar precio hoy? Si está antes de las 14:00 lo aprobamos en el momento.'] },
  { id: 'e2', when: '18/12/2026 · 11:05', from: 'Admin SAT 01', subject: 'Acuse de recepción del equipo', status: 'Enviado', tone: 'success' },
  { id: 'e3', when: '17/12/2026 · 09:38', from: 'Cliente Industrial 014', subject: 'Envío de tarjeta de regulación para reparar', status: 'Leído', tone: 'neutral' },
];
const DOCUMENTS: Doc[] = [
  { id: 'd1', name: 'Informe de revisión D5.pdf', kind: 'Taller', date: '19/12/2026', size: '412 kB' },
  { id: 'd2', name: 'Placa y embalaje (6 fotos).zip', kind: 'Recepción', date: '17/12/2026', size: '8,4 MB' },
  { id: 'd3', name: 'Albarán de entrada ALB-2026-0412.pdf', kind: 'Logística', date: '17/12/2026', size: '96 kB' },
];
const WALL: WallNote[] = [
  { id: 'w1', who: 'Técnico 03', when: '19/12 · 13:20', text: 'Dos drivers de puerta en corto y condensadores de bus al 60 %. El resto de la etapa mide bien.' },
  { id: 'w2', who: 'Comercial 02', when: '19/12 · 15:02', text: 'El cliente acepta plazo de 4 días si confirmamos precio antes de las 12:00.' },
];
const ACTIVITY: LogEntry[] = [
  { id: 'a1', when: '21/12 · 16:12', icon: 'mail', title: 'Email entrante: pide el presupuesto', actor: 'Cliente' },
  { id: 'a2', when: '19/12 · 15:10', icon: 'file-text', title: 'Borrador PRE-8-2026-0285 creado', actor: 'Comercial 02' },
  { id: 'a3', when: '19/12 · 13:20', icon: 'wrench', title: 'Revisión cerrada · 1,5 h', actor: 'Técnico 03' },
  { id: 'a4', when: '17/12 · 12:41', icon: 'warehouse', title: 'Equipo ubicado en la estantería 2B', actor: 'Logística WMS' },
  { id: 'a5', when: '17/12 · 09:40', icon: 'inbox', title: 'Expediente abierto', actor: 'Admin SAT 01' },
];

const BASE: CaseRecord = {
  id: 'RMA-2026-0166',
  code: 'RMA-2026-0166',
  previousCodes: [],
  kind: 'rma',
  originKind: null,
  support: null,
  supportRecord: null,
  queue: 'Admin SAT',
  sender: null,
  findings: 'Dos drivers IGBT de puerta en cortocircuito y condensadores de bus al 60 % de su capacidad. La tarjeta de regulación responde y el resto de la etapa mide dentro de tolerancia.',
  emails: EMAILS,
  documents: DOCUMENTS,
  wall: WALL,
  log: ACTIVITY,
  status: { label: 'Pend. presupuesto', tone: 'warning' },
  priority: { label: 'Máquina parada', tone: 'danger', icon: 'zap' },
  step: QUOTE_STEP,
  customer: { name: 'Cliente Industrial 014', tier: 'Final recurrente', contact: 'Compras · turno de mañana', phone: '+34 900 000 014', email: 'compras@cliente014.example' },
  equipment: { name: 'SIMODRIVE 611 · regulación', reference: '6SN1118-0DH21-0AA0', serial: 'T-J17040218', location: '2B' },
  owners: { commercial: 'Comercial 02', technician: 'Técnico 03', admin: 'Admin SAT 01', since: '17/12/2026 · 09:40', tag: { label: 'En plazo', tone: 'success' } },
  credit: { used: 12300, limit: 15000 },
  quoteNumber: 'PRE-8-2026-0285',
  lines: DEFAULT_LINES,
};

/** Expediente de demo a partir de unos pocos datos; los textos de ejemplo se adaptan a su cliente y presupuesto. */
export function makeCase(patch: Partial<CaseRecord> & { code: string }): CaseRecord {
  const record: CaseRecord = { ...BASE, id: patch.code, quoteNumber: patch.code.replace(/^[A-Z]+-/, 'PRE-8-'), ...patch };
  const localize = (text: string) => text.replaceAll(BASE.customer.name, record.customer.name).replaceAll(BASE.quoteNumber, record.quoteNumber);
  return {
    ...record,
    emails: record.emails.map((m) => ({ ...m, from: localize(m.from) })),
    log: record.log.map((l) => ({ ...l, title: localize(l.title) })),
  };
}

export const CASES: CaseRecord[] = [
  BASE,
  makeCase({
    code: 'RMA-2026-0171',
    status: { label: 'Aceptado', tone: 'success' },
    priority: { label: 'Urgente', tone: 'warning', icon: 'clock' },
    step: 5,
    customer: { name: 'Distribuidor Norte 003', tier: 'Distribuidor', contact: 'Taller central', phone: '+34 900 000 003', email: 'sat@distribuidor003.example' },
    equipment: { name: 'SINAMICS S120 · módulo motor', reference: '6SL3120-1TE21-0AA3', serial: 'XAN905-001234', location: '1A' },
    credit: { used: 4100, limit: 30000 },
    quoteNumber: 'PRE-8-2026-0279',
    lines: linesFor(2480, 0.74),
  }),
  makeCase({
    code: 'RMA-2026-0158',
    status: { label: 'Pend. información', tone: 'info' },
    priority: { label: 'Normal', tone: 'neutral' },
    step: 1,
    customer: { name: 'Mantenimiento Sur 021', tier: 'Mantenimiento', contact: 'Jefatura de planta', phone: '+34 900 000 021', email: 'planta@mantenimiento021.example' },
    equipment: { name: 'Amplificador servo', reference: 'A06B-6079-H106', serial: 'V12345678', location: '4D' },
    credit: { used: 900, limit: 6000 },
    quoteNumber: 'PRE-8-2026-0281',
    lines: linesFor(640, 0.97),
  }),
  makeCase({
    code: 'RMA-2026-0180',
    status: { label: 'Reparado', tone: 'success' },
    priority: { label: 'Reparación directa', tone: 'info', icon: 'wrench' },
    step: 6,
    customer: { name: 'Cliente Industrial 007', tier: 'Final top', contact: 'Ingeniería', phone: '+34 900 000 007', email: 'ingenieria@cliente007.example' },
    equipment: { name: 'Servoconvertidor 9300', reference: 'EVS9324-ES', serial: '1310123456789', location: '3C' },
    credit: { used: 8200, limit: 40000 },
    quoteNumber: 'PRE-8-2026-0288',
    lines: linesFor(1890, 0.71),
  }),
  makeCase({
    code: 'RMA-2026-0149',
    status: { label: 'Pend. respuesta', tone: 'warning' },
    priority: { label: 'Urgente', tone: 'warning', icon: 'clock' },
    step: 3,
    customer: { name: 'Distribuidor Este 011', tier: 'Distribuidor', contact: 'Recambios', phone: '+34 900 000 011', email: 'recambios@distribuidor011.example' },
    equipment: { name: 'MASTERDRIVES · convertidor', reference: '6SE7022-6TC61', serial: 'D-A99001122', location: '2A' },
    credit: { used: 2600, limit: 20000 },
    quoteNumber: 'PRE-8-2026-0262',
    lines: linesFor(1320, 0.78),
  }),
];

export interface RelatedItem {
  code: string;
  kind: string;
  status: string;
  tone: Tone;
}

export const RELATED: RelatedItem[] = [
  { code: 'PRE-8-2026-0285', kind: 'Presupuesto', status: 'Borrador', tone: 'neutral' },
  { code: 'RFQ-2026-0093', kind: 'RFQ', status: '2 de 3 respuestas', tone: 'info' },
  { code: 'ALB-2026-0412', kind: 'Albarán de entrada', status: 'Recibido', tone: 'success' },
  { code: 'RMA-2025-0731', kind: 'Mismo nº de serie', status: 'Garantía vencida', tone: 'neutral' },
  { code: 'RMA-2026-0149', kind: 'Misma familia', status: 'Pend. respuesta', tone: 'warning' },
];

export interface SupplierOffer {
  id: string;
  supplier: string;
  portal: string;
  condition: string;
  price: number;
  shipping: number;
  days: number;
  status: string;
  tone: Tone;
}

export const SUPPLIER_OFFERS: SupplierOffer[] = [
  { id: 's1', supplier: 'Proveedor 12', portal: 'Canal oficial', condition: 'Nuevo', price: 1890, shipping: 0, days: 9, status: 'Respondida', tone: 'success' },
  { id: 's2', supplier: 'Proveedor 27', portal: 'Mercado UE', condition: 'Rehabilitado', price: 1240, shipping: 24.5, days: 4, status: 'Respondida', tone: 'success' },
  { id: 's3', supplier: 'Proveedor 31', portal: 'Stock internacional', condition: 'Usado', price: 780, shipping: 38, days: 12, status: 'Pendiente', tone: 'warning' },
];

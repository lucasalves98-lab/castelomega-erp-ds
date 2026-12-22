/**
 * Ciclo de vida de un caso en funciones puras: categorizar, transferir y
 * derivar desde Soporte Técnico sin perder hilo, carpeta ni traza.
 */
import type { IconName, StatusTone } from '@ds';
import type { CaseRecord } from './caseData';

export type CaseKind = 'sin_categorizar' | 'soporte_tecnico' | 'rma' | 'oferta' | 'intervencion_campo' | 'reclamacion';
export type TypedKind = Exclude<CaseKind, 'sin_categorizar'>;
export type Step = { label: string; icon: IconName };

export const QUEUES = ['Admin SAT', 'Taller Electrónica', 'Taller Motores', 'Comercial', 'Order Management', 'Logística WMS'] as const;
export type Queue = (typeof QUEUES)[number];

/** RMA (8 fases). */
export const RMA_STEPS: Step[] = [
  { label: 'Entrada', icon: 'inbox' },
  { label: 'Revisión', icon: 'file-search' },
  { label: 'Presupuesto', icon: 'calculator' },
  { label: 'Seguimiento', icon: 'message-square' },
  { label: 'Pedido', icon: 'clipboard-check' },
  { label: 'Taller / Compra', icon: 'wrench' },
  { label: 'Expedición', icon: 'truck' },
  { label: 'Cierre', icon: 'badge-check' },
];
const OFFER_STEPS: Step[] = [
  { label: 'Solicitud', icon: 'inbox' },
  { label: 'Sourcing / Precio', icon: 'globe' },
  { label: 'Presupuesto', icon: 'calculator' },
  { label: 'Seguimiento', icon: 'message-square' },
  { label: 'Pedido / Compra', icon: 'cart' },
  { label: 'Expedición y Cierre', icon: 'truck' },
];
const SUPPORT_STEPS: Step[] = [
  { label: 'Recepción', icon: 'inbox' },
  { label: 'Análisis técnico', icon: 'file-search' },
  { label: 'Esperando cliente', icon: 'clock' },
  { label: 'Resolución / Derivación', icon: 'route' },
  { label: 'Cierre', icon: 'badge-check' },
];
const TRIAGE_STEPS: Step[] = [
  { label: 'Entrada', icon: 'inbox' },
  { label: 'Triaje', icon: 'users' },
  { label: 'Pendiente de tipo', icon: 'tag' },
];

interface KindDef {
  label: string;
  /** Prefijo del código que recibe el caso al adoptar el tipo. */
  prefix: string;
  icon: IconName;
  steps: Step[];
  /** Cola que se propone al derivar. */
  queue: Queue;
  /** Estado al entrar en el ciclo. */
  entry: string;
}

/**
 * Cuatro ciclos. Campo y Reclamación comparten el de RMA mientras no tengan
 * uno propio definido por negocio.
 */
export const KINDS: Record<CaseKind, KindDef> = {
  sin_categorizar: { label: 'Sin categorizar', prefix: 'CASO', icon: 'tag', steps: TRIAGE_STEPS, queue: 'Admin SAT', entry: 'Pend. triaje' },
  soporte_tecnico: { label: 'Soporte técnico', prefix: 'SUP', icon: 'phone', steps: SUPPORT_STEPS, queue: 'Taller Electrónica', entry: 'Recibido' },
  rma: { label: 'RMA', prefix: 'RMA', icon: 'wrench', steps: RMA_STEPS, queue: 'Admin SAT', entry: 'Pend. recepción' },
  oferta: { label: 'Oferta', prefix: 'COM', icon: 'cart', steps: OFFER_STEPS, queue: 'Comercial', entry: 'En estudio' },
  intervencion_campo: { label: 'Intervención de campo', prefix: 'INT', icon: 'hard-hat', steps: RMA_STEPS, queue: 'Taller Motores', entry: 'Por planificar' },
  reclamacion: { label: 'Reclamación / Garantía', prefix: 'REC', icon: 'shield-check', steps: RMA_STEPS, queue: 'Admin SAT', entry: 'Pend. valoración' },
};
export const TYPED_KINDS = ['soporte_tecnico', 'rma', 'oferta', 'intervencion_campo', 'reclamacion'] as const satisfies readonly TypedKind[];
/** Salidas de Soporte Técnico que siguen siendo el mismo caso. */
export const SUPPORT_TARGETS = ['rma', 'oferta', 'intervencion_campo'] as const satisfies readonly TypedKind[];
export type SupportTarget = (typeof SUPPORT_TARGETS)[number];

export const SUPPORT_EXIT_STEP = 3;
export const EXIT_STATUS = 'Decidir salida';

export type SupportPhase = 'preventa' | 'postventa';
export type SupportResult = 'resuelto_remoto' | 'convertido_rma' | 'convertido_oferta' | 'convertido_campo';
export const RESULT_LABEL: Record<SupportResult, string> = {
  resuelto_remoto: 'Resuelto en remoto',
  convertido_rma: 'Convertido en RMA',
  convertido_oferta: 'Convertido en oferta',
  convertido_campo: 'Convertido en intervención',
};
const RESULT_OF: Record<SupportTarget, SupportResult> = { rma: 'convertido_rma', oferta: 'convertido_oferta', intervencion_campo: 'convertido_campo' };

/** Lo que el técnico lleva anotado mientras el soporte sigue abierto. */
export interface SupportDraft {
  technician: string;
  phase: SupportPhase;
  minutes: number;
  diagnosis: string;
  action: string;
}
/** Foto final de la gestión de soporte. No se edita nunca. */
export interface SupportRecord extends Readonly<SupportDraft> {
  readonly code: string;
  readonly result: SupportResult;
  readonly closedAt: string;
}

export interface LogEntry {
  id: string;
  when: string;
  icon: IconName;
  title: string;
  actor?: string;
  tone?: StatusTone;
  detail?: string;
}

export const NOW = '22/12 · ahora';
const log = (c: CaseRecord, entry: Omit<LogEntry, 'id' | 'when'>): LogEntry[] => [{ id: `l${c.log.length + 1}`, when: NOW, ...entry }, ...c.log];
const info = (label: string) => ({ label, tone: 'info' as const });

/** Un caso sin tipo adopta ciclo y código definitivos; el anterior queda en `previousCodes`. */
export function categorizeCase(c: CaseRecord, kind: TypedKind, code: string): CaseRecord {
  if (c.kind !== 'sin_categorizar') return c;
  return {
    ...c,
    kind,
    code,
    previousCodes: [...c.previousCodes, c.code],
    step: 0,
    status: info(KINDS[kind].entry),
    support: kind === 'soporte_tecnico' ? { technician: 'TEC-03', phase: 'postventa', minutes: 0, diagnosis: '', action: '' } : null,
    log: log(c, { icon: 'tag', tone: 'info', actor: 'Tú', title: `Categorizado como ${KINDS[kind].label}`, detail: `${c.code} pasa a ${code}.` }),
  };
}

export function transferCase(c: CaseRecord, queue: Queue, reason: string): CaseRecord {
  const why = reason.trim();
  if (queue === c.queue || !why) return c;
  return { ...c, queue, log: log(c, { icon: 'transfer', tone: 'info', actor: 'Tú', title: `Transferido de ${c.queue} a ${queue}`, detail: `Motivo: ${why}` }) };
}

/** Avanza una fase de Soporte; de «Resolución / Derivación» solo se sale con un resultado. */
export function advanceSupport(c: CaseRecord): CaseRecord {
  if (c.kind !== 'soporte_tecnico' || c.step >= SUPPORT_EXIT_STEP) return c;
  const next = KINDS.soporte_tecnico.steps[c.step + 1]!;
  const to = c.step + 1;
  const status = to === 2 ? ({ label: next.label, tone: 'warning' } as const) : info(to === SUPPORT_EXIT_STEP ? EXIT_STATUS : next.label);
  return { ...c, step: to, status, log: log(c, { icon: next.icon, actor: 'Tú', title: `Pasa a ${next.label}` }) };
}

const freeze = (c: CaseRecord, draft: SupportDraft, result: SupportResult): SupportRecord => Object.freeze({ ...draft, code: c.code, result, closedAt: '22/12/2026' });
const supportOpen = (c: CaseRecord) => c.kind === 'soporte_tecnico' && c.supportRecord === null;

export function closeSupport(c: CaseRecord, draft: SupportDraft): CaseRecord {
  if (!supportOpen(c)) return c;
  return {
    ...c,
    step: KINDS.soporte_tecnico.steps.length - 1,
    status: { label: 'Resuelto en remoto', tone: 'success' },
    support: null,
    supportRecord: freeze(c, draft, 'resuelto_remoto'),
    log: log(c, { icon: 'circle-check', tone: 'success', actor: draft.technician, title: 'Soporte cerrado: resuelto en remoto', detail: `${draft.minutes} min sin cargo. Causa y solución disponibles para Diagnosis AI.` }),
  };
}

/** El mismo caso cambia de ciclo: conserva emails, carpeta, muro y traza. */
export function transformSupport(c: CaseRecord, target: SupportTarget, queue: Queue, draft: SupportDraft, code: string): CaseRecord {
  if (!supportOpen(c)) return c;
  const { label, entry } = KINDS[target];
  return {
    ...c,
    kind: target,
    code,
    previousCodes: [...c.previousCodes, c.code],
    originKind: 'soporte_tecnico',
    queue,
    // Una oferta entra ya en precio: la solicitud la ha recogido Soporte.
    step: target === 'oferta' ? 1 : 0,
    status: info(entry),
    support: null,
    supportRecord: freeze(c, draft, RESULT_OF[target]),
    log: log(c, { icon: KINDS[target].icon, tone: 'info', actor: draft.technician, title: `Soporte transformado en ${label}`, detail: `${c.code} pasa a ${code} · Cola destino: ${queue}` }),
  };
}

export const originLabel = (r: SupportRecord): string => `Origen: Soporte · ${r.technician} · ${r.minutes} min`;

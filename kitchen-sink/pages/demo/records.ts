/** Del libro de casos a la ficha abierta en la Consola, y de vuelta. */
import { companyByEmail, seedAccount, type Account, type Contact } from './accounts';
import { CASES, EMPTY_EQUIPMENT, linesFor, makeCase, type CaseRecord } from './caseData';
import { EXIT_STATUS, KINDS, type LogEntry, type SupportRecord } from './caseFlow';
import { caseRow, dateEs, expedientes, LEDGER, LINES, plusDays, type CaseRow } from './history';
import { materialName } from './materials';

const PRIORITY: Record<string, CaseRecord['priority']> = Object.fromEntries(CASES.map((c) => [c.priority.label, c.priority]));
const NORMAL = PRIORITY['Normal']!;

const STEP: Record<string, number> = {
  'Pend. información': 1, 'Pend. presupuesto': 2, 'Pend. respuesta': 3, Aceptado: 4, 'Pend. material': 5, Reparado: 6,
  'En estudio': 1, Enviada: 3, Planificada: 0, 'En curso': 5,
};

function supportOf(row: CaseRow): SupportRecord | null {
  if (!row.result) return null;
  return Object.freeze({
    code: row.previousCodes[0] ?? row.code, technician: 'TEC-03', phase: 'postventa' as const, minutes: row.minutes, result: row.result, closedAt: dateEs(row.date),
    diagnosis: 'Fallo reproducido por teléfono con el cliente; descartados cableado y parámetros.',
    action: row.result === 'resuelto_remoto' ? 'Reajuste de parámetros guiado. El equipo queda en marcha.' : 'Se recomienda actuar sobre el equipo: no hay solución en remoto.',
  });
}

/** Expediente completo de una fila del libro: emails, carpeta y traza con sus propias fechas. */
function fromRow(row: CaseRow): CaseRecord {
  const listed = expedientes.find((e) => e.code === row.code);
  const account = seedAccount(row.customer);
  const person = account.contacts.find((c) => c.name === row.contact) ?? account.contacts[0]!;
  const steps = KINDS[row.kind].steps;
  const step = row.open ? (STEP[row.status] ?? 0) : steps.length - 1;
  const [opened, quoted] = [dateEs(row.date), dateEs(plusDays(row.date, 2))];
  const support = supportOf(row);
  const log: LogEntry[] = [
    ...(row.open ? [] : [{ id: 'r4', when: dateEs(plusDays(row.date, 9)), icon: 'badge-check' as const, title: `Cerrado: ${row.status}`, actor: 'Admin SAT 01' }]),
    ...(row.quote && step > 1 ? [{ id: 'r3', when: quoted, icon: 'file-text' as const, title: `Presupuesto ${row.quote.code} · ${row.quote.state}`, actor: row.owner, ...(row.quote.reason ? { detail: `Motivo de rechazo: ${row.quote.reason}` } : {}) }] : []),
    ...(support && row.originKind ? [{ id: 'r2', when: opened, icon: KINDS[row.kind].icon, tone: 'info' as const, title: `Soporte transformado en ${KINDS[row.kind].label}`, actor: support.technician, detail: `${support.code} pasa a ${row.code}` }] : []),
    { id: 'r1', when: opened, icon: 'inbox', title: 'Caso abierto', actor: 'Admin SAT 01' },
  ];
  return makeCase({
    code: row.code,
    previousCodes: row.previousCodes,
    kind: row.kind,
    originKind: row.originKind,
    supportRecord: support,
    queue: KINDS[row.kind].queue,
    status: { label: row.status, tone: row.tone },
    priority: PRIORITY[String(listed?.['priority'])] ?? NORMAL,
    step,
    lines: LINES.get(row.code) ?? (row.quote ? linesFor(row.quote.amount, (0.95 - row.quote.planned) / 0.64) : []),
    customer: { name: row.customer, tier: account.data['tier']!, contact: person.name, phone: person.phone, email: person.email },
    equipment: { name: materialName(row.reference), reference: row.reference, serial: row.serial, location: row.open && row.kind === 'rma' ? '2A' : '' },
    owners: { ...CASES[0]!.owners, commercial: row.owner, since: opened },
    quoteNumber: row.quote?.code ?? '',
    findings: row.kind === 'rma' && step > 1 ? 'Avería localizada en la etapa de potencia. El detalle por componente está en el informe D5 de la carpeta.' : null,
    emails: [{ id: 'm1', when: opened, from: row.customer, subject: `Solicitud: ${KINDS[row.kind].label.toLowerCase()} de ${row.reference}`, status: 'Leído', tone: 'neutral' }],
    documents: row.kind === 'rma' ? [{ id: 'f1', name: step > 1 ? 'Informe de revisión D5.pdf' : 'Fotos de recepción.zip', kind: step > 1 ? 'Taller' : 'Recepción', date: step > 1 ? quoted : opened, size: '386 kB' }] : [],
    wall: [],
    log,
  });
}

/** Cualquier caso por su código, actual o anterior. */
export function caseFromCode(code: string): CaseRecord {
  const known = CASES.find((c) => c.code === code);
  const row = caseRow(code);
  return known ?? (row ? fromRow(row) : makeCase({ code }));
}

const FROM = 'j.garcia@cliente014.example';
export const INBOUND_ID = 'CASO-2026-0192';

const fresh = {
  previousCodes: [], originKind: null, support: null, supportRecord: null, findings: null, equipment: EMPTY_EQUIPMENT, lines: [], quoteNumber: '', wall: [], documents: [], priority: NORMAL,
} satisfies Partial<CaseRecord>;

export const INBOUND: CaseRecord = makeCase({
  ...fresh,
  code: INBOUND_ID,
  kind: 'sin_categorizar',
  queue: 'Admin SAT',
  sender: { email: FROM, suggested: companyByEmail(FROM) },
  status: { label: 'Pend. triaje', tone: 'warning' },
  priority: PRIORITY['Máquina parada']!,
  step: 1,
  customer: { name: '', tier: '', contact: '', phone: '', email: FROM },
  owners: { ...CASES[0]!.owners, commercial: 'Sin asignar', technician: 'Sin asignar', since: '22/12/2026 · 08:47' },
  emails: [{
    id: 'i1', when: '22/12/2026 · 08:47', from: FROM, subject: 'Fallo F29 en la línea 2, ¿podéis revisar la tarjeta?', status: 'Sin responder', tone: 'warning',
    body: [
      'Buenos días:',
      'Desde esta mañana el accionamiento de la línea 2 da fallo F29 al arrancar en carga. Hemos cambiado la tarjeta de regulación por la de repuesto y con esa funciona, así que os mandaríamos la averiada.',
      '¿Me confirmáis cómo enviarla y qué plazo tenéis? Adjunto foto de la placa.',
    ],
    attachment: 'placa-regulacion.jpg · 1,8 MB',
  }],
  documents: [{ id: 'i1', name: 'placa-regulacion.jpg', kind: 'Email', date: '22/12/2026', size: '1,8 MB' }],
  log: [{ id: 'l1', when: '22/12 · 08:47', icon: 'mail', title: 'Email recibido en el buzón SAT Electrónica', actor: FROM }],
});

const buyer = seedAccount('Cliente Industrial 014');
const lead = buyer.contacts[1]!;
export const SUPPORT_CASE: CaseRecord = makeCase({
  ...fresh,
  code: 'SUP-2026-0042',
  kind: 'soporte_tecnico',
  queue: 'Taller Electrónica',
  status: { label: EXIT_STATUS, tone: 'info' },
  priority: PRIORITY['Urgente']!,
  step: 3,
  customer: { name: buyer.name, tier: buyer.data['tier']!, contact: lead.name, phone: lead.phone, email: lead.email },
  equipment: { name: 'SIMODRIVE 611 · regulación', reference: '6SN1118-0DH21-0AA0', serial: 'T-J17040551', location: 'En cliente' },
  owners: { ...CASES[0]!.owners, technician: 'TEC-03', since: '21/12/2026 · 10:05' },
  support: {
    technician: 'TEC-03', phase: 'postventa', minutes: 45,
    diagnosis: 'Alarma de encoder intermitente en el eje X. El fallo acompaña a la tarjeta al cruzarla con la del eje Y: descartados cable, encoder y motor.',
    action: 'Prueba cruzada guiada por teléfono y lectura de diagnósticos con el cliente. La tarjeta necesita banco: no hay más que hacer en remoto.',
  },
  emails: [
    { id: 's3', when: '22/12/2026 · 09:12', from: lead.name, subject: 'Re: Alarma de encoder en eje X', status: 'Leído', tone: 'neutral', body: ['Hecho el cruce de tarjetas: ahora la alarma sale en el eje Y. Parece claro que es la tarjeta. ¿Cómo seguimos?'] },
    { id: 's2', when: '21/12/2026 · 12:40', from: 'TEC-03', subject: 'Re: Alarma de encoder en eje X', status: 'Enviado', tone: 'success', body: ['Para descartar cable y encoder, cruzad la tarjeta de regulación del eje X con la del eje Y y decidnos en qué eje sale la alarma.'] },
    { id: 's1', when: '21/12/2026 · 10:05', from: lead.name, subject: 'Alarma de encoder en eje X', status: 'Leído', tone: 'neutral', body: ['Nos sale una alarma de encoder intermitente en el eje X desde el cambio de turno. ¿Nos podéis orientar antes de parar la máquina?'], attachment: 'diagnosticos-eje-x.csv · 34 kB' },
  ],
  documents: [
    { id: 's2', name: 'diagnosticos-eje-x.csv', kind: 'Email', date: '21/12/2026', size: '34 kB' },
    { id: 's1', name: 'Foto de la placa.jpg', kind: 'Email', date: '21/12/2026', size: '2,1 MB' },
  ],
  wall: [{ id: 's1', who: 'TEC-03', when: '22/12 · 09:30', text: 'Mismo patrón que la RMA-2026-0138: conector X411 con soldadura fría.' }],
  log: [
    { id: 'l4', when: '22/12 · 09:30', icon: 'route', title: 'Pasa a Resolución / Derivación', actor: 'TEC-03' },
    { id: 'l3', when: '21/12 · 12:40', icon: 'clock', title: 'Pasa a Esperando cliente', actor: 'TEC-03' },
    { id: 'l2', when: '21/12 · 12:10', icon: 'file-search', title: 'Pasa a Análisis técnico', actor: 'TEC-03' },
    { id: 'l1', when: '21/12 · 10:05', icon: 'inbox', title: 'Soporte abierto por email', actor: lead.name },
  ],
});

/** Caso nuevo desde la ficha de un contacto: ya vinculado, a falta de tipo. */
export function caseForContact(code: string, account: Account, contact: Contact): CaseRecord {
  return makeCase({
    ...fresh,
    code,
    kind: 'sin_categorizar',
    status: { label: 'Pend. triaje', tone: 'warning' },
    step: 1,
    customer: { name: account.name, tier: account.data['tier']!, contact: contact.name, phone: contact.phone, email: contact.email },
    owners: { ...CASES[0]!.owners, commercial: account.data['owner']!, technician: 'Sin asignar', since: '22/12/2026 · ahora' },
    emails: [],
    log: [{ id: 'l1', when: '22/12 · ahora', icon: 'plus', title: `Caso abierto desde la ficha de ${contact.name}`, actor: 'Tú' }],
  });
}

/** Fila del libro para un caso abierto: refleja categoría, origen y estado en vivo. */
export function rowOf(c: CaseRecord): CaseRow {
  const [d, m, y] = c.owners.since.slice(0, 10).split('/');
  const base = caseRow(c.code);
  return {
    repeat: false, warranty: false, quote: null, line: null,
    ...base,
    id: c.id, code: c.code, previousCodes: [...c.previousCodes], kind: c.kind, originKind: c.originKind, customer: c.customer.name, contact: c.customer.contact, reference: c.equipment.reference, serial: c.equipment.serial,
    status: c.status.label, tone: c.status.tone, open: c.supportRecord?.result === 'resuelto_remoto' ? false : c.step < KINDS[c.kind].steps.length - 1, date: `${y}-${m}-${d}`, owner: c.owners.commercial,
    minutes: c.supportRecord?.minutes ?? c.support?.minutes ?? 0, result: c.supportRecord?.result ?? null,
  };
}

/** El libro con los casos abiertos por delante, sin repetir ninguno. */
export function liveLedger(open: readonly CaseRecord[]): CaseRow[] {
  const live = open.filter((c) => c.customer.name).map(rowOf);
  const seen = new Set(live.flatMap((c) => [c.code, ...c.previousCodes]));
  return [...live, ...LEDGER.filter((c) => !seen.has(c.code))].sort((a, b) => b.date.localeCompare(a.date));
}

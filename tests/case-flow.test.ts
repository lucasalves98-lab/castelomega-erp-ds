import { describe, expect, it } from 'vitest';
import { accountFinance, creditLimit, seedAccount } from '../kitchen-sink/pages/demo/accounts';
import { advanceSupport, categorizeCase, closeSupport, KINDS, originLabel, transferCase, transformSupport, TYPED_KINDS, type SupportDraft } from '../kitchen-sink/pages/demo/caseFlow';
import { billed, LEDGER } from '../kitchen-sink/pages/demo/history';
import { materialProfile } from '../kitchen-sink/pages/demo/materials';
import { caseFromCode, INBOUND, liveLedger, SUPPORT_CASE } from '../kitchen-sink/pages/demo/records';
import { can, ROLES } from '../kitchen-sink/pages/demo/roles';
import { OBJECTS } from '../kitchen-sink/pages/demo/objectsData';

const labels = (kind: keyof typeof KINDS) => KINDS[kind].steps.map((s) => s.label);
const DRAFT: SupportDraft = { technician: 'TEC-03', phase: 'preventa', minutes: 45, diagnosis: 'Tarjeta averiada', action: 'Prueba cruzada' };

describe('Ciclos de caso', () => {
  it('son los cuatro acordados, fase a fase', () => {
    expect(labels('sin_categorizar')).toEqual(['Entrada', 'Triaje', 'Pendiente de tipo']);
    expect(labels('rma')).toEqual(['Entrada', 'Revisión', 'Presupuesto', 'Seguimiento', 'Pedido', 'Taller / Compra', 'Expedición', 'Cierre']);
    expect(labels('oferta')).toEqual(['Solicitud', 'Sourcing / Precio', 'Presupuesto', 'Seguimiento', 'Pedido / Compra', 'Expedición y Cierre']);
    expect(labels('soporte_tecnico')).toEqual(['Recepción', 'Análisis técnico', 'Esperando cliente', 'Resolución / Derivación', 'Cierre']);
    for (const kind of ['intervencion_campo', 'reclamacion'] as const) expect(KINDS[kind].steps).toBe(KINDS.rma.steps);
  });
});

describe('Categorizar y transferir', () => {
  it.each(TYPED_KINDS)('categorizar como %s adopta su ciclo y guarda el código anterior', (kind) => {
    const c = categorizeCase(INBOUND, kind, 'NUEVO-1');
    expect(c).toMatchObject({ id: INBOUND.id, kind, code: 'NUEVO-1', previousCodes: ['CASO-2026-0192'], step: 0, originKind: null, supportRecord: null });
    expect(c.emails).toBe(INBOUND.emails);
    expect(c.log).toHaveLength(INBOUND.log.length + 1);
    expect(categorizeCase(c, 'oferta', 'OTRO')).toBe(c); // solo una vez
  });

  it('transferir exige motivo y otra cola, y deja traza', () => {
    expect(transferCase(INBOUND, 'Comercial', '   ')).toBe(INBOUND);
    expect(transferCase(INBOUND, INBOUND.queue, 'da igual')).toBe(INBOUND);
    const c = transferCase(INBOUND, 'Comercial', ' Pide precio de equipo nuevo ');
    expect(c.queue).toBe('Comercial');
    expect(c.log[0]).toMatchObject({ title: 'Transferido de Admin SAT a Comercial', detail: 'Motivo: Pide precio de equipo nuevo' });
  });
});

describe('Salidas de Soporte Técnico', () => {
  it.each([
    ['rma', 'convertido_rma', 0],
    ['oferta', 'convertido_oferta', 1],
    ['intervencion_campo', 'convertido_campo', 0],
  ] as const)('transformar en %s es el mismo caso, con su origen congelado', (target, result, step) => {
    const c = transformSupport(SUPPORT_CASE, target, 'Comercial', DRAFT, 'NUEVO-1');
    expect(c).toMatchObject({ id: SUPPORT_CASE.id, kind: target, code: 'NUEVO-1', previousCodes: ['SUP-2026-0042'], originKind: 'soporte_tecnico', queue: 'Comercial', step, support: null });
    for (const key of ['emails', 'documents', 'wall', 'customer', 'equipment'] as const) expect(c[key], key).toBe(SUPPORT_CASE[key]);
    expect(c.log.slice(1)).toEqual(SUPPORT_CASE.log);
    expect(c.supportRecord).toEqual({ ...DRAFT, code: 'SUP-2026-0042', result, closedAt: '22/12/2026' });
    expect(Object.isFrozen(c.supportRecord)).toBe(true);
    expect(originLabel(c.supportRecord!)).toBe('Origen: Soporte · TEC-03 · 45 min');
    expect(transformSupport(c, 'oferta', 'Comercial', DRAFT, 'OTRO')).toBe(c); // el origen no se reescribe
  });

  it('cerrar en remoto no cambia de código ni marca origen', () => {
    const c = closeSupport(SUPPORT_CASE, DRAFT);
    expect(c).toMatchObject({ kind: 'soporte_tecnico', code: 'SUP-2026-0042', originKind: null, step: 4 });
    expect(c.supportRecord?.result).toBe('resuelto_remoto');
  });

  it('avanza fase a fase y se detiene en Resolución / Derivación', () => {
    let c = categorizeCase(INBOUND, 'soporte_tecnico', 'SUP-1');
    const seen = [c.step];
    for (let i = 0; i < 5; i++) seen.push((c = advanceSupport(c)).step);
    expect(seen).toEqual([0, 1, 2, 3, 3, 3]);
  });
});

describe('Libro único de casos', () => {
  it('no repite códigos ni reutiliza un código anterior', () => {
    const codes = LEDGER.flatMap((c) => [c.code, ...c.previousCodes]);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('un soporte convertido se encuentra por sus dos códigos', () => {
    const row = LEDGER.find((c) => c.originKind === 'soporte_tecnico' && c.kind === 'rma')!;
    expect(caseFromCode(row.previousCodes[0]!).code).toBe(row.code);
    expect(caseFromCode(row.code)).toMatchObject({ originKind: 'soporte_tecnico', supportRecord: { result: 'convertido_rma', minutes: row.minutes } });
  });

  it('un caso transformado sustituye a su fila, no la duplica', () => {
    const live = liveLedger([transformSupport(SUPPORT_CASE, 'rma', 'Admin SAT', DRAFT, 'RMA-2026-0187')]);
    expect(live).toHaveLength(LEDGER.length + 1);
    expect(live.filter((c) => c.code === 'RMA-2026-0187' || c.code === 'SUP-2026-0042')).toHaveLength(1);
  });

  it('la facturación cuadra entre Objetos, la ficha y su desglose', () => {
    const name = 'Cliente Industrial 014';
    const rows = LEDGER.filter((c) => c.customer === name);
    const f = accountFinance(name, rows);
    expect(f.ytd).toBeCloseTo(billed(rows), 2);
    expect(f.mix.reduce((s, m) => s + m.amount, 0)).toBeCloseTo(f.ytd, 2);
    expect(OBJECTS.find((o) => o.key === 'clientes')!.rows.find((r) => r['name'] === name)!['amount']).toBeCloseTo(f.ytd, 2);
    expect(f.support.revenue).toBeLessThanOrEqual(f.ytd);
    expect(f.support.rate).toBeGreaterThan(0);
  });

  it('la conversión de soporte sube al transformar un caso', () => {
    const name = 'Cliente Industrial 014';
    const of = (c: typeof SUPPORT_CASE) => accountFinance(name, liveLedger([c]).filter((r) => r.customer === name)).support;
    const [before, after] = [of(SUPPORT_CASE), of(transformSupport(SUPPORT_CASE, 'rma', 'Admin SAT', DRAFT, 'RMA-2026-0187'))];
    expect(after.converted).toBe(before.converted + 1);
    expect(after.cases).toBe(before.cases);
  });

  it('la ficha de material suma su mix y ordena sus percentiles', () => {
    const m = materialProfile('6SN1118-0DH21-0AA0', LEDGER);
    expect(m.mix.reduce((s, x) => s + x.amount, 0)).toBeCloseTo(m.ytd, 2);
    const { p25, p50, p75, p90 } = m.band.accepted!;
    expect([p25, p50, p75, p90]).toEqual([p25, p50, p75, p90].sort((a, b) => a - b));
    expect(m.count('RSE')).toBe(0); // Pricing AI: «Sin unidad propia»
    expect(materialProfile('NO-EXISTE', LEDGER)).toMatchObject({ failures: [], units: [], market: [], lifecycle: 'Sin datos' });
  });

  it('el límite de crédito admite miles con punto', () => {
    const a = seedAccount('Cliente Industrial 014');
    expect(creditLimit({ ...a, data: { ...a.data, limit: '20.000' } })).toBe(20000);
  });
});

describe('Permisos por rol', () => {
  it('Técnico Taller no ve dinero ni edita; Comercial no toca lo fiscal', () => {
    expect(ROLES.filter((r) => can(r, 'finance'))).toEqual(['Dirección', 'Admin SAT', 'Comercial']);
    expect(ROLES.filter((r) => can(r, 'edit:fiscal'))).toEqual(['Dirección', 'Admin SAT']);
    expect(ROLES.filter((r) => can(r, 'edit:commercial') || can(r, 'edit:relations'))).not.toContain('Técnico Taller');
  });
});

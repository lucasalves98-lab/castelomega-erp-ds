import { describe, expect, it } from 'vitest';
import {
  RULES, applyRecommended, computeEconomics, itemsNet, lineMargin, parseEs, passesGate, recommendPrice, type QuoteLine,
} from '../kitchen-sink/pages/demo/quoteEngine';
import { DEFAULT_LINES, PRICE_ANCHOR } from '../kitchen-sink/pages/demo/caseData';

const line = (p: Partial<QuoteLine>): QuoteLine => ({ id: 'x', code: '208', kind: 'servicio', description: '', quantity: 1, unitCost: 0, unitPrice: 0, ...p });

describe('Economía del presupuesto', () => {
  it('coste, aduana, comisión, rappel, IVA y margen', () => {
    const e = computeEconomics([line({ unitCost: 200, unitPrice: 500 }), line({ kind: 'material', quantity: 2, unitCost: 50, unitPrice: 100, customs: true })]);
    expect(e).toMatchObject({ net: 700, labor: 200, material: 100, customs: 30, cost: 330, commission: 21, rappel: 14, marginEur: 335, vat: 147, total: 847 });
    expect(e.margin).toBeCloseTo(335 / 700, 10);
  });

  it('vender a la base mínima cumple el suelo; un céntimo menos, no', () => {
    const { minNet } = computeEconomics([line({ unitCost: 333.33, unitPrice: 1 })]);
    expect(passesGate(computeEconomics([line({ unitCost: 333.33, unitPrice: minNet })]))).toBe(true);
    expect(passesGate(computeEconomics([line({ unitCost: 333.33, unitPrice: minNet - 0.02 })]))).toBe(false);
  });

  it('sin venta no hay margen infinito ni se supera el gate', () => {
    const e = computeEconomics([line({ unitCost: 10 })]);
    expect(e.margin).toBe(0);
    expect(passesGate(e)).toBe(false);
    expect(lineMargin(line({ unitCost: 10 }))).toBeNull();
  });

  it('el borrador de la demo nace por debajo del 40 % y el sugerido lo supera', () => {
    expect(passesGate(computeEconomics(DEFAULT_LINES))).toBe(false);
    const price = recommendPrice(DEFAULT_LINES, PRICE_ANCHOR)!;
    const next = applyRecommended(DEFAULT_LINES, price);
    expect(itemsNet(next)).toBe(price);
    expect(computeEconomics(next).margin).toBeGreaterThan(RULES.floor);
  });

  it('si los costes suben, el recomendado sube con ellos y sigue cumpliendo', () => {
    const lines = [...DEFAULT_LINES, line({ id: 'y', kind: 'mano_obra', quantity: 20, unitCost: 58, unitPrice: 60 })];
    const price = recommendPrice(lines, PRICE_ANCHOR)!;
    expect(price).toBeGreaterThan(PRICE_ANCHOR);
    expect(computeEconomics(applyRecommended(lines, price)).margin).toBeGreaterThanOrEqual(RULES.target - 1e-6);
  });

  it('nunca deja la partida principal por debajo de coste: reparte en proporción', () => {
    const lines = [line({ unitCost: 200, unitPrice: 300 }), line({ id: 'm', kind: 'material', unitCost: 100, unitPrice: 1500 })];
    const next = applyRecommended(lines, 1200);
    expect(next.every((l) => l.unitPrice > 0)).toBe(true);
    expect(itemsNet(next)).toBeCloseTo(1200, 1);
  });

  it('sin partidas no recomienda', () => {
    expect(recommendPrice([line({ kind: 'portes', unitPrice: 35 })], 100)).toBeNull();
  });

  it.each([['1.284,40', 1284.4], ['1284,4', 1284.4], ['1284.40', 1284.4], ['1.284', 1284], ['12.5', 12.5], ['', null], ['abc', null], ['-3', null], ['.', null]])(
    'parseEs(%j) = %j',
    (text, value) => expect(parseEs(text as string)).toBe(value),
  );
});

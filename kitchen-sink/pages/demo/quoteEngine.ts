/**
 * Economía de un presupuesto (docs/02 §2 del ERP), en funciones puras.
 *
 *   Coste  = Σ(coste u. × cant.) + aduana de lo extracomunitario
 *   Margen = (Base − comisión − rappel − Coste) / Base
 */
export type LineKind = 'servicio' | 'mano_obra' | 'material' | 'portes';

export interface QuoteLine {
  id: string;
  code: string;
  kind: LineKind;
  description: string;
  quantity: number;
  unitCost: number;
  unitPrice: number;
  /** Compra fuera de la UE: suma aduana. */
  customs?: boolean;
}

export interface Economics {
  /** Base imponible (PVP sin IVA). */
  net: number;
  labor: number;
  material: number;
  customs: number;
  shipping: number;
  cost: number;
  commission: number;
  rappel: number;
  marginEur: number;
  /** Fracción: 0,42 = 42 %. */
  margin: number;
  vat: number;
  total: number;
  /** Base mínima que cumple el suelo de margen. */
  minNet: number;
}

export const RULES = { floor: 0.4, target: 0.45, commission: 0.03, rappel: 0.02, customs: 0.3, vat: 0.21, hourlyRate: 58 } as const;

const EPS = 1e-9;
const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;
/** Al céntimo superior: un precio mínimo nunca se queda en 39,99 %. */
const ceil2 = (n: number): number => Math.ceil(Math.round(n * 1e6) / 1e4) / 100;
const sum = (lines: readonly QuoteLine[], f: (l: QuoteLine) => number): number => lines.reduce((s, l) => s + f(l), 0);

export function computeEconomics(lines: readonly QuoteLine[]): Economics {
  const of = (...kinds: LineKind[]) => sum(lines.filter((l) => kinds.includes(l.kind)), (l) => l.unitCost * l.quantity);
  const net = round2(sum(lines, (l) => l.unitPrice * l.quantity));
  const labor = round2(of('servicio', 'mano_obra'));
  const material = round2(of('material'));
  const shipping = round2(of('portes'));
  const customs = round2(sum(lines.filter((l) => l.customs), (l) => l.unitCost * l.quantity) * RULES.customs);
  const cost = round2(labor + material + shipping + customs);
  const commission = round2(net * RULES.commission);
  const rappel = round2(net * RULES.rappel);
  const marginEur = round2(net - commission - rappel - cost);
  const vat = round2(net * RULES.vat);
  return {
    net, labor, material, customs, shipping, cost, commission, rappel, marginEur,
    margin: net > 0 ? (net * (1 - RULES.commission - RULES.rappel) - cost) / net : 0,
    vat,
    total: round2(net + vat),
    minNet: ceil2(cost / (1 - RULES.floor - RULES.commission - RULES.rappel)),
  };
}

export const passesGate = (e: Economics): boolean => e.net > 0 && e.margin >= RULES.floor - EPS;

/** Margen neto de una partida, después de comisión y rappel. */
export function lineMargin(l: QuoteLine): number | null {
  if (!(l.unitPrice > 0)) return null;
  const cost = l.unitCost * (l.customs ? 1 + RULES.customs : 1);
  return (l.unitPrice * (1 - RULES.commission - RULES.rappel) - cost) / l.unitPrice;
}

const items = (lines: readonly QuoteLine[]) => lines.filter((l) => l.kind !== 'portes');
export const itemsNet = (lines: readonly QuoteLine[]): number => round2(sum(items(lines), (l) => l.unitPrice * l.quantity));

/**
 * Precio recomendado para las partidas (sin portes): el ancla histórica o, si
 * los costes han subido, el que deja el margen objetivo; redondeado a 5 €.
 */
export function recommendPrice(lines: readonly QuoteLine[], anchor: number): number | null {
  if (items(lines).length === 0) return null;
  const shippingNet = sum(lines.filter((l) => l.kind === 'portes'), (l) => l.unitPrice * l.quantity);
  const target = computeEconomics(lines).cost / (1 - RULES.target - RULES.commission - RULES.rappel) - shippingNet;
  return Math.ceil(Math.max(anchor, target) / 5 - EPS) * 5;
}

/**
 * Lleva las partidas al precio recomendado. La diferencia la absorbe la
 * partida principal (el servicio); si quedara por debajo de su coste, se
 * reparte en proporción entre todas.
 */
export function applyRecommended(lines: readonly QuoteLine[], price: number): QuoteLine[] {
  const targets = items(lines);
  const main = targets.find((l) => l.kind === 'servicio' && l.quantity > 0) ?? targets.find((l) => l.quantity > 0);
  if (!main) return [...lines];
  const rest = sum(targets.filter((l) => l !== main), (l) => l.unitPrice * l.quantity);
  const unit = ceil2((price - rest) / main.quantity);
  if (unit >= main.unitCost) return lines.map((l) => (l === main ? { ...l, unitPrice: unit } : l));
  const factor = price / itemsNet(lines);
  return lines.map((l) => (l.kind === 'portes' ? l : { ...l, unitPrice: ceil2(l.unitPrice * factor) }));
}

/** «1.284,40», «1284,4» y «1284.40» → número. `null` si no lo es. */
export function parseEs(text: string): number | null {
  const t = text.trim().replace(/[\s€]/g, '');
  if (!t) return null;
  const normal = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t;
  if (!/^\d*\.?\d*$/.test(normal) || normal === '.') return null;
  return Number(normal);
}

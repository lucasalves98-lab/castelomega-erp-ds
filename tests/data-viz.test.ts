import { describe, expect, it } from 'vitest';
import {
  CVD_KINDS,
  contrastRatio,
  inGamut,
  linearToOklch,
  mustParse,
  type LinearRGB,
  worstPair,
} from '../src/tokens/color';
import { DATA_HIGHLIGHT, DATA_MUTED, DATA_SERIES, DATA_VIZ_THRESHOLDS as T, hueDistance } from '../src/tokens/data-viz';
import { resolveValue, themeScope } from './helpers/css';

describe.each(['light', 'dark'] as const)('Data Viz CVD-safe · tema %s', (theme) => {
  const scope = themeScope(theme);
  const color = (token: string): LinearRGB => mustParse(resolveValue(`var(${token})`, scope)).rgb;
  const surface = color('--co-bg-surface');

  const series = DATA_SERIES.map((name) => ({ name, rgb: color(name) }));
  const muted = { name: DATA_MUTED, rgb: color(DATA_MUTED) };
  const highlight = { name: DATA_HIGHLIGHT, rgb: color(DATA_HIGHLIGHT) };
  /** Conjunto completo que puede aparecer junto en un gráfico. */
  const palette = [...series, muted, highlight];

  it('el destacado es exactamente --co-brand', () => {
    expect(resolveValue(`var(${DATA_HIGHLIGHT})`, scope)).toBe(resolveValue('var(--co-brand)', scope));
  });

  it.each([...series, muted].map((c) => [c.name, c] as const))('%s está dentro del gamut sRGB', (_n, c) => {
    expect(inGamut(c.rgb)).toBe(true);
  });

  it.each([...series, muted].map((c) => [c.name, c] as const))(`%s contrasta ≥ ${T.minContrast}:1 sobre --co-bg-surface`, (_n, c) => {
    expect(contrastRatio(c.rgb, surface)).toBeGreaterThanOrEqual(T.minContrast);
  });

  it.each(series.map((c) => [c.name, c] as const))('%s: luminancia en banda, croma suficiente y lejos de los rojos reservados', (_n, c) => {
    const [L, C, H] = linearToOklch(c.rgb);
    const [lo, hi] = T.lightnessBand[theme];
    expect(L).toBeGreaterThanOrEqual(lo - 0.001);
    expect(L).toBeLessThanOrEqual(hi + 0.001);
    expect(C).toBeGreaterThanOrEqual(T.minChroma - 0.001);
    for (const red of T.reservedRedHues) expect(hueDistance(H, red)).toBeGreaterThanOrEqual(T.minHueDistanceFromReds);
  });

  it('muted es un neutro (croma < 0.03)', () => {
    expect(linearToOklch(muted.rgb)[1]).toBeLessThan(0.03);
  });

  it(`visión normal: todos los pares (5 series + muted + highlight) con ΔE ≥ ${T.normalMinDeltaE}`, () => {
    const w = worstPair(palette);
    expect(w.deltaE, `${w.a} ↔ ${w.b}`).toBeGreaterThanOrEqual(T.normalMinDeltaE);
  });

  it.each(CVD_KINDS)(`%s: todos los pares (5 series + muted + highlight) con ΔE ≥ ${T.cvdMinDeltaE}`, (kind) => {
    const w = worstPair(palette, kind);
    expect(w.deltaE, `${w.a} ↔ ${w.b}`).toBeGreaterThanOrEqual(T.cvdMinDeltaE);
  });
});

describe('Matemática de color (sanidad)', () => {
  it('contraste blanco/negro = 21 y oklch(1 0 0) ≈ #ffffff', () => {
    expect(contrastRatio([1, 1, 1], [0, 0, 0])).toBeCloseTo(21, 5);
    const white = mustParse('oklch(1 0 0)').rgb;
    for (const c of white) expect(c).toBeCloseTo(1, 3);
  });

  it('un gris no cambia bajo ninguna simulación CVD', async () => {
    const { simulateCvd } = await import('../src/tokens/color');
    const gray: LinearRGB = [0.2, 0.2, 0.2];
    for (const k of CVD_KINDS) for (const c of simulateCvd(gray, k)) expect(c).toBeCloseTo(0.2, 2);
  });

  it('parsea oklch con alfa, rgb() y hex', () => {
    expect(mustParse('oklch(0.5 0.1 250 / 0.2)').alpha).toBeCloseTo(0.2);
    expect(mustParse('rgb(255 0 0)').rgb[0]).toBeCloseTo(1);
    expect(mustParse('#e51b24').rgb[0]).toBeGreaterThan(0.7);
  });
});

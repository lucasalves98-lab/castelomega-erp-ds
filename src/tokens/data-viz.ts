/**
 * Contrato de Data Viz (DESIGN.md §6). Los umbrales se comparten entre
 * tests/data-viz.test.ts y la galería del Kitchen Sink.
 */

export const DATA_SERIES = ['--co-data-1', '--co-data-2', '--co-data-3', '--co-data-4', '--co-data-5'] as const;
export const DATA_MUTED = '--co-data-muted';
export const DATA_HIGHLIGHT = '--co-data-highlight';

export const DATA_SERIES_LABEL: Record<(typeof DATA_SERIES)[number], string> = {
  '--co-data-1': 'Azul acero',
  '--co-data-2': 'Verde azulado',
  '--co-data-3': 'Ocre',
  '--co-data-4': 'Violeta',
  '--co-data-5': 'Magenta técnico',
};

export const DATA_VIZ_THRESHOLDS = {
  /** ΔE OKLab ×100 mínimo entre todos los pares bajo protan/deutan/tritan. */
  cvdMinDeltaE: 8,
  /** ΔE OKLab ×100 mínimo entre todos los pares con visión normal. */
  normalMinDeltaE: 15,
  /** Contraste WCAG mínimo de cada serie y de muted contra --co-bg-surface. */
  minContrast: 3,
  /** Banda de luminancia OKLCH de las series, por tema. */
  lightnessBand: { light: [0.43, 0.78], dark: [0.48, 0.7] } as const,
  /** Croma OKLCH mínimo de las series (por debajo se lee como gris). */
  minChroma: 0.1,
  /** Distancia mínima de tono a los rojos reservados (brand H25, danger H18). */
  minHueDistanceFromReds: 30,
  reservedRedHues: [25, 18] as const,
} as const;

export function hueDistance(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

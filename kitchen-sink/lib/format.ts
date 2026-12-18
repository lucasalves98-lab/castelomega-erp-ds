import { linearToOklch, parseColor } from '@ds';

/** "oklch(0.600 0.150 250)" → "L 0.600 · C 0.150 · H 250°" (o el valor tal cual si no es un color). */
export function describeColor(value: string): string {
  const parsed = parseColor(value);
  if (!parsed) return value || '—';
  const [L, C, H] = linearToOklch(parsed.rgb);
  const alpha = parsed.alpha < 1 ? ` · α ${parsed.alpha.toFixed(3).replace(/0+$/, '').replace(/\.$/, '')}` : '';
  return `L ${L.toFixed(3)} · C ${C.toFixed(3)} · H ${C < 0.002 ? '—' : `${Math.round(H)}°`}${alpha}`;
}

export const fmtRatio = (n: number): string => `${n.toFixed(2)}:1`;
export const fmtDelta = (n: number): string => n.toFixed(1);

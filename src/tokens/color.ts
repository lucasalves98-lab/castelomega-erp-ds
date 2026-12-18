/**
 * Matemática de color sin dependencias: OKLCH ↔ sRGB, contraste WCAG,
 * simulación CVD (Machado, Oliveira & Fernandes 2009, severidad 1.0)
 * y ΔE en OKLab ×100.
 *
 * La usan los tests de Data Viz y la galería del Kitchen Sink, así que
 * lo que se valida y lo que se ve salen de la misma función.
 */

/** sRGB lineal, canales 0–1 (pueden salir de rango si el color está fuera de gamut). */
export type LinearRGB = readonly [number, number, number];
export type OKLab = readonly [number, number, number];

export interface ParsedColor {
  rgb: LinearRGB;
  alpha: number;
}

export type CvdKind = 'protan' | 'deutan' | 'tritan';

export const CVD_KINDS: readonly CvdKind[] = ['protan', 'deutan', 'tritan'];

export const CVD_LABEL: Record<CvdKind | 'normal', string> = {
  normal: 'Visión normal',
  protan: 'Protanopía',
  deutan: 'Deuteranopía',
  tritan: 'Tritanopía',
};

const MACHADO: Record<CvdKind, readonly (readonly [number, number, number])[]> = {
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritan: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

export function oklchToLinear(L: number, C: number, H: number): LinearRGB {
  const h = (H * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

export function linearToOklab([r, g, b]: LinearRGB): OKLab {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

export function linearToOklch(rgb: LinearRGB): [number, number, number] {
  const [L, a, b] = linearToOklab(rgb);
  const C = Math.hypot(a, b);
  const H = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  return [L, C, H];
}

const toLinear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number): number => {
  const v = Math.min(1, Math.max(0, c));
  return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
};

/** Tolerancia de redondeo para decidir si un color está en gamut sRGB. */
const GAMUT_EPS = 1e-4;

export function inGamut(rgb: LinearRGB): boolean {
  return rgb.every((c) => c >= -GAMUT_EPS && c <= 1 + GAMUT_EPS);
}

export function toHex(rgb: LinearRGB): string {
  return (
    '#' +
    rgb
      .map((c) =>
        Math.round(toGamma(c) * 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

function parseNumber(token: string, percentScale: number): number {
  const t = token.trim();
  if (t === 'none') return 0;
  if (t.endsWith('%')) return (parseFloat(t) / 100) * percentScale;
  if (t.endsWith('deg')) return parseFloat(t);
  return parseFloat(t);
}

/**
 * Interpreta `oklch(L C H [/ A])`, `rgb()/rgba()` y `#rrggbb[aa]`/`#rgb`.
 * Devuelve null si no reconoce el formato.
 */
export function parseColor(input: string): ParsedColor | null {
  const value = input.trim().toLowerCase();

  const oklch = /^oklch\(\s*([^)]+)\)$/.exec(value);
  if (oklch) {
    const [body = '', alphaPart] = oklch[1]!.split('/');
    const parts = body.trim().split(/\s+/);
    if (parts.length !== 3) return null;
    const L = parseNumber(parts[0]!, 1);
    const C = parseNumber(parts[1]!, 0.4);
    const H = parseNumber(parts[2]!, 1);
    const alpha = alphaPart === undefined ? 1 : parseNumber(alphaPart, 1);
    if ([L, C, H, alpha].some(Number.isNaN)) return null;
    return { rgb: oklchToLinear(L, C, H), alpha };
  }

  const rgb = /^rgba?\(\s*([^)]+)\)$/.exec(value);
  if (rgb) {
    const parts = rgb[1]!.split(/[\s,/]+/).filter(Boolean);
    if (parts.length < 3) return null;
    const channels = parts.slice(0, 3).map((p) => parseNumber(p, 255) / 255);
    const alpha = parts[3] === undefined ? 1 : parseNumber(parts[3], 1);
    if ([...channels, alpha].some(Number.isNaN)) return null;
    return { rgb: [toLinear(channels[0]!), toLinear(channels[1]!), toLinear(channels[2]!)], alpha };
  }

  const hex = /^#([0-9a-f]{3,8})$/.exec(value);
  if (hex) {
    let h = hex[1]!;
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    const n = (i: number): number => parseInt(h.slice(i, i + 2), 16) / 255;
    return { rgb: [toLinear(n(0)), toLinear(n(2)), toLinear(n(4))], alpha: h.length === 8 ? n(6) : 1 };
  }

  return null;
}

/** Igual que parseColor, pero lanza si el formato no se reconoce. */
export function mustParse(input: string): ParsedColor {
  const parsed = parseColor(input);
  if (!parsed) throw new Error(`Color no reconocido: "${input}"`);
  return parsed;
}

export function relativeLuminance(rgb: LinearRGB): number {
  const [r, g, b] = rgb.map((c) => Math.min(1, Math.max(0, c))) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste WCAG 2.x entre dos colores opacos. */
export function contrastRatio(a: LinearRGB, b: LinearRGB): number {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

export function simulateCvd(rgb: LinearRGB, kind: CvdKind): LinearRGB {
  const m = MACHADO[kind];
  const clamp = (c: number): number => Math.min(1, Math.max(0, c));
  const [r, g, b] = rgb.map(clamp) as [number, number, number];
  return [
    clamp(m[0]![0] * r + m[0]![1] * g + m[0]![2] * b),
    clamp(m[1]![0] * r + m[1]![1] * g + m[1]![2] * b),
    clamp(m[2]![0] * r + m[2]![1] * g + m[2]![2] * b),
  ];
}

/** ΔE en OKLab ×100. Sin `kind`, visión normal. */
export function deltaE(a: LinearRGB, b: LinearRGB, kind?: CvdKind): number {
  const clamp = (c: LinearRGB): LinearRGB => c.map((v) => Math.min(1, Math.max(0, v))) as unknown as LinearRGB;
  const A = linearToOklab(kind ? simulateCvd(a, kind) : clamp(a));
  const B = linearToOklab(kind ? simulateCvd(b, kind) : clamp(b));
  return 100 * Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
}

export interface PairResult {
  a: string;
  b: string;
  deltaE: number;
}

/** Peor par (menor ΔE) entre todos los pares de la paleta, para una visión dada. */
export function worstPair(
  palette: readonly { name: string; rgb: LinearRGB }[],
  kind?: CvdKind,
): PairResult {
  let worst: PairResult = { a: '', b: '', deltaE: Number.POSITIVE_INFINITY };
  for (let i = 0; i < palette.length; i++) {
    for (let j = i + 1; j < palette.length; j++) {
      const d = deltaE(palette[i]!.rgb, palette[j]!.rgb, kind);
      if (d < worst.deltaE) worst = { a: palette[i]!.name, b: palette[j]!.name, deltaE: d };
    }
  }
  return worst;
}

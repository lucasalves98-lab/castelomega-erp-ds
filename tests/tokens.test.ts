import { describe, expect, it } from 'vitest';
import { contrastRatio, inGamut, mustParse } from '../src/tokens/color';
import {
  DARK_SELECTORS,
  LIGHT_SELECTORS,
  STYLES,
  customProps,
  declsFor,
  parseCssFile,
  readRepoFile,
  resolveValue,
  themeScope,
} from './helpers/css';

const LAYER_ORDER = '@layer co-tokens, co-legacy, co-base, co-components, co-utilities';

describe('index.css · orden de capas e imports', () => {
  const index = parseCssFile(STYLES.index);

  it('declara el orden de capas contractual como primera sentencia', () => {
    expect(index.statements[0]).toBe(LAYER_ORDER);
  });

  it('importa las fuentes y las cuatro capas en orden', () => {
    const imports = index.statements.filter((s) => s.startsWith('@import')).map((s) => s.replace(/@import\s+"([^"]+)"/, '$1'));
    expect(imports.filter((i) => i.startsWith('./'))).toEqual([
      './01-primitives.css',
      './02-semantic.css',
      './03-legacy-bridge.css',
      './04-base.css',
    ]);
    expect(imports.some((i) => i.includes('chakra-petch'))).toBe(false); // local, en 04-base.css
    expect(imports).toContain('@fontsource-variable/inter/index.css');
    expect(imports).toContain('@fontsource-variable/jetbrains-mono/index.css');
  });

  it.each([
    [STYLES.primitives, 'co-tokens'],
    [STYLES.semantic, 'co-tokens'],
    [STYLES.legacy, 'co-legacy'],
    [STYLES.base, 'co-base'],
  ])('%s vive entero en la capa %s', (file, layer) => {
    const css = parseCssFile(file);
    expect(css.rules.length).toBeGreaterThan(0);
    for (const rule of css.rules) expect(rule.layer).toBe(layer);
  });
});

describe('02-semantic.css · paridad de temas', () => {
  const sem = parseCssFile(STYLES.semantic);
  const light = customProps(declsFor(sem, LIGHT_SELECTORS));
  const dark = customProps(declsFor(sem, DARK_SELECTORS));
  const invariant = customProps(declsFor(sem, [':root']));

  it('el tema claro es el de defecto (:root)', () => {
    expect(declsFor(sem, LIGHT_SELECTORS).get('color-scheme')).toBe('light');
    expect(declsFor(sem, DARK_SELECTORS).get('color-scheme')).toBe('dark');
  });

  it('claro y oscuro declaran exactamente el mismo conjunto de --co-*', () => {
    const onlyLight = [...light.keys()].filter((k) => !dark.has(k));
    const onlyDark = [...dark.keys()].filter((k) => !light.has(k));
    expect({ onlyLight, onlyDark }).toEqual({ onlyLight: [], onlyDark: [] });
    expect(light.size).toBeGreaterThanOrEqual(45);
  });

  it('todos los tokens del tema llevan prefijo --co-', () => {
    for (const k of [...light.keys(), ...dark.keys()]) expect(k).toMatch(/^--co-/);
  });

  it.each(['--co-bg-overlay', '--co-fg-inverse', '--co-on-brand'])('%s está declarado explícitamente en ambos temas', (token) => {
    expect(light.get(token)).toBeTruthy();
    expect(dark.get(token)).toBeTruthy();
  });

  it('los invariantes no se redeclaran dentro de un tema (paridad por construcción)', () => {
    for (const k of invariant.keys()) {
      expect(light.has(k), k).toBe(false);
      expect(dark.has(k), k).toBe(false);
    }
  });

  it('densidad estándar y compacta declaran el mismo conjunto', () => {
    const std = [...customProps(declsFor(sem, [':root', '[data-density="standard"]'])).keys()].sort();
    const compact = [...customProps(declsFor(sem, ['[data-density="compact"]'])).keys()].sort();
    expect(compact).toEqual(std);
  });

  it.each(['light', 'dark'] as const)('todas las referencias var() resuelven en tema %s', (theme) => {
    const scope = themeScope(theme);
    for (const [name, value] of scope) {
      expect(() => resolveValue(value, scope), name).not.toThrow();
    }
  });
});

describe('01-primitives.css', () => {
  const prim = customProps(declsFor(parseCssFile(STYLES.primitives), [':root']));

  it('todas las escalas OKLCH están dentro del gamut sRGB', () => {
    const colors = [...prim].filter(([, v]) => v.startsWith('oklch('));
    expect(colors.length).toBeGreaterThanOrEqual(80);
    for (const [name, value] of colors) expect(inGamut(mustParse(value).rgb), name).toBe(true);
  });

  it('contiene las 8 familias de tono pedidas', () => {
    const hues: Record<string, number> = { gray: 260, red: 25, danger: 18, amber: 75, teal: 162, blue: 248, violet: 285, magenta: 340 };
    for (const [family, hue] of Object.entries(hues)) {
      const v = prim.get(`--co-${family}-500`);
      expect(v, family).toBeDefined();
      expect(v!.endsWith(` ${hue})`), `${family} → H ${hue}`).toBe(true);
    }
  });

  it('declara micro-radios, espaciado, tipografía y capas --co-z-*', () => {
    for (const t of ['--co-radius-xs', '--co-radius-sm', '--co-radius-md', '--co-radius-lg', '--co-radius-full']) expect(prim.has(t)).toBe(true);
    for (const t of ['--co-z-dialog', '--co-z-drawer', '--co-z-popover', '--co-z-toast', '--co-z-tooltip', '--co-z-command']) expect(prim.has(t)).toBe(true);
    expect(prim.get('--co-font-display')).toContain('Chakra Petch');
    expect(prim.get('--co-font-body')).toContain('Inter');
    expect(prim.get('--co-font-mono')).toContain('JetBrains Mono');
  });

  it('lo flotante se apila por encima de lo modal', () => {
    const z = (t: string): number => Number(prim.get(t));
    expect(z('--co-z-popover')).toBeGreaterThan(z('--co-z-dialog'));
    expect(z('--co-z-toast')).toBeGreaterThan(z('--co-z-popover'));
    expect(z('--co-z-tooltip')).toBeGreaterThan(z('--co-z-toast'));
  });
});

describe('Reglas duras de color', () => {
  const all = Object.values(STYLES).map(readRepoFile).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');

  it('no hay negro puro en ningún archivo de estilos', () => {
    expect(all).not.toMatch(/#000(?:000)?\b/i);
    expect(all).not.toMatch(/(?<!-)\bblack\b/i);
    expect(all).not.toMatch(/oklch\(\s*0\s+0\s+0/);
    expect(all).not.toMatch(/rgba?\(\s*0\s*,\s*0\s*,\s*0\s*[,)]/);
  });

  it('el tema oscuro no usa #ffffff ni oklch(1 0 0) opaco como texto', () => {
    const dark = customProps(declsFor(parseCssFile(STYLES.semantic), DARK_SELECTORS));
    for (const [name, value] of dark) {
      if (!name.startsWith('--co-fg-')) continue;
      expect(value, name).not.toMatch(/#fff(?:fff)?\b/i);
      expect(value, name).not.toBe('oklch(1 0 0)');
    }
  });

  it('brand (H 25) y danger (H 18) son distintos en ambos temas', () => {
    for (const theme of ['light', 'dark'] as const) {
      const scope = themeScope(theme);
      expect(scope.get('--co-brand')).toMatch(/ 25\)$/);
      expect(scope.get('--co-danger-fg')).toMatch(/ 18\)$/);
    }
  });
});

describe('Contraste de texto (WCAG AA, 4.5:1)', () => {
  const PLANES = ['--co-bg-canvas', '--co-bg-subtle', '--co-bg-surface', '--co-bg-elevated', '--co-bg-overlay'] as const;
  const INKS = ['--co-fg-primary', '--co-fg-secondary', '--co-fg-muted', '--co-fg-link'] as const;

  describe.each(['light', 'dark'] as const)('tema %s', (theme) => {
    const scope = themeScope(theme);
    const rgb = (token: string) => mustParse(resolveValue(`var(${token})`, scope)).rgb;
    const cases = INKS.flatMap((ink) => PLANES.map((plane) => [ink, plane] as const));

    it.each(cases)('%s sobre %s ≥ 4.5:1', (ink, plane) => {
      expect(contrastRatio(rgb(ink), rgb(plane))).toBeGreaterThanOrEqual(4.5);
    });

    // DESIGN.md §3.7: escalones primary → secondary → muted distinguibles (≥ 1.5:1 cada salto).
    it.each([
      ['--co-fg-primary', '--co-fg-secondary'],
      ['--co-fg-secondary', '--co-fg-muted'],
    ] as const)('escalón %s → %s ≥ 1.5:1', (a, b) => {
      expect(contrastRatio(rgb(a), rgb(b))).toBeGreaterThanOrEqual(1.5);
    });
  });
});

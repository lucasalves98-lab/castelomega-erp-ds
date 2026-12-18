import { describe, expect, it } from 'vitest';
import { mustParse } from '../src/tokens/color';
import { LEGACY_TOKENS } from '../src/tokens/legacy-map';
import { STYLES, customProps, declsFor, parseCss, parseCssFile, readRepoFile, resolveValue, themeScope } from './helpers/css';

const v1Names = (() => {
  const css = parseCss(readRepoFile('tests/fixtures/v1-tokens.css'));
  return new Set(css.rules.flatMap((r) => [...customProps(r.decls).keys()]));
})();

const bridgeRule = parseCssFile(STYLES.legacy);
const bridge = customProps(declsFor(bridgeRule, [':root', '[data-theme]']));

describe('03-legacy-bridge.css · cobertura 1:1 de v1', () => {
  it('la instantánea de v1 tiene 80 variables', () => {
    expect(v1Names.size).toBe(80);
  });

  it('ningún token v1 queda sin mapear y no hay alias inventados', () => {
    const mapped = new Set(bridge.keys());
    const missing = [...v1Names].filter((n) => !mapped.has(n));
    const extra = [...mapped].filter((n) => !v1Names.has(n));
    expect({ missing, extra }).toEqual({ missing: [], extra: [] });
  });

  it('el CSS coincide exactamente con src/tokens/legacy-map.ts', () => {
    expect(LEGACY_TOKENS.length).toBe(bridge.size);
    for (const { v1, v2 } of LEGACY_TOKENS) expect(bridge.get(v1), v1).toBe(`var(${v2})`);
  });

  it('todo alias apunta a un token v2 (--co-*) y a nada más', () => {
    for (const [name, value] of bridge) expect(value, name).toMatch(/^var\(--co-[\w-]+\)$/);
  });

  it('vive en :root y en cada [data-theme] para re-resolver en subárboles', () => {
    expect(bridgeRule.rules).toHaveLength(1);
    expect(bridgeRule.rules[0]!.selectors).toEqual([':root', '[data-theme]']);
  });
});

describe.each(['light', 'dark'] as const)('03-legacy-bridge.css · resolución en tema %s', (theme) => {
  const scope = themeScope(theme);

  it.each(LEGACY_TOKENS.map((t) => [t.v1, t] as const))('%s resuelve a un valor real', (_name, token) => {
    const resolved = resolveValue(`var(${token.v2})`, scope);
    expect(resolved.length).toBeGreaterThan(0);
    if (token.kind === 'color') expect(() => mustParse(resolved)).not.toThrow();
    if (token.kind === 'length') expect(resolved).toMatch(/^\d+(\.\d+)?px$/);
    if (token.kind === 'font') expect(resolved).toMatch(/^\d{3} [\d.]+px\/[\d.]+px /);
  });

  it('--brand-text ya no es rojo: apunta a --co-fg-link (azul acero)', () => {
    expect(bridge.get('--brand-text')).toBe('var(--co-fg-link)');
    expect(resolveValue('var(--brand-text)', new Map([...scope, ...bridge]))).toBe(scope.get('--co-fg-link'));
  });

  it('ningún token v1 resuelve a negro puro', () => {
    const merged = new Map([...scope, ...bridge]);
    for (const name of bridge.keys()) {
      const value = resolveValue(`var(${name})`, merged);
      expect(value, name).not.toMatch(/#000(?:000)?\b/i);
    }
  });

  it('--shadow-glow queda anulado y --icon-tile no vuelve a 64px', () => {
    const merged = new Map([...scope, ...bridge]);
    expect(resolveValue('var(--shadow-glow)', merged)).toBe('none');
    expect(resolveValue('var(--icon-tile)', merged)).not.toBe('64px');
  });
});

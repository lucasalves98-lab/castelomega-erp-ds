import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROOT, parseCss, parseCssFile, readRepoFile } from './helpers/css';

function cssFiles(dir: string): string[] {
  return readdirSync(join(ROOT, dir)).flatMap((name) => {
    const rel = `${dir}/${name}`;
    return statSync(join(ROOT, rel)).isDirectory() ? cssFiles(rel) : name.endsWith('.css') ? [rel] : [];
  });
}

const files = cssFiles('src/components').filter((f) => !f.endsWith('components.css'));
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');

describe('CSS de componentes', () => {
  it('components.css importa todas las hojas de componentes', () => {
    const agg = parseCssFile('src/components/components.css');
    const imported = agg.statements.filter((s) => s.startsWith('@import')).map((s) => `src/components/${s.replace(/@import\s+"\.\/([^"]+)"/, '$1')}`);
    expect([...imported].sort()).toEqual([...files].sort());
    expect(agg.statements[0]).toBe('@layer co-tokens, co-legacy, co-base, co-components, co-utilities');
  });

  it('index.css importa los componentes después de las cuatro capas base', () => {
    const index = parseCssFile('src/styles/index.css');
    const imports = index.statements.filter((s) => s.startsWith('@import'));
    expect(imports.at(-1)).toBe('@import "../components/components.css"');
  });

  it.each(files)('%s vive en co-components / co-utilities', (file) => {
    const css = parseCssFile(file);
    expect(css.rules.length).toBeGreaterThan(0);
    for (const r of css.rules) expect(['co-components', 'co-utilities'], r.selectors.join(',')).toContain(r.layer);
  });

  it.each(files)('%s: clases .co-*, solo variables --co-* y sin colores literales prohibidos', (file) => {
    const raw = strip(readRepoFile(file));
    const css = parseCss(raw);
    for (const r of css.rules) {
      for (const sel of r.selectors) {
        const classes = sel.match(/\.[a-zA-Z][\w-]*/g) ?? [];
        for (const c of classes) expect(c, sel).toMatch(/^\.co-/);
      }
    }
    const vars = raw.match(/var\(\s*--[\w-]+/g) ?? [];
    for (const v of vars) expect(v).toMatch(/var\(\s*--(co-|anchor-|available-|transform-origin)/);
    expect(raw).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(raw).not.toMatch(/\bblack\b|rgb\(\s*0\s*,\s*0\s*,\s*0/);
  });

  it('las mezclas de color no usan oklch: interpolar el matiz desde el blanco tiñe de rosa', () => {
    for (const f of files) expect(strip(readRepoFile(f)), f).not.toMatch(/color-mix\(in oklch/);
  });

  it('uppercase solo en micro-eyebrows de 11px', () => {
    for (const f of files) {
      const css = parseCssFile(f);
      for (const r of css.rules) {
        if (r.decls.get('text-transform') === 'uppercase') {
          expect(r.selectors.join(','), f).toMatch(/eyebrow/);
          expect(r.decls.get('font')).toBe('var(--co-text-micro-label)');
        }
      }
    }
  });

  it('sin teselas de 64px ni halo rojo (antipatrones v1)', () => {
    for (const f of files) {
      const raw = strip(readRepoFile(f));
      expect(raw, f).not.toMatch(/\b64px\b/);
      expect(raw, f).not.toMatch(/shadow-glow/);
    }
  });

  it('las capas flotantes usan las capas --co-z-*', () => {
    const all = files.map((f) => strip(readRepoFile(f))).join('\n');
    for (const z of ['--co-z-dialog', '--co-z-popover', '--co-z-toast', '--co-z-tooltip']) expect(all).toContain(`var(${z})`);
    expect(all).not.toMatch(/z-index:\s*\d{2,}/);
  });

  it('foco separado del error: anillo exterior con offset 2px en controles', () => {
    const field = parseCssFile('src/components/Field/Field.css');
    const focus = field.rules.find((r) => r.selectors.includes('.co-control:has(:focus-visible)'));
    expect(focus?.decls.get('outline')).toBe('2px solid var(--co-focus)');
    expect(focus?.decls.get('outline-offset')).toBe('2px');
    expect(focus?.decls.has('border-color')).toBe(false);
    const invalid = field.rules.find((r) => r.selectors.includes('.co-control--invalid'));
    expect(invalid?.decls.get('border-color')).toBe('var(--co-danger-fg)');
    const btn = parseCssFile('src/components/Button/Button.css').rules.find((r) => r.selectors.includes('.co-btn:focus-visible'));
    expect(btn?.decls.get('outline-offset')).toBe('2px');
  });

  it('Tabs: nowrap y scroll horizontal (sin partir etiquetas en 390px)', () => {
    const tabs = parseCssFile('src/components/Tabs/Tabs.css');
    expect(tabs.rules.find((r) => r.selectors.includes('.co-tabs__scroller'))?.decls.get('overflow-x')).toBe('auto');
    expect(tabs.rules.find((r) => r.selectors.includes('.co-tabs__tab'))?.decls.get('white-space')).toBe('nowrap');
    expect(tabs.rules.find((r) => r.selectors.includes('.co-tabs--underline .co-tabs__tab'))?.decls.get('height')).toBe('34px');
  });

  it('la raíz de la app crea su propio contexto de apilado (los portales quedan siempre encima)', () => {
    const base = parseCssFile('src/styles/04-base.css');
    const root = base.rules.find((r) => r.selectors.includes(':where(#root') || r.selectors.join(',') === ':where(#root, [data-co-app])');
    expect(root?.decls.get('isolation')).toBe('isolate');
    expect(root?.layer).toBe('co-base');
  });

  it('Table: ↕ inactivo legible en oscuro (muted) y activo en primary', () => {
    const css = parseCssFile('src/components/Table/Table.css');
    expect(css.rules.find((r) => r.selectors.includes('[data-theme="dark"] .co-table__sort-icon'))?.decls.get('color')).toBe('var(--co-fg-muted)');
    expect(css.rules.find((r) => r.selectors.includes('.co-table__sort.co-table__sort--active .co-table__sort-icon'))?.decls.get('color')).toBe('var(--co-fg-primary)');
  });

  it('velo de capa apilada al ~62 % del scrim (oscuro 0.68 → 0.42)', () => {
    const css = parseCssFile('src/components/Dialog/Dialog.css');
    const rule = css.rules.find((r) => r.selectors.includes('.co-dialog-backdrop--stacked'));
    expect(rule?.decls.get('background')).toBe('oklch(from var(--co-scrim) l c h / calc(alpha * 0.62))');
    expect(+(0.68 * 0.62).toFixed(2)).toBe(0.42);
  });
});

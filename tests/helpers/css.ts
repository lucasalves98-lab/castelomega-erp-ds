import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface CssRule {
  selectors: string[];
  layer: string | null;
  media: string | null;
  decls: Map<string, string>;
}

export interface ParsedCss {
  /** Sentencias de nivel superior que no abren bloque (`@layer a, b;`, `@import …;`). */
  statements: string[];
  rules: CssRule[];
}

/** Raíz del repo: Vitest se lanza siempre desde ella (npm run test). */
export const ROOT = process.cwd();

export function readRepoFile(path: string): string {
  return readFileSync(join(ROOT, path), 'utf8');
}

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function matchingBrace(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}' && --depth === 0) return i;
  }
  throw new Error('Llave sin cerrar en el CSS');
}

function parseDecls(body: string): Map<string, string> {
  const decls = new Map<string, string>();
  let depth = 0;
  let current = '';
  const flush = (): void => {
    const idx = current.indexOf(':');
    if (idx > 0) decls.set(current.slice(0, idx).trim(), current.slice(idx + 1).trim().replace(/\s+/g, ' '));
    current = '';
  };
  for (const ch of body) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ';' && depth === 0) flush();
    else current += ch;
  }
  if (current.trim()) flush();
  return decls;
}

function parseInto(text: string, out: ParsedCss, layer: string | null, media: string | null, top: boolean): void {
  let i = 0;
  while (i < text.length) {
    const nextBrace = text.indexOf('{', i);
    const nextSemi = text.indexOf(';', i);
    if (nextBrace === -1 && nextSemi === -1) break;
    if (nextSemi !== -1 && (nextBrace === -1 || nextSemi < nextBrace)) {
      const stmt = text.slice(i, nextSemi).trim();
      if (stmt && top) out.statements.push(stmt.replace(/\s+/g, ' '));
      i = nextSemi + 1;
      continue;
    }
    const prelude = text.slice(i, nextBrace).trim().replace(/\s+/g, ' ');
    const close = matchingBrace(text, nextBrace);
    const body = text.slice(nextBrace + 1, close);
    if (prelude.startsWith('@layer')) {
      parseInto(body, out, prelude.slice(6).trim(), media, false);
    } else if (prelude.startsWith('@media')) {
      parseInto(body, out, layer, prelude.slice(6).trim(), false);
    } else {
      out.rules.push({
        selectors: prelude.split(',').map((s) => s.trim()),
        layer,
        media,
        decls: parseDecls(body),
      });
    }
    i = close + 1;
  }
}

export function parseCss(css: string): ParsedCss {
  const out: ParsedCss = { statements: [], rules: [] };
  parseInto(stripComments(css), out, null, null, true);
  return out;
}

export function parseCssFile(path: string): ParsedCss {
  return parseCss(readRepoFile(path));
}

/** Declaraciones de la regla cuya lista de selectores es exactamente `selectors` (sin @media). */
export function declsFor(css: ParsedCss, selectors: string[]): Map<string, string> {
  const key = selectors.join(',');
  const rule = css.rules.find((r) => r.media === null && r.selectors.join(',') === key);
  if (!rule) throw new Error(`No hay regla para «${key}»`);
  return rule.decls;
}

export function customProps(decls: Map<string, string>, prefix = '--'): Map<string, string> {
  return new Map([...decls].filter(([k]) => k.startsWith(prefix)));
}

export const STYLES = {
  primitives: 'src/styles/01-primitives.css',
  semantic: 'src/styles/02-semantic.css',
  legacy: 'src/styles/03-legacy-bridge.css',
  base: 'src/styles/04-base.css',
  index: 'src/styles/index.css',
} as const;

export const LIGHT_SELECTORS = [':root', '[data-theme="light"]'];
export const DARK_SELECTORS = ['[data-theme="dark"]'];

/**
 * Mapa de todos los --co-* visibles en un tema: primitivas + invariantes +
 * densidad estándar + bloque del tema. Sirve para resolver var().
 */
export function themeScope(theme: 'light' | 'dark'): Map<string, string> {
  const prim = parseCssFile(STYLES.primitives);
  const sem = parseCssFile(STYLES.semantic);
  return new Map([
    ...declsFor(prim, [':root']),
    ...declsFor(sem, [':root']),
    ...declsFor(sem, [':root', '[data-density="standard"]']),
    ...declsFor(sem, theme === 'light' ? LIGHT_SELECTORS : DARK_SELECTORS),
  ]);
}

/** Resuelve var() recursivamente dentro de un scope. Lanza si una referencia no existe o hay ciclo. */
export function resolveValue(value: string, scope: Map<string, string>, seen: string[] = []): string {
  return value.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^)]*))?\)/g, (_m, name: string, fallback?: string) => {
    if (seen.includes(name)) throw new Error(`Ciclo de var(): ${[...seen, name].join(' → ')}`);
    const next = scope.get(name);
    if (next === undefined) {
      if (fallback !== undefined) return resolveValue(fallback, scope, seen);
      throw new Error(`Token sin definir: ${name}`);
    }
    return resolveValue(next, scope, [...seen, name]);
  });
}

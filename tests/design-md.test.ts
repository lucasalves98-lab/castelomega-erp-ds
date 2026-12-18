import { describe, expect, it } from 'vitest';
import { DARK_SELECTORS, LIGHT_SELECTORS, STYLES, customProps, declsFor, parseCssFile, readRepoFile } from './helpers/css';

/**
 * DESIGN.md manda: cada valor de sus tablas debe estar en 02-semantic.css,
 * idéntico (salvo espacios), en el tema que corresponde.
 */
const design = readRepoFile('DESIGN.md');

function section(start: string, end: string): string {
  const a = design.indexOf(start);
  const b = design.indexOf(end, a + start.length);
  if (a === -1 || b === -1) throw new Error(`Sección no encontrada: ${start}`);
  return design.slice(a, b);
}

const norm = (v: string): string => v.trim().replace(/\s+/g, ' ');

function tokenTable(text: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const m of text.matchAll(/^\|\s*`(--co-[\w-]+)`\s*\|\s*`([^`]+)`\s*\|\s*$/gm)) map.set(m[1]!, norm(m[2]!));
  return map;
}

function roleTable(text: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const m of text.matchAll(/^\|\s*`(success|warning|danger|info)`\s*\|\s*`([^`]+)`\s*\|\s*`([^`]+)`\s*\|\s*`([^`]+)`\s*\|/gm)) {
    map.set(`--co-${m[1]}-fg`, norm(m[2]!));
    map.set(`--co-${m[1]}-bg`, norm(m[3]!));
    map.set(`--co-${m[1]}-border`, norm(m[4]!));
  }
  return map;
}

function dataTable(): { light: Map<string, string>; dark: Map<string, string> } {
  const text = section('### 6.1', '### 6.2');
  const light = new Map<string, string>();
  const dark = new Map<string, string>();
  for (const m of text.matchAll(/^\|\s*`(--co-data-[\w-]+)`\s*\|\s*`([^`]+)`\s*\|\s*`([^`]+)`\s*\|/gm)) {
    light.set(m[1]!, norm(m[2]!));
    dark.set(m[1]!, norm(m[3]!));
  }
  return { light, dark };
}

const sem = parseCssFile(STYLES.semantic);
const css = {
  light: customProps(declsFor(sem, LIGHT_SELECTORS)),
  dark: customProps(declsFor(sem, DARK_SELECTORS)),
};

const expected = {
  light: new Map([
    ...tokenTable(section('## 4. Tokens Light', '### 4.5')),
    ...roleTable(section('### 4.5', '## 5. Tokens Dark')),
    ...dataTable().light,
  ]),
  dark: new Map([
    ...tokenTable(section('## 5. Tokens Dark', '### 5.5')),
    ...roleTable(section('### 5.5', '### 5.6')),
    ...dataTable().dark,
  ]),
};

describe.each(['light', 'dark'] as const)('DESIGN.md ↔ 02-semantic.css · tema %s', (theme) => {
  it('DESIGN.md define los 41 tokens de color del tema', () => {
    expect(expected[theme].size).toBe(41);
  });

  it.each([...expected[theme]])('%s = %s', (token, value) => {
    expect(css[theme].get(token)).toBe(value);
  });
});

describe('DESIGN.md · asimetrías resueltas', () => {
  it('§5.6 ya no deja tokens «no definido»', () => {
    expect(section('### 5.6', '## 6. Data Viz')).not.toMatch(/no definido/);
  });

  it('§6 ya no tiene valores pendientes', () => {
    expect(section('## 6. Data Viz', '## 7.')).not.toMatch(/pendientes/i);
  });
});

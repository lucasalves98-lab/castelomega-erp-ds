import type { IconName } from '@ds';

export type Theme = 'light' | 'dark';
export type Density = 'standard' | 'compact';
export type View = 'tokens' | 'components' | 'contract' | 'case' | 'quote' | 'objects';

/** Vistas del Kitchen Sink. `demo`: vista crítica a pantalla completa con el armazón del ERP. */
export const VIEWS: readonly { value: View; label: string; icon: IconName; demo?: boolean }[] = [
  { value: 'tokens', label: 'Tokens', icon: 'layout-grid' },
  { value: 'components', label: 'Componentes', icon: 'boxes' },
  { value: 'contract', label: 'Contrato @ds', icon: 'list' },
  { value: 'case', label: 'Consola 360°', icon: 'cpu', demo: true },
  { value: 'quote', label: 'Presupuesto', icon: 'file-text', demo: true },
  { value: 'objects', label: 'Objetos', icon: 'table', demo: true },
];
export const isDemo = (view: View): boolean => VIEWS.some((v) => v.value === view && v.demo);

export interface Prefs {
  theme: Theme;
  density: Density;
  view: View;
}

const KEY = 'co-ks-prefs';
const DEFAULTS: Prefs = { theme: 'light', density: 'standard', view: 'tokens' };

const isTheme = (v: unknown): v is Theme => v === 'light' || v === 'dark';
const isDensity = (v: unknown): v is Density => v === 'standard' || v === 'compact';
const isView = (v: unknown): v is View => VIEWS.some((o) => o.value === v);

/** Orden de prioridad: ?theme=&density=&view= en la URL > localStorage > defecto. */
export function loadPrefs(): Prefs {
  let stored: Partial<Prefs> = {};
  try {
    stored = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Prefs>;
  } catch {
    stored = {};
  }
  const url = new URLSearchParams(window.location.search);
  const pick = <T,>(guard: (v: unknown) => v is T, ...candidates: unknown[]): T | undefined => candidates.find(guard);
  return {
    theme: pick(isTheme, url.get('theme'), stored.theme) ?? DEFAULTS.theme,
    density: pick(isDensity, url.get('density'), stored.density) ?? DEFAULTS.density,
    view: pick(isView, url.get('view'), stored.view) ?? DEFAULTS.view,
  };
}

/**
 * Aplica tema y densidad al <html> de forma síncrona, antes de que React
 * ejecute los efectos de los hijos: así la galería lee siempre los valores
 * del tema nuevo con getComputedStyle.
 */
export function applyPrefs(prefs: Prefs): void {
  const root = document.documentElement;
  root.dataset['theme'] = prefs.theme;
  root.dataset['density'] = prefs.density;
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    /* almacenamiento no disponible (modo privado): se ignora */
  }
}

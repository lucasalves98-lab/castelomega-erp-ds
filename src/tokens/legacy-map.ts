/**
 * Puente v1 → v2. Lista completa de las variables CSS de CastelOmega v1
 * (CastelOmega-ERP/CastelOmega/tokens.css) y el token v2 al que apuntan.
 *
 * Es la fuente que consumen:
 *   - tests/legacy-bridge.test.ts (03-legacy-bridge.css debe coincidir 1:1);
 *   - la galería del Kitchen Sink (validación visual del puente).
 */

export type LegacyGroup =
  | 'primitivas'
  | 'superficies'
  | 'texto'
  | 'marca'
  | 'estado'
  | 'data-viz'
  | 'elevación'
  | 'espaciado'
  | 'radios'
  | 'dimensiones'
  | 'tipografía';

export type LegacyKind = 'color' | 'shadow' | 'length' | 'font' | 'font-family';

export interface LegacyToken {
  /** Variable v1, con guiones. */
  v1: `--${string}`;
  /** Token v2 al que apunta, con guiones. */
  v2: `--co-${string}`;
  group: LegacyGroup;
  kind: LegacyKind;
  /** Cambio de comportamiento deliberado respecto a v1. */
  note?: string;
}

export const LEGACY_TOKENS: readonly LegacyToken[] = [
  // Primitivas v1 (invariantes de tema en v1)
  { v1: '--red', v2: '--co-brand', group: 'primitivas', kind: 'color' },
  { v1: '--red-deep', v2: '--co-brand-hover', group: 'primitivas', kind: 'color' },
  { v1: '--logo-red', v2: '--co-logo-red', group: 'primitivas', kind: 'color' },
  { v1: '--graphite', v2: '--co-logo-graphite', group: 'primitivas', kind: 'color' },
  { v1: '--black', v2: '--co-gray-950', group: 'primitivas', kind: 'color', note: 'v1 era #000000 (prohibido): pasa a grafito.' },
  { v1: '--paper', v2: '--co-gray-50', group: 'primitivas', kind: 'color' },
  { v1: '--white', v2: '--co-on-brand', group: 'primitivas', kind: 'color', note: 'Nunca #ffffff puro como texto.' },

  // Superficies y líneas
  { v1: '--bg', v2: '--co-bg-canvas', group: 'superficies', kind: 'color' },
  { v1: '--surface', v2: '--co-bg-surface', group: 'superficies', kind: 'color' },
  { v1: '--surface-2', v2: '--co-bg-subtle', group: 'superficies', kind: 'color' },
  { v1: '--surface-inverse', v2: '--co-bg-inverse', group: 'superficies', kind: 'color' },
  { v1: '--line', v2: '--co-border-default', group: 'superficies', kind: 'color' },
  { v1: '--line-control', v2: '--co-border-control', group: 'superficies', kind: 'color' },
  { v1: '--overlay', v2: '--co-scrim', group: 'superficies', kind: 'color' },

  // Texto
  { v1: '--ink', v2: '--co-fg-primary', group: 'texto', kind: 'color' },
  { v1: '--ink-muted', v2: '--co-fg-secondary', group: 'texto', kind: 'color' },
  { v1: '--ink-subtle', v2: '--co-fg-muted', group: 'texto', kind: 'color' },
  { v1: '--ink-inverse', v2: '--co-fg-inverse', group: 'texto', kind: 'color' },

  // Marca y foco
  { v1: '--brand', v2: '--co-brand', group: 'marca', kind: 'color' },
  { v1: '--brand-strong', v2: '--co-brand-hover', group: 'marca', kind: 'color' },
  { v1: '--on-brand', v2: '--co-on-brand', group: 'marca', kind: 'color' },
  { v1: '--brand-text', v2: '--co-fg-link', group: 'marca', kind: 'color', note: 'Erradica los enlaces rojos: pasa a azul acero.' },
  { v1: '--brand-soft', v2: '--co-brand-soft', group: 'marca', kind: 'color' },
  { v1: '--focus', v2: '--co-focus', group: 'marca', kind: 'color' },

  // Estado
  { v1: '--success', v2: '--co-success-fg', group: 'estado', kind: 'color' },
  { v1: '--success-soft', v2: '--co-success-bg', group: 'estado', kind: 'color' },
  { v1: '--warning', v2: '--co-warning-fg', group: 'estado', kind: 'color' },
  { v1: '--warning-soft', v2: '--co-warning-bg', group: 'estado', kind: 'color' },
  { v1: '--danger', v2: '--co-danger-fg', group: 'estado', kind: 'color' },
  { v1: '--danger-soft', v2: '--co-danger-bg', group: 'estado', kind: 'color' },
  { v1: '--info', v2: '--co-info-fg', group: 'estado', kind: 'color' },
  { v1: '--info-soft', v2: '--co-info-bg', group: 'estado', kind: 'color' },

  // Data viz
  { v1: '--data-1', v2: '--co-data-1', group: 'data-viz', kind: 'color', note: 'v1 era rojo de marca: el destacado pasa a --co-data-highlight.' },
  { v1: '--data-2', v2: '--co-data-2', group: 'data-viz', kind: 'color' },
  { v1: '--data-3', v2: '--co-data-3', group: 'data-viz', kind: 'color' },
  { v1: '--data-4', v2: '--co-data-4', group: 'data-viz', kind: 'color' },
  { v1: '--data-5', v2: '--co-data-5', group: 'data-viz', kind: 'color' },
  { v1: '--data-muted', v2: '--co-data-muted', group: 'data-viz', kind: 'color' },

  // Elevación
  { v1: '--shadow-glow', v2: '--co-shadow-none', group: 'elevación', kind: 'shadow', note: 'Halo rojo prohibido: se anula.' },
  { v1: '--shadow-sm', v2: '--co-shadow-md', group: 'elevación', kind: 'shadow' },
  { v1: '--shadow-lg', v2: '--co-shadow-lg', group: 'elevación', kind: 'shadow' },

  // Espaciado (mismos pasos)
  { v1: '--space-1', v2: '--co-space-1', group: 'espaciado', kind: 'length' },
  { v1: '--space-2', v2: '--co-space-2', group: 'espaciado', kind: 'length' },
  { v1: '--space-3', v2: '--co-space-3', group: 'espaciado', kind: 'length' },
  { v1: '--space-4', v2: '--co-space-4', group: 'espaciado', kind: 'length' },
  { v1: '--space-5', v2: '--co-space-5', group: 'espaciado', kind: 'length' },
  { v1: '--space-6', v2: '--co-space-6', group: 'espaciado', kind: 'length' },
  { v1: '--space-8', v2: '--co-space-8', group: 'espaciado', kind: 'length' },
  { v1: '--space-10', v2: '--co-space-10', group: 'espaciado', kind: 'length' },
  { v1: '--space-12', v2: '--co-space-12', group: 'espaciado', kind: 'length' },
  { v1: '--space-16', v2: '--co-space-16', group: 'espaciado', kind: 'length' },
  { v1: '--space-24', v2: '--co-space-24', group: 'espaciado', kind: 'length' },

  // Radios
  { v1: '--radius-none', v2: '--co-radius-sm', group: 'radios', kind: 'length', note: 'v1 era cuadrado (0): lo funcional pasa al micro-radio de 4px.' },
  { v1: '--radius-sm', v2: '--co-radius-xs', group: 'radios', kind: 'length' },
  { v1: '--radius-full', v2: '--co-radius-full', group: 'radios', kind: 'length' },

  // Dimensiones
  { v1: '--control-sm', v2: '--co-control-sm', group: 'dimensiones', kind: 'length', note: '32 → 28px.' },
  { v1: '--control-md', v2: '--co-control-md', group: 'dimensiones', kind: 'length', note: '40 → 32px.' },
  { v1: '--control-lg', v2: '--co-control-lg', group: 'dimensiones', kind: 'length', note: '56 → 36px.' },
  { v1: '--icon-tile', v2: '--co-control-sm', group: 'dimensiones', kind: 'length', note: 'Tesela roja de 64px prohibida: queda en 28px.' },
  { v1: '--container', v2: '--co-container-max', group: 'dimensiones', kind: 'length', note: '1280px → fluido hasta 2200px.' },

  // Tipografía
  { v1: '--font-display', v2: '--co-font-display', group: 'tipografía', kind: 'font-family' },
  { v1: '--font-body', v2: '--co-font-body', group: 'tipografía', kind: 'font-family', note: 'Mulish → Inter.' },
  { v1: '--font-mono', v2: '--co-font-mono', group: 'tipografía', kind: 'font-family', note: 'Mono del sistema → JetBrains Mono.' },
  { v1: '--text-display-xl', v2: '--co-text-page-title', group: 'tipografía', kind: 'font', note: 'Escala de marketing (70px) colapsa al título de página ERP.' },
  { v1: '--text-display-lg', v2: '--co-text-page-title', group: 'tipografía', kind: 'font' },
  { v1: '--text-heading-1', v2: '--co-text-page-title', group: 'tipografía', kind: 'font' },
  { v1: '--text-heading-2', v2: '--co-text-page-title', group: 'tipografía', kind: 'font' },
  { v1: '--text-heading-3', v2: '--co-text-section-title', group: 'tipografía', kind: 'font' },
  { v1: '--text-heading-4', v2: '--co-text-section-title', group: 'tipografía', kind: 'font' },
  { v1: '--text-eyebrow', v2: '--co-text-micro-label', group: 'tipografía', kind: 'font' },
  { v1: '--text-label', v2: '--co-text-control', group: 'tipografía', kind: 'font' },
  { v1: '--text-label-sm', v2: '--co-text-micro-label', group: 'tipografía', kind: 'font' },
  { v1: '--text-button', v2: '--co-text-control', group: 'tipografía', kind: 'font' },
  { v1: '--text-kpi', v2: '--co-text-kpi', group: 'tipografía', kind: 'font' },
  { v1: '--text-lead', v2: '--co-text-body', group: 'tipografía', kind: 'font' },
  { v1: '--text-body', v2: '--co-text-body', group: 'tipografía', kind: 'font' },
  { v1: '--text-body-strong', v2: '--co-text-body-strong', group: 'tipografía', kind: 'font' },
  { v1: '--text-body-sm', v2: '--co-text-table', group: 'tipografía', kind: 'font' },
  { v1: '--text-caption', v2: '--co-text-table', group: 'tipografía', kind: 'font' },
  { v1: '--text-mono', v2: '--co-text-mono', group: 'tipografía', kind: 'font' },
];

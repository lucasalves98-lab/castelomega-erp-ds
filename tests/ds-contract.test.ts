/**
 * Contrato drop-in de @ds.
 *
 * `tests/fixtures/ds-v1-contract.d.ts` es la instantánea literal de
 * `CastelOmega/components/index.d.ts` del ERP (lucasalves98-lab/castelomega-erp@721c0ef).
 * Las aserciones de tipo comprueban que TODA combinación de props válida en
 * v1 sigue siendo válida en v2 (las props de v1 son asignables a las de v2).
 * Se verifican en `npx tsc --noEmit` (tests/ está en tsconfig); la parte de
 * runtime comprueba los exports.
 */
import type { JSXElementConstructor, SVGAttributes } from 'react';
import { describe, expect, it } from 'vitest';
import * as ds from '../src';
import type * as V1 from './fixtures/ds-v1-contract';

type Assignable<From, To> = [From] extends [To] ? true : false;
type Assert<T extends true> = T;
type Props<C> = C extends JSXElementConstructor<infer P> ? P : never;

/* ---- 25 existentes: props v1 ⊆ props v2 ---- */
export type ContractChecks = [
  Assert<Assignable<V1.TopBarProps, Props<typeof ds.TopBar>>>,
  Assert<Assignable<V1.TopBarNavItem, ds.TopBarNavItem>>,
  Assert<Assignable<V1.CardProps, Props<typeof ds.Card>>>,
  Assert<Assignable<V1.TabsProps, Props<typeof ds.Tabs>>>,
  Assert<Assignable<V1.TabItem, ds.TabItem>>,
  Assert<Assignable<V1.TableProps<{ id: string; code: string }>, ds.TableProps<{ id: string; code: string }>>>,
  Assert<Assignable<V1.TableColumn<{ id: string }>, ds.TableColumn<{ id: string }>>>,
  Assert<Assignable<V1.DialogProps, Props<typeof ds.Dialog>>>,
  Assert<Assignable<V1.StatProps, Props<typeof ds.Stat>>>,
  Assert<Assignable<V1.BadgeProps, Props<typeof ds.Badge>>>,
  Assert<Assignable<V1.TagProps, Props<typeof ds.Tag>>>,
  Assert<Assignable<V1.AlertProps, Props<typeof ds.Alert>>>,
  Assert<Assignable<V1.StepperProps, Props<typeof ds.Stepper>>>,
  Assert<Assignable<V1.InputProps, Props<typeof ds.Input>>>,
  Assert<Assignable<V1.SelectProps, Props<typeof ds.Select>>>,
  Assert<Assignable<V1.SelectOption, ds.SelectOption>>,
  Assert<Assignable<V1.CheckboxProps, Props<typeof ds.Checkbox>>>,
  Assert<Assignable<V1.RadioProps, Props<typeof ds.Radio>>>,
  Assert<Assignable<V1.SwitchProps, Props<typeof ds.Switch>>>,
  Assert<Assignable<V1.ButtonProps, Props<typeof ds.Button>>>,
  Assert<Assignable<V1.IconButtonProps, Props<typeof ds.IconButton>>>,
  Assert<Assignable<V1.IconProps, Props<typeof ds.Icon>>>,
  Assert<Assignable<V1.TooltipProps, Props<typeof ds.Tooltip>>>,
  Assert<Assignable<V1.SectionHeadProps, Props<typeof ds.SectionHead>>>,
  Assert<Assignable<V1.ChartFrameProps, Props<typeof ds.ChartFrame>>>,
  Assert<Assignable<V1.BarChartProps, Props<typeof ds.BarChart>>>,
  Assert<Assignable<V1.LineChartProps, Props<typeof ds.LineChart>>>,
  Assert<Assignable<Omit<V1.SparklineProps, keyof SVGAttributes<SVGSVGElement>> & { values: number[] }, Props<typeof ds.Sparkline>>>,
  Assert<Assignable<V1.LogoProps, Props<typeof ds.Logo>>>,
  /* ---- helpers que el ERP también importa ---- */
  Assert<Assignable<V1.RadioGroupProps, Props<typeof ds.RadioGroup>>>,
  Assert<Assignable<V1.FieldProps, Props<typeof ds.Field>>>,
  Assert<Assignable<V1.ChartSeries, ds.ChartSeries>>,
  Assert<Assignable<V1.LegendItem, ds.LegendItem>>,
  Assert<Assignable<typeof ds.formatNumber, typeof V1.formatNumber>>,
  Assert<Assignable<typeof ds.seriesColor, typeof V1.seriesColor>>,
  Assert<Assignable<typeof ds.LOGO_SOURCES, typeof V1.LOGO_SOURCES>>,
  Assert<Assignable<V1.Tone, ds.Tone>>,
  Assert<Assignable<V1.StatusTone, ds.StatusTone>>,
];

/* ---- Patrones de uso reales del ERP (deben compilar tal cual) ---- */
export function erpUsage(setRole: (r: string) => void, setChecked: (c: boolean) => void) {
  const select: Props<typeof ds.Select> = { value: 'a', onChange: (e) => setRole(e.target.value), options: [{ value: 'a', label: 'A' }], fieldClassName: 'x' };
  const check: Props<typeof ds.Checkbox> = { checked: true, onChange: (e) => setChecked(e.target.checked), label: 'Nota interna' };
  const sw: Props<typeof ds.Switch> = { checked: true, onChange: (ev) => setChecked(ev.target.checked), label: 'Portal' };
  const badge: Props<typeof ds.Badge> = { tone: 'brand', icon: false };
  const card: Props<typeof ds.Card> = { title: 'Expedición', icon: 'truck', eyebrow: 'Taller', footer: null };
  const table: ds.TableProps<{ id: string; code: string }> = {
    columns: [{ key: 'code', header: 'Expediente', sortable: true, mono: true }],
    rows: [{ id: '1', code: 'RMA-2026-0001' }],
    rowKey: 'id',
    dense: true,
    empty: 'Sin resultados',
  };
  const dialog: Props<typeof ds.Dialog> = { open: true, onClose: () => undefined, size: 'md', eyebrow: 'Approval Gate', title: 'Aprobar', actions: null };
  return [select, check, sw, badge, card, table, dialog];
}

const EXISTING = [
  'TopBar', 'Card', 'Tabs', 'Table', 'Dialog', 'Stat', 'Badge', 'Tag', 'Alert', 'Stepper', 'Input', 'Select', 'Checkbox',
  'Radio', 'Switch', 'Button', 'IconButton', 'Icon', 'Tooltip', 'SectionHead', 'ChartFrame', 'BarChart', 'LineChart', 'Sparkline', 'Logo',
] as const;

const NEW = [
  'Drawer', 'DropdownMenu', 'ContextMenu', 'Popover', 'Combobox', 'CommandPalette', 'DataToolbar', 'FilterChip', 'KeyValueList', 'Toast',
  'SegmentedControl', 'EmptyState', 'Skeleton', 'ProgressBar', 'Timeline',
] as const;

/** Exports de runtime que el ERP importa además de los 25 (inventario de src/**). */
const ERP_HELPERS = ['RadioGroup', 'StatGrid', 'formatNumber'] as const;
/** Resto de exports de la superficie v1 (window.CastelOmegaDS) que conservamos. */
const V1_EXTRA = ['Field', 'Legend', 'seriesColor', 'LOGO_SOURCES'] as const;

describe('Contrato @ds · exports', () => {
  it.each(EXISTING)('existente drop-in: %s', (name) => {
    expect(ds[name], name).toBeDefined();
  });

  it.each(NEW)('nuevo ERP v2: %s', (name) => {
    expect(ds[name], name).toBeDefined();
  });

  it.each([...ERP_HELPERS, ...V1_EXTRA])('helper v1: %s', (name) => {
    expect(ds[name], name).toBeDefined();
  });

  it('25 + 15 = 40 componentes', () => {
    expect(new Set([...EXISTING, ...NEW]).size).toBe(40);
  });

  it('Icon conserva `Icon.names` (v1)', () => {
    expect(Array.isArray(ds.Icon.names)).toBe(true);
  });

  it('formatNumber mantiene el formato es-ES de v1', () => {
    expect(ds.formatNumber(1284)).toBe('1.284');
    expect(ds.formatNumber(7.4, 1)).toBe('7,4');
    expect(ds.formatNumber(-3)).toBe('−3');
    expect(ds.formatNumber(Number.NaN)).toBe('—');
  });

  it('seriesColor sigue el orden fijo y nunca cicla', () => {
    expect(ds.seriesColor(0)).toBe('var(--co-data-1)');
    expect(ds.seriesColor(4)).toBe('var(--co-data-5)');
    expect(ds.seriesColor(5)).toBe('var(--co-data-muted)');
  });
});

import type { IconWeight } from '@phosphor-icons/react';
import type { SVGAttributes } from 'react';
import { cx } from '../_shared/utils';
import { ICONS, ICON_NAMES, type IconName } from './registry';

export type { IconName } from './registry';
export type IconWeightName = Extract<IconWeight, 'regular' | 'duotone' | 'fill' | 'bold'>;

/** `sm` 14 (denso) · `md` 16 (UI) · `lg` 20 · `xl` 24 · número en px · `null` hereda (1.15em). */
export type IconSize = 'sm' | 'md' | 'lg' | 'xl' | number | null;

const PX = { sm: 14, md: 16, lg: 20, xl: 24 } as const;

export interface IconProps extends Omit<SVGAttributes<SVGSVGElement>, 'name' | 'weight'> {
  /** Nombre del set curado v1 (p. ej. `wrench`, `cpu`, `truck`) o semántico v2. */
  name: IconName | (string & {});
  size?: IconSize | undefined;
  /** `regular` en reposo; `duotone`/`fill` para estado activo (DESIGN.md §8.4). */
  weight?: IconWeightName | undefined;
  /** Nombre accesible cuando el icono transmite significado por sí solo. */
  label?: string | undefined;
}

const warned = new Set<string>();

/** Icon · adaptador único sobre `@phosphor-icons/react`. Decorativo por defecto. */
export function Icon({ name, size = 'md', weight, label, className, style, ...rest }: IconProps) {
  const entry = ICONS[name];
  if (!entry) {
    if (!warned.has(name)) {
      warned.add(name);
      console.warn(`[CastelOmega Icon] icono desconocido «${name}»`);
    }
    return null;
  }
  const Glyph = entry.icon;
  const px = size === null ? '1.15em' : typeof size === 'number' ? size : PX[size];
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const };
  return (
    <Glyph
      className={cx('co-icon', className)}
      size={px}
      weight={weight ?? entry.weight ?? 'regular'}
      focusable="false"
      data-icon={name}
      {...(style ? { style } : {})}
      {...a11y}
      {...(rest as object)}
    />
  );
}

/** Compatibilidad v1: `Icon.names` lista los nombres admitidos. */
Icon.names = ICON_NAMES;

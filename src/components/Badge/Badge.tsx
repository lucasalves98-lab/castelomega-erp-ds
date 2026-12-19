import type { HTMLAttributes } from 'react';
import { cx } from '../_shared/utils';
import { Icon, type IconName } from '../Icon/Icon';

export type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';
export type StatusTone = 'info' | 'success' | 'warning' | 'danger';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  /**
   * Tono semántico. `brand` se acepta por compatibilidad v1 pero se pinta
   * neutro reforzado: el rojo de marca no es un color de estado (DESIGN.md §3.2).
   */
  tone?: Tone | undefined;
  /** `soft` (relleno desaturado) · `outline` · `dot` (punto de estado, estilo Vercel/Linear). */
  variant?: 'soft' | 'outline' | 'dot' | undefined;
  /** Nombre de icono; los tonos de estado traen el suyo; `false` lo oculta. */
  icon?: IconName | (string & {}) | false | undefined;
  /** Alias v1 de `variant="dot"`. */
  dot?: boolean | undefined;
  count?: number | undefined;
}

const STATUS_ICON: Partial<Record<Tone, IconName>> = {
  success: 'circle-check',
  warning: 'triangle-alert',
  danger: 'circle-x',
  info: 'info',
};

/** Badge · etiqueta de estado compacta (no interactiva). El color nunca va solo: icono o punto + texto. */
export function Badge({ tone = 'neutral', variant, icon, dot = false, count, className, children, ...rest }: BadgeProps) {
  const kind = variant ?? (dot ? 'dot' : 'soft');
  const isCount = count !== undefined;
  const glyph = icon === false ? null : (icon ?? STATUS_ICON[tone] ?? null);
  return (
    <span className={cx('co-badge', `co-badge--${tone}`, `co-badge--${kind}`, isCount && 'co-badge--count', className)} {...rest}>
      {kind === 'dot' ? <i className="co-badge__dot" aria-hidden="true" /> : null}
      {kind !== 'dot' && !isCount && glyph ? <Icon name={glyph} size={12} weight="bold" className="co-badge__icon" /> : null}
      {isCount ? (count > 99 ? '99+' : count) : children}
    </span>
  );
}

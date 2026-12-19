import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '../_shared/utils';
import { Icon, type IconName } from '../Icon/Icon';

export interface FilterChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value'> {
  /** Campo filtrado, p. ej. «Estado». */
  label: string;
  /** Valor aplicado, p. ej. «Pendiente cliente». Sin valor, el chip invita a filtrar. */
  value?: ReactNode | undefined;
  icon?: IconName | (string & {}) | undefined;
  /** Quita el filtro (muestra ×). */
  onClear?: (() => void) | undefined;
  clearLabel?: string | undefined;
}

/**
 * FilterChip · filtro de una lista: «Campo: valor ×». Sin valor es un
 * disparador discontinuo (+ Campo). Pensado para abrir un Popover/Menu.
 */
export function FilterChip({ label, value, icon, onClear, clearLabel = 'Quitar filtro', className, ...rest }: FilterChipProps) {
  const applied = value !== undefined && value !== null && value !== '';
  return (
    <span className={cx('co-filter-chip', applied ? 'co-filter-chip--applied' : 'co-filter-chip--empty', className)}>
      <button type="button" className="co-filter-chip__main" {...rest}>
        <Icon name={icon ?? (applied ? 'filter' : 'plus')} size="sm" weight={applied ? 'fill' : 'regular'} />
        <span className="co-filter-chip__label">{applied ? `${label}:` : label}</span>
        {applied ? <span className="co-filter-chip__value">{value}</span> : null}
      </button>
      {applied && onClear ? (
        <button type="button" className="co-filter-chip__clear" aria-label={`${clearLabel}: ${label}`} onClick={onClear}>
          <Icon name="x" size={12} />
        </button>
      ) : null}
    </span>
  );
}

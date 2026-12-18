import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../_shared/utils';
import { Icon } from '../Icon/Icon';

export interface StatDelta {
  value: ReactNode;
  direction: 'up' | 'down';
  /** El color sigue a `good`, no a la dirección (un plazo que baja es bueno). */
  good: boolean;
}

export interface StatProps extends HTMLAttributes<HTMLDivElement> {
  label?: ReactNode | undefined;
  value: ReactNode;
  unit?: ReactNode | undefined;
  delta?: StatDelta | undefined;
  /** Base de la medida, p. ej. «Últimos 30 días · 412 expedientes». */
  note?: ReactNode | undefined;
  /** 0–100. */
  progress?: number | undefined;
  /** `inline`: etiqueta y valor en una línea (barra sticky de Economía). */
  variant?: 'default' | 'inline' | undefined;
}

/** Stat · un KPI: etiqueta, valor (+unidad, Chakra Petch, tabular), delta y base. */
export function Stat({ label, value, unit, delta, note, progress, variant = 'default', className, ...rest }: StatProps) {
  const pct = (n: number) => `${Math.max(0, Math.min(100, n))}%`;
  return (
    <div className={cx('co-stat', `co-stat--${variant}`, className)} {...rest}>
      {label ? <span className="co-stat__label">{label}</span> : null}
      <div className="co-stat__value">
        {value}
        {unit ? <span className="co-stat__unit">{unit}</span> : null}
      </div>
      {delta ? (
        <span className={cx('co-stat__delta', delta.good ? 'co-stat__delta--good' : 'co-stat__delta--bad')}>
          <Icon name={delta.direction === 'down' ? 'trending-down' : 'trending-up'} size="sm" />
          {delta.value}
          <span className="co-sr-only">{delta.good ? ' (mejora)' : ' (empeora)'}</span>
        </span>
      ) : null}
      {progress !== undefined ? (
        <div className="co-stat__track" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <i style={{ width: pct(progress) }} />
        </div>
      ) : null}
      {note ? <div className="co-stat__note">{note}</div> : null}
    </div>
  );
}

/** StatGrid · rejilla de Stats con divisorias de 1px (columnas auto-fit). */
export function StatGrid({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx('co-stat-grid', className)} {...rest}>
      {children}
    </div>
  );
}

import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../_shared/utils';

export interface ProgressBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Nombre de la medida; siempre es el nombre accesible. */
  label: string;
  value: number;
  max?: number | undefined;
  /** Texto del valor, p. ej. «12.300 € de 15.000 €». Por defecto, el porcentaje. */
  valueText?: string | undefined;
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger' | undefined;
  /** Umbral sobre la barra (mínimo, escalón, objetivo), en las unidades de `value`. */
  marker?: { value: number; label: string } | undefined;
  note?: ReactNode | undefined;
}

/**
 * ProgressBar · parte de un total (crédito dispuesto, escalón de rappel,
 * ocurrencia de una avería). La cifra va siempre escrita: ni la longitud ni
 * el color son el único portador del dato.
 */
export function ProgressBar({ label, value, max = 100, valueText, tone = 'neutral', marker, note, className, ...rest }: ProgressBarProps) {
  const share = (n: number) => (max > 0 ? Math.max(0, Math.min(100, (n / max) * 100)) : 0);
  const text = valueText ?? `${Math.round(share(value))} %`;
  return (
    <div className={cx('co-progress', `co-progress--${tone}`, className)} {...rest}>
      <div className="co-progress__head">
        <span className="co-progress__label">{label}</span>
        <span className="co-progress__value">{text}</span>
      </div>
      <div
        className="co-progress__track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.max(0, Math.min(max, value))}
        aria-valuetext={marker ? `${text}. ${marker.label}` : text}
      >
        <i style={{ width: `${share(value)}%` }} />
        {marker ? <b style={{ insetInlineStart: `${share(marker.value)}%` }} title={marker.label} /> : null}
      </div>
      {note ? <div className="co-progress__note">{note}</div> : null}
    </div>
  );
}

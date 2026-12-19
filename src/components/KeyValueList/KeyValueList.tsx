import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../_shared/utils';

export interface KeyValueItem {
  key?: string | undefined;
  label: ReactNode;
  value: ReactNode;
  /** Valor monoespaciado (SN, referencias, ubicaciones WMS, importes). */
  mono?: boolean | undefined;
  /** Alinea a la derecha con `tabular-nums` (cifras). */
  numeric?: boolean | undefined;
}

export interface KeyValueListProps extends HTMLAttributes<HTMLDListElement> {
  items: KeyValueItem[];
  /**
   * `inline`: etiqueta | valor en dos columnas (cae a apilado si el
   * contenedor mide < 220px). `stacked`: etiqueta encima del valor.
   */
  layout?: 'inline' | 'stacked' | undefined;
  /** Ancho de la columna de etiquetas en `inline`. */
  labelWidth?: string | undefined;
}

/**
 * KeyValueList · ficha de atributos para el inspector de un expediente.
 * Diseñada para columnas de 240–272px: los valores largos parten por
 * cualquier punto y los badges envuelven sin solaparse.
 */
export function KeyValueList({ items, layout = 'inline', labelWidth, className, style, ...rest }: KeyValueListProps) {
  return (
    <div className="co-kv-wrap">
      <dl
        className={cx('co-kv', `co-kv--${layout}`, className)}
        style={labelWidth ? { ['--co-kv-label' as string]: labelWidth, ...style } : style}
        {...rest}
      >
        {items.map((it, i) => (
          <div key={it.key ?? i} className="co-kv__row">
            <dt className="co-kv__label">{it.label}</dt>
            <dd className={cx('co-kv__value', it.mono && 'co-mono', it.numeric && 'co-kv__value--num')}>{it.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

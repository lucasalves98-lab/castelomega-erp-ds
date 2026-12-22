import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../_shared/utils';
import { Icon, type IconName } from '../Icon/Icon';

export interface TimelineItem {
  id: string;
  title: ReactNode;
  /** Cuándo, ya formateado en es-ES. */
  when: string;
  icon?: IconName | (string & {}) | undefined;
  /** Quién lo hizo. */
  actor?: string | undefined;
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger' | undefined;
  /** Detalle bajo el título: motivo, nota o un bloque propio. */
  children?: ReactNode;
}

export interface TimelineProps extends Omit<HTMLAttributes<HTMLOListElement>, 'children'> {
  items: readonly TimelineItem[];
  /** Nombre accesible de la lista. */
  label: string;
}

/** Timeline · traza cronológica de un registro (el orden lo da quien la usa). Una línea por hecho y detalle opcional. */
export function Timeline({ items, label, className, ...rest }: TimelineProps) {
  return (
    <ol className={cx('co-timeline', className)} aria-label={label} {...rest}>
      {items.map((t) => (
        <li key={t.id} className={cx('co-timeline__item', `co-timeline__item--${t.tone ?? 'neutral'}`)}>
          <span className="co-timeline__mark">
            <Icon name={t.icon ?? 'hash'} size={14} />
          </span>
          <div className="co-timeline__body">
            <div className="co-timeline__head">
              <span className="co-timeline__title">{t.title}</span>
              <span className="co-timeline__meta">
                {t.actor ? `${t.actor} · ` : null}
                <time>{t.when}</time>
              </span>
            </div>
            {t.children ? <div className="co-timeline__detail">{t.children}</div> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

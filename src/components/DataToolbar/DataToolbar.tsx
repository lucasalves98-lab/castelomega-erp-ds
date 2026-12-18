import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../_shared/utils';
import { Icon } from '../Icon/Icon';

export interface DataToolbarSearch {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string | undefined;
  label?: string | undefined;
}

export interface DataToolbarProps extends HTMLAttributes<HTMLDivElement> {
  /** Búsqueda local de la lista. */
  search?: DataToolbarSearch | undefined;
  /** FilterChips u otros filtros. */
  filters?: ReactNode | undefined;
  /** Recuento o resumen («128 expedientes»). */
  summary?: ReactNode | undefined;
  /** Acciones a la derecha (vista, exportar, crear). */
  actions?: ReactNode | undefined;
}

/**
 * DataToolbar · barra encima de una tabla: búsqueda, filtros, resumen y
 * acciones. Se pliega en dos filas en anchos estrechos sin desbordar.
 */
export function DataToolbar({ search, filters, summary, actions, className, children, ...rest }: DataToolbarProps) {
  return (
    <div className={cx('co-data-toolbar', className)} {...rest}>
      <div className="co-data-toolbar__main">
        {search ? (
          <label className="co-control co-control--sm co-data-toolbar__search">
            <Icon name="search" size="sm" className="co-control__icon" />
            <span className="co-sr-only">{search.label ?? 'Buscar'}</span>
            <input
              type="search"
              className="co-input"
              value={search.value}
              placeholder={search.placeholder ?? 'Buscar…'}
              onChange={(e) => search.onChange(e.target.value)}
            />
          </label>
        ) : null}
        {filters ? <div className="co-data-toolbar__filters">{filters}</div> : null}
        {children}
      </div>
      {summary || actions ? (
        <div className="co-data-toolbar__side">
          {summary ? <span className="co-data-toolbar__summary">{summary}</span> : null}
          {actions ? <div className="co-data-toolbar__actions">{actions}</div> : null}
        </div>
      ) : null}
    </div>
  );
}

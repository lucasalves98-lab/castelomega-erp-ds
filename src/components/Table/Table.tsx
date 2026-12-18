import { useMemo, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../_shared/utils';
import { Icon } from '../Icon/Icon';

export interface TableColumn<Row = any> {
  key: string;
  header: ReactNode;
  align?: 'left' | 'right' | 'center' | undefined;
  width?: number | string | undefined;
  /** Monoespaciada (series, referencias, importes). */
  mono?: boolean | undefined;
  /**
   * Ordenable. Si la tabla recibe `onSortChange`, todas las columnas lo son
   * salvo `sortable: false`.
   */
  sortable?: boolean | undefined;
  render?: ((row: Row) => ReactNode) | undefined;
  /** Valor para ordenar (por defecto `row[key]`). */
  sortValue?: ((row: Row) => string | number | null | undefined) | undefined;
}

export type SortDirection = 'asc' | 'desc';
export interface TableSort {
  key: string;
  direction: SortDirection;
}

export interface TableProps<Row = any> {
  columns: TableColumn<Row>[];
  rows: Row[];
  rowKey?: string | undefined;
  caption?: string | undefined;
  /** `compact` 34px · `default` 40px. Sin valor, sigue la densidad global. */
  density?: 'compact' | 'default' | undefined;
  /** Alias v1 de `density="compact"`. */
  dense?: boolean | undefined;
  /** Orden controlado. `null` = sin orden. */
  sort?: TableSort | null | undefined;
  onSortChange?: ((sort: TableSort | null) => void) | undefined;
  /** Las filas ya llegan ordenadas (orden en servidor): la tabla solo pinta `aria-sort`. */
  manualSort?: boolean | undefined;
  onRowClick?: ((row: Row) => void) | undefined;
  selectedKey?: string | number | undefined;
  empty?: ReactNode | undefined;
  footer?: ReactNode | undefined;
  /** Alto máximo: el cuerpo hace scroll y la cabecera queda fija (sticky). */
  maxHeight?: number | string | undefined;
  className?: string | undefined;
}

const ARIA: Record<SortDirection, 'ascending' | 'descending'> = { asc: 'ascending', desc: 'descending' };

function compare(x: unknown, y: unknown): number {
  if (typeof x === 'number' && typeof y === 'number') return x - y;
  if (x === null || x === undefined) return y === null || y === undefined ? 0 : 1;
  if (y === null || y === undefined) return -1;
  return String(x).localeCompare(String(y), 'es', { numeric: true, sensitivity: 'base' });
}

/**
 * Table · tabla de registros (expedientes, equipos, pedidos). Ordenable
 * controlada (`sort` + `onSortChange`) o no controlada (columnas `sortable`,
 * como v1). Cada `<th>` ordenable escribe `aria-sort`
 * `ascending | descending | none`; las columnas `align="right"` usan
 * `tabular-nums`. Fila seleccionada con indicador de 2px.
 */
export function Table<Row = any>({
  columns, rows, rowKey = 'id', caption, density, dense = false, sort, onSortChange, manualSort = false,
  onRowClick, selectedKey, empty = 'Sin resultados', footer, maxHeight, className,
}: TableProps<Row>) {
  const [innerSort, setInnerSort] = useState<TableSort | null>(null);
  const controlled = sort !== undefined;
  const current = controlled ? sort : innerSort;
  const isSortable = (c: TableColumn<Row>) => c.sortable === true || (c.sortable !== false && Boolean(onSortChange));

  const sorted = useMemo(() => {
    if (!current || manualSort) return rows;
    const col = columns.find((c) => c.key === current.key);
    const get = (r: Row) => (col?.sortValue ? col.sortValue(r) : (r as Record<string, unknown>)[current.key]);
    const copy = rows.slice();
    copy.sort((a, b) => (current.direction === 'asc' ? 1 : -1) * compare(get(a), get(b)));
    return copy;
  }, [rows, current, columns, manualSort]);

  const toggle = (key: string) => {
    const next: TableSort | null =
      current && current.key === key ? (current.direction === 'asc' ? { key, direction: 'desc' } : null) : { key, direction: 'asc' };
    if (!controlled) setInnerSort(next);
    onSortChange?.(next);
  };

  const rowDensity = density ?? (dense ? 'compact' : undefined);
  const style = maxHeight !== undefined ? ({ maxHeight } as CSSProperties) : undefined;

  return (
    <div className={cx('co-table-wrap', maxHeight !== undefined && 'co-table-wrap--scroll', className)} style={style}>
      <table className={cx('co-table', rowDensity && `co-table--${rowDensity}`, onRowClick && 'co-table--clickable')}>
        {caption ? <caption className="co-sr-only">{caption}</caption> : null}
        <thead>
          <tr>
            {columns.map((c) => {
              const sortable = isSortable(c);
              const active = current && current.key === c.key ? current.direction : null;
              return (
                <th
                  key={c.key}
                  scope="col"
                  style={{ width: c.width, textAlign: c.align }}
                  className={cx(c.align === 'right' && 'co-table__num', sortable && 'co-table__th--sortable')}
                  aria-sort={sortable ? (active ? ARIA[active] : 'none') : undefined}
                >
                  {sortable ? (
                    <button type="button" className={cx('co-table__sort', active && 'co-table__sort--active')} onClick={() => toggle(c.key)}>
                      <span>{c.header}</span>
                      <Icon
                        name={active === 'asc' ? 'arrow-up' : active === 'desc' ? 'arrow-down' : 'arrow-up-down'}
                        size={12}
                        weight={active ? 'bold' : 'regular'}
                        className="co-table__sort-icon"
                      />
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 ? (
            <tr className="co-table__empty-row">
              <td className="co-table__empty" colSpan={columns.length}>
                {empty}
              </td>
            </tr>
          ) : (
            sorted.map((r, i) => {
              const k = (r as Record<string, unknown>)[rowKey] as string | number | undefined;
              const selected = selectedKey !== undefined ? selectedKey === k : undefined;
              return (
                <tr
                  key={k ?? i}
                  aria-selected={selected}
                  tabIndex={onRowClick ? 0 : undefined}
                  onClick={onRowClick ? () => onRowClick(r) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (e: KeyboardEvent<HTMLTableRowElement>) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onRowClick(r);
                          }
                        }
                      : undefined
                  }
                >
                  {columns.map((c) => (
                    <td key={c.key} style={{ textAlign: c.align }} className={cx(c.mono && 'co-table__mono', c.align === 'right' && 'co-table__num')}>
                      {c.render ? c.render(r) : ((r as Record<string, unknown>)[c.key] as ReactNode)}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
      {footer ? <div className="co-table__footer">{footer}</div> : null}
    </div>
  );
}

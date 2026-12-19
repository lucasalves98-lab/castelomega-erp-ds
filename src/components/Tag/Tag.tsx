import type { HTMLAttributes, MouseEvent } from 'react';
import { cx } from '../_shared/utils';
import { Icon, type IconName } from '../Icon/Icon';

export interface TagProps extends Omit<HTMLAttributes<HTMLElement>, 'onClick'> {
  icon?: IconName | (string & {}) | undefined;
  selected?: boolean | undefined;
  onClick?: ((e: MouseEvent) => void) | undefined;
  onRemove?: ((e: MouseEvent) => void) | undefined;
  removeLabel?: string | undefined;
}

/**
 * Tag · chip para palabras clave (marca, familia, taller). Estático
 * (`<span>`); con `selected`/`onClick` es un conmutador (`<button aria-pressed>`);
 * `onRemove` añade ×.
 */
export function Tag({ icon, selected, onClick, onRemove, removeLabel = 'Quitar', className, children, ...rest }: TagProps) {
  const selectable = typeof onClick === 'function' || selected !== undefined;
  const classes = cx('co-tag', selectable && 'co-tag--selectable', selected && 'co-tag--selected', className);
  const content = (
    <>
      {icon ? <Icon name={icon} size="sm" weight={selected ? 'fill' : undefined} /> : null}
      <span className="co-tag__text">{children}</span>
    </>
  );
  if (selectable) {
    return (
      <button type="button" className={classes} aria-pressed={Boolean(selected)} onClick={onClick} {...rest}>
        {content}
      </button>
    );
  }
  return (
    <span className={classes} {...rest}>
      {content}
      {onRemove ? (
        <button
          type="button"
          className="co-tag__remove"
          aria-label={`${removeLabel} ${typeof children === 'string' ? children : ''}`.trim()}
          onClick={onRemove}
        >
          <Icon name="x" size={12} />
        </button>
      ) : null}
    </span>
  );
}

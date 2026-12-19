import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cx, type Size } from '../_shared/utils';
import { Icon, type IconName } from '../Icon/Icon';
import { Tooltip } from '../Tooltip/Tooltip';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName | (string & {});
  /** Nombre accesible obligatorio (y texto del tooltip). */
  label: string;
  variant?: 'secondary' | 'ghost' | 'primary' | 'subtle' | 'danger' | undefined;
  size?: Size | undefined;
  round?: boolean | undefined;
  /** Muestra `label` como Tooltip portaled. */
  tooltip?: boolean | undefined;
  /** Estado activo (p. ej. panel abierto): icono en `fill`. */
  pressed?: boolean | undefined;
}

/** IconButton · un icono en un control cuadrado; `label` es el nombre accesible. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon, label, variant = 'secondary', size, round = false, tooltip = false, pressed, type = 'button', className, ...rest },
  ref,
) {
  const button = (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      aria-pressed={pressed}
      className={cx('co-btn', 'co-btn--icon-only', 'co-icon-btn', `co-btn--${variant}`, size && `co-btn--${size}`, round && 'co-icon-btn--round', className)}
      {...rest}
    >
      <Icon name={icon} size={size === 'sm' ? 'sm' : size === 'lg' ? 'lg' : 'md'} weight={pressed ? 'fill' : undefined} />
    </button>
  );
  return tooltip ? <Tooltip content={label}>{button}</Tooltip> : button;
});

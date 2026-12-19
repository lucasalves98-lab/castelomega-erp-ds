import { forwardRef, type ButtonHTMLAttributes, type ReactNode, type Ref } from 'react';
import { cx, type Size } from '../_shared/utils';
import { Icon, type IconName } from '../Icon/Icon';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'subtle';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** `primary` (rojo, uno por vista) · `secondary` · `ghost` · `subtle` · `danger` (destructivo, siempre con verbo). */
  variant?: ButtonVariant | undefined;
  /** `sm` 28 · `md` 32 · `lg` 36. Sin `size`, sigue la densidad. */
  size?: Size | undefined;
  block?: boolean | undefined;
  icon?: IconName | (string & {}) | ReactNode | undefined;
  trailingIcon?: IconName | (string & {}) | undefined;
  loading?: boolean | undefined;
  /** Renderiza un enlace con aspecto de botón. */
  href?: string | undefined;
}

export function Spinner({ className }: { className?: string | undefined }) {
  return <span className={cx('co-spinner', className)} aria-hidden="true" />;
}

export function renderIcon(icon: ButtonProps['icon'], size: 'sm' | 'md' = 'md') {
  if (icon === undefined || icon === null || icon === false) return null;
  return typeof icon === 'string' ? <Icon name={icon} size={size} /> : icon;
}

/** Button · alturas ERP, sin mayúsculas, deshabilitado siempre neutro (DESIGN.md §3.4). */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size, block = false, icon, trailingIcon, loading = false, href, disabled = false, type = 'button', className, children, ...rest },
  ref,
) {
  const classes = cx(
    'co-btn',
    `co-btn--${variant}`,
    size && `co-btn--${size}`,
    block && 'co-btn--block',
    loading && 'co-btn--loading',
    !children && 'co-btn--icon-only',
    className,
  );
  const iconSize = size === 'sm' ? 'sm' : 'md';
  const content = (
    <>
      {loading ? <Spinner /> : renderIcon(icon, iconSize)}
      {children !== undefined && children !== null && children !== false ? <span className="co-btn__label">{children}</span> : null}
      {trailingIcon && !loading ? <Icon name={trailingIcon} size={iconSize} className="co-btn__trail" /> : null}
    </>
  );
  if (href) {
    const anchorRest = rest as unknown as Record<string, unknown>;
    return (
      <a
        ref={ref as unknown as Ref<HTMLAnchorElement>}
        href={disabled ? undefined : href}
        aria-disabled={disabled || undefined}
        className={classes}
        {...anchorRest}
      >
        {content}
      </a>
    );
  }
  return (
    <button ref={ref} type={type} disabled={disabled || loading} aria-busy={loading || undefined} className={classes} {...rest}>
      {content}
    </button>
  );
});

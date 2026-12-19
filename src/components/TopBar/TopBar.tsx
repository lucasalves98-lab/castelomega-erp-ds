import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../_shared/utils';
import { Icon } from '../Icon/Icon';

export interface TopBarNavItem {
  label: string;
  href?: string | undefined;
  active?: boolean | undefined;
  /** Abre un menú: muestra un caret (en v1 era un «+» rojo). */
  menu?: boolean | undefined;
  onClick?: (() => void) | undefined;
}

export interface TopBarProps extends HTMLAttributes<HTMLElement> {
  logo?: ReactNode | undefined;
  /** Nombre de la app tras el logo, p. ej. «Gestión RMA». */
  product?: ReactNode | undefined;
  nav?: TopBarNavItem[] | undefined;
  actions?: ReactNode | undefined;
  /** `surface` (defecto: superficie + borde de 1px) · `inverse` (grafito, el aspecto de v1, solo explícito). */
  tone?: 'inverse' | 'surface' | undefined;
}

/**
 * TopBar · cabecera de aplicación de 48px: logo, producto, navegación
 * (indicador rojo de 2px en la activa, sin mayúsculas) y acciones. Sin
 * desborde a 1366px: la navegación cede y hace scroll horizontal propio.
 */
export function TopBar({ logo, nav = [], actions, product, tone = 'surface', className, ...rest }: TopBarProps) {
  return (
    <header className={cx('co-topbar', `co-topbar--${tone}`, className)} data-theme={tone === 'inverse' ? 'dark' : undefined} {...rest}>
      <div className="co-topbar__brand">
        {logo}
        {product ? <span className="co-topbar__product">{product}</span> : null}
      </div>
      {nav.length > 0 ? (
        <nav className="co-topbar__nav" aria-label="Principal">
          {nav.map((n) => {
            const content = (
              <>
                {n.label}
                {n.menu ? <Icon name="chevron-down" size="sm" className="co-topbar__caret" /> : null}
              </>
            );
            const common = {
              'aria-current': n.active ? ('page' as const) : undefined,
              'aria-haspopup': n.menu ? ('menu' as const) : undefined,
              className: cx('co-topbar__link', n.active && 'co-topbar__link--active'),
              onClick: n.onClick,
            };
            return n.href ? (
              <a key={n.label} href={n.href} {...common}>
                {content}
              </a>
            ) : (
              <button key={n.label} type="button" {...common}>
                {content}
              </button>
            );
          })}
        </nav>
      ) : (
        <span className="co-topbar__spacer" />
      )}
      {actions ? <div className="co-topbar__actions">{actions}</div> : null}
    </header>
  );
}

import type { ElementType, HTMLAttributes, ReactNode } from 'react';
import { cx } from '../_shared/utils';
import { Icon, type IconName } from '../Icon/Icon';

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** `default` (superficie + borde) · `raised` (sombra) · `outline` (transparente). */
  variant?: 'default' | 'raised' | 'outline' | undefined;
  /** Micro-eyebrow de 11px junto al título. */
  eyebrow?: ReactNode | undefined;
  title?: ReactNode | undefined;
  titleAs?: ElementType | undefined;
  /**
   * Icono lineal de 15px en la cabecera fina. En v1 pintaba una tesela roja
   * de 64px: aquí se absorbe sin la tesela (DESIGN.md §9).
   */
  icon?: IconName | (string & {}) | undefined;
  /** Slot de acciones a la derecha de la cabecera (v2). */
  actions?: ReactNode | undefined;
  media?: ReactNode | undefined;
  footer?: ReactNode | undefined;
  href?: string | undefined;
  /** Cuerpo sin relleno (tablas a sangre, listas). */
  flush?: boolean | undefined;
  bodyClassName?: string | undefined;
}

/**
 * Card · contenedor de un asunto con cabecera fina de 36–38px (sigue la
 * densidad): icono lineal 15px, título, eyebrow y acciones. Sin teselas rojas.
 */
export function Card({
  variant = 'default', eyebrow, title, titleAs: TitleTag = 'h3', icon, actions, media, footer, href, flush = false,
  bodyClassName, className, children, ...rest
}: CardProps) {
  const Root: ElementType = href ? 'a' : 'div';
  const hasHead = Boolean(title || eyebrow || icon || actions);
  return (
    <Root
      href={href}
      className={cx('co-card', `co-card--${variant}`, href && 'co-card--interactive', className)}
      {...rest}
    >
      {hasHead ? (
        <header className="co-card__head">
          {icon ? <Icon name={icon} size={15} className="co-card__icon" /> : null}
          <div className="co-card__heading">
            {title ? <TitleTag className="co-card__title">{title}</TitleTag> : null}
            {eyebrow ? <span className="co-card__eyebrow">{eyebrow}</span> : null}
          </div>
          {actions ? <div className="co-card__actions">{actions}</div> : null}
        </header>
      ) : null}
      {media ? <div className="co-card__media">{media}</div> : null}
      {children !== undefined && children !== null && children !== false ? (
        <div className={cx('co-card__body', flush && 'co-card__body--flush', bodyClassName)}>
          {typeof children === 'string' ? <p className="co-card__text">{children}</p> : children}
        </div>
      ) : null}
      {footer ? <footer className="co-card__footer">{footer}</footer> : null}
    </Root>
  );
}

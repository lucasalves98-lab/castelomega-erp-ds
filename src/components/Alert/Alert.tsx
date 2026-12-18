import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../_shared/utils';
import type { StatusTone } from '../Badge/Badge';
import { Icon, type IconName } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';

export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  tone?: StatusTone | undefined;
  title?: ReactNode | undefined;
  actions?: ReactNode | undefined;
  onDismiss?: (() => void) | undefined;
  dismissLabel?: string | undefined;
  /** Icono propio (por defecto el del tono). */
  icon?: IconName | (string & {}) | undefined;
}

const ICON_FOR: Record<StatusTone, IconName> = { info: 'info', success: 'circle-check', warning: 'triangle-alert', danger: 'circle-alert' };

/**
 * Alert · mensaje en línea compacto con acento izquierdo de 2px y relleno
 * desaturado. Di qué pasó, qué significa y qué hacer.
 */
export function Alert({ tone = 'info', title, actions, onDismiss, dismissLabel = 'Cerrar', icon, className, children, ...rest }: AlertProps) {
  const role = tone === 'danger' || tone === 'warning' ? 'alert' : 'status';
  return (
    <div role={role} className={cx('co-alert', `co-alert--${tone}`, className)} {...rest}>
      <Icon name={icon ?? ICON_FOR[tone]} size="md" weight="fill" className="co-alert__icon" />
      <div className="co-alert__content">
        {title ? <p className="co-alert__title">{title}</p> : null}
        {children ? <div className="co-alert__body">{children}</div> : null}
        {actions ? <div className="co-alert__actions">{actions}</div> : null}
      </div>
      {onDismiss ? <IconButton icon="x" label={dismissLabel} variant="ghost" size="sm" onClick={onDismiss} className="co-alert__dismiss" /> : null}
    </div>
  );
}

import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../_shared/utils';
import { Icon, type IconName } from '../Icon/Icon';

export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  icon?: IconName | (string & {}) | undefined;
  title: ReactNode;
  /** Qué falta y cómo conseguirlo: el vacío enseña la interfaz. */
  description?: ReactNode | undefined;
  actions?: ReactNode | undefined;
  /** `compact` para celdas de tabla y paneles estrechos. */
  size?: 'default' | 'compact' | undefined;
}

/** EmptyState · estado vacío que explica el siguiente paso. */
export function EmptyState({ icon = 'inbox', title, description, actions, size = 'default', className, ...rest }: EmptyStateProps) {
  return (
    <div className={cx('co-empty', `co-empty--${size}`, className)} {...rest}>
      <span className="co-empty__icon" aria-hidden="true">
        <Icon name={icon} size={size === 'compact' ? 'md' : 'lg'} weight="duotone" />
      </span>
      <p className="co-empty__title">{title}</p>
      {description ? <p className="co-empty__desc">{description}</p> : null}
      {actions ? <div className="co-empty__actions">{actions}</div> : null}
    </div>
  );
}

import type { ElementType, HTMLAttributes, ReactNode } from 'react';
import { cx } from '../_shared/utils';

export interface SectionHeadProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  eyebrow?: ReactNode | undefined;
  title: ReactNode;
  lead?: ReactNode | undefined;
  actions?: ReactNode | undefined;
  /**
   * `page` (título de pantalla, Chakra Petch 20/26) · `section` (Inter 14/20).
   * `hero` se acepta por compatibilidad v1 y se pinta como `page`: el ERP no
   * tiene escala de marketing.
   */
  level?: 'page' | 'section' | 'hero' | undefined;
  as?: ElementType | undefined;
}

/** SectionHead · título de pantalla o de sección con entradilla y acciones. */
export function SectionHead({ eyebrow, title, lead, actions, level = 'page', as, className, ...rest }: SectionHeadProps) {
  const visual = level === 'hero' ? 'page' : level;
  const Tag: ElementType = as ?? (visual === 'section' ? 'h2' : 'h1');
  return (
    <div className={cx('co-section-head', `co-section-head--${visual}`, className)} {...rest}>
      <div className="co-section-head__text">
        {eyebrow ? <span className="co-eyebrow">{eyebrow}</span> : null}
        <Tag className="co-section-head__title">{title}</Tag>
        {lead ? <p className="co-section-head__lead">{lead}</p> : null}
      </div>
      {actions ? <div className="co-section-head__actions">{actions}</div> : null}
    </div>
  );
}

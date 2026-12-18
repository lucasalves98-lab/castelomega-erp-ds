import { Popover as BasePopover } from '@base-ui/react/popover';
import type { CSSProperties, ReactElement, ReactNode } from 'react';
import { cx } from '../_shared/utils';
import { Icon } from '../Icon/Icon';

export interface PopoverProps {
  trigger: ReactElement;
  title?: ReactNode | undefined;
  description?: ReactNode | undefined;
  children?: ReactNode;
  side?: 'bottom' | 'top' | 'left' | 'right' | undefined;
  align?: 'start' | 'center' | 'end' | undefined;
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Ancho del panel en px. Por defecto 320. */
  width?: number | undefined;
  /** Muestra botón de cierre en la cabecera. */
  closable?: boolean | undefined;
  className?: string | undefined;
}

/** Popover · panel no modal anclado (Base UI) en Portal con `--co-z-popover`. */
export function Popover({
  trigger, title, description, children, side = 'bottom', align = 'start', open, onOpenChange, width = 320, closable = false, className,
}: PopoverProps) {
  return (
    <BasePopover.Root {...(open !== undefined ? { open } : {})} {...(onOpenChange ? { onOpenChange: (o: boolean) => onOpenChange(o) } : {})}>
      <BasePopover.Trigger render={trigger} />
      <BasePopover.Portal>
        <BasePopover.Positioner className="co-positioner" side={side} align={align} sideOffset={6} collisionPadding={8}>
          <BasePopover.Popup className={cx('co-popup', 'co-popover', className)} style={{ '--co-popover-w': `${width}px` } as CSSProperties}>
            {title || closable ? (
              <div className="co-popover__head">
                {title ? <BasePopover.Title className="co-popover__title">{title}</BasePopover.Title> : <span />}
                {closable ? (
                  <BasePopover.Close className="co-btn co-btn--ghost co-btn--sm co-btn--icon-only co-icon-btn" aria-label="Cerrar">
                    <Icon name="x" size="sm" />
                  </BasePopover.Close>
                ) : null}
              </div>
            ) : null}
            {description ? <BasePopover.Description className="co-popover__desc">{description}</BasePopover.Description> : null}
            {children}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}

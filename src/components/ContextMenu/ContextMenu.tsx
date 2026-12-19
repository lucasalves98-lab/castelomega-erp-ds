import { ContextMenu as BaseContextMenu } from '@base-ui/react/context-menu';
import type { ReactNode } from 'react';
import { cx } from '../_shared/utils';
import { renderMenuEntries, type MenuEntry } from '../DropdownMenu/menuItems';

export interface ContextMenuProps {
  /** Zona que abre el menú con clic derecho / pulsación larga / Mayús+F10. */
  children: ReactNode;
  items: readonly MenuEntry[];
  label?: string | undefined;
  className?: string | undefined;
  /** Clase de la zona disparadora. */
  triggerClassName?: string | undefined;
}

/** ContextMenu · menú contextual (Base UI) en Portal, con la misma anatomía que DropdownMenu. */
export function ContextMenu({ children, items, label, className, triggerClassName }: ContextMenuProps) {
  return (
    <BaseContextMenu.Root>
      <BaseContextMenu.Trigger className={cx('co-context-trigger', triggerClassName)}>{children}</BaseContextMenu.Trigger>
      <BaseContextMenu.Portal>
        <BaseContextMenu.Positioner className="co-positioner">
          <BaseContextMenu.Popup className={cx('co-popup', 'co-menu', className)} aria-label={label}>
            {renderMenuEntries(items, 'cm')}
          </BaseContextMenu.Popup>
        </BaseContextMenu.Positioner>
      </BaseContextMenu.Portal>
    </BaseContextMenu.Root>
  );
}

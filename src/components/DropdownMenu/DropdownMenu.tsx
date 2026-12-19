import { Menu } from '@base-ui/react/menu';
import type { ReactElement } from 'react';
import { cx } from '../_shared/utils';
import { renderMenuEntries, type MenuEntry } from './menuItems';

export type { MenuActionItem, MenuCheckboxEntry, MenuEntry, MenuGroupEntry, MenuSeparatorEntry } from './menuItems';

export interface DropdownMenuProps {
  /** Elemento disparador (normalmente un Button o IconButton). */
  trigger: ReactElement;
  items: readonly MenuEntry[];
  side?: 'bottom' | 'top' | 'left' | 'right' | undefined;
  align?: 'start' | 'center' | 'end' | undefined;
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Nombre accesible del menú. */
  label?: string | undefined;
  className?: string | undefined;
}

/**
 * DropdownMenu · Base UI Menu en Portal (`--co-z-popover`): grupos,
 * separadores de 1px, iconos Phosphor y atajos `<kbd>` alineados a la derecha.
 * Flechas, Home/End, typeahead y Escape los gestiona Base UI.
 */
export function DropdownMenu({ trigger, items, side = 'bottom', align = 'start', open, onOpenChange, label, className }: DropdownMenuProps) {
  return (
    <Menu.Root {...(open !== undefined ? { open } : {})} {...(onOpenChange ? { onOpenChange: (o: boolean) => onOpenChange(o) } : {})}>
      <Menu.Trigger render={trigger} />
      <Menu.Portal>
        <Menu.Positioner className="co-positioner" side={side} align={align} sideOffset={4}>
          <Menu.Popup className={cx('co-popup', 'co-menu', className)} aria-label={label}>
            {renderMenuEntries(items)}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

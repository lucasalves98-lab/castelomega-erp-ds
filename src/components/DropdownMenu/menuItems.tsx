import { Menu } from '@base-ui/react/menu';
import type { ReactNode } from 'react';
import { cx } from '../_shared/utils';
import { Icon, type IconName } from '../Icon/Icon';

export interface MenuActionItem {
  type?: 'item' | undefined;
  id?: string | undefined;
  label: string;
  icon?: IconName | (string & {}) | undefined;
  /** Atajo mostrado como `<kbd>` alineado a la derecha, p. ej. `['Ctrl', 'D']` o `'⌘D'`. */
  shortcut?: string | readonly string[] | undefined;
  description?: ReactNode | undefined;
  onSelect?: (() => void) | undefined;
  disabled?: boolean | undefined;
  /** Acción destructiva: texto en `--co-danger-fg` (siempre con verbo). */
  danger?: boolean | undefined;
}

export interface MenuCheckboxEntry {
  type: 'checkbox';
  id?: string | undefined;
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  shortcut?: string | readonly string[] | undefined;
  disabled?: boolean | undefined;
}

export interface MenuSeparatorEntry {
  type: 'separator';
  id?: string | undefined;
}

export interface MenuGroupEntry {
  type: 'group';
  id?: string | undefined;
  label: string;
  items: MenuEntry[];
}

export type MenuEntry = MenuActionItem | MenuCheckboxEntry | MenuSeparatorEntry | MenuGroupEntry;

export function Shortcut({ keys }: { keys: string | readonly string[] }) {
  const list = typeof keys === 'string' ? [keys] : keys;
  return (
    <span className="co-kbd" aria-hidden="true">
      {list.map((k) => (
        <kbd key={k}>{k}</kbd>
      ))}
    </span>
  );
}

/** Renderiza entradas con las partes de Menu (compartidas por ContextMenu). */
export function renderMenuEntries(entries: readonly MenuEntry[], prefix = 'm'): ReactNode {
  return entries.map((e, i) => {
    const key = e.id ?? `${prefix}-${i}`;
    if (e.type === 'separator') return <Menu.Separator key={key} className="co-separator" />;
    if (e.type === 'group') {
      return (
        <Menu.Group key={key} className="co-menu__group">
          <Menu.GroupLabel className="co-group-label">{e.label}</Menu.GroupLabel>
          {renderMenuEntries(e.items, key)}
        </Menu.Group>
      );
    }
    if (e.type === 'checkbox') {
      return (
        <Menu.CheckboxItem
          key={key}
          className="co-option co-menu__item"
          checked={e.checked}
          onCheckedChange={(c) => e.onCheckedChange(c)}
          disabled={Boolean(e.disabled)}
          closeOnClick={false}
        >
          <span className="co-menu__check">
            <Menu.CheckboxItemIndicator>
              <Icon name="check" size="sm" />
            </Menu.CheckboxItemIndicator>
          </span>
          <span className="co-option__text">{e.label}</span>
          {e.shortcut ? <Shortcut keys={e.shortcut} /> : null}
        </Menu.CheckboxItem>
      );
    }
    return (
      <Menu.Item
        key={key}
        className={cx('co-option', 'co-menu__item', e.danger && 'co-menu__item--danger')}
        disabled={Boolean(e.disabled)}
        label={e.label}
        onClick={() => e.onSelect?.()}
      >
        {e.icon ? <Icon name={e.icon} size="md" className="co-option__icon" /> : null}
        <span className="co-option__text">
          {e.label}
          {e.description ? <span className="co-option__desc">{e.description}</span> : null}
        </span>
        {e.shortcut ? <Shortcut keys={e.shortcut} /> : null}
      </Menu.Item>
    );
  });
}

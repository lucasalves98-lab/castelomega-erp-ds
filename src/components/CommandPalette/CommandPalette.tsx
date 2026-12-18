import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useLayer } from '../_shared/layers';
import { cx } from '../_shared/utils';
import { Shortcut } from '../DropdownMenu/menuItems';
import { Icon, type IconName } from '../Icon/Icon';

export interface Command {
  id: string;
  label: string;
  /** Grupo visible (p. ej. «Navegación», «Expediente»). */
  group?: string | undefined;
  icon?: IconName | (string & {}) | undefined;
  description?: string | undefined;
  shortcut?: string | readonly string[] | undefined;
  /** Términos extra para la búsqueda (códigos, sinónimos). */
  keywords?: readonly string[] | undefined;
  disabled?: boolean | undefined;
  onSelect: () => void;
}

export interface CommandPaletteProps {
  commands: readonly Command[];
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Atajo global Ctrl+K / ⌘K. Por defecto `true`. */
  hotkey?: boolean | undefined;
  placeholder?: string | undefined;
  emptyMessage?: string | undefined;
  label?: string | undefined;
}

const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export function filterCommands(commands: readonly Command[], query: string): Command[] {
  const tokens = fold(query).split(/\s+/).filter(Boolean);
  if (!tokens.length) return [...commands];
  return commands.filter((c) => {
    const hay = fold([c.label, c.group ?? '', c.description ?? '', ...(c.keywords ?? [])].join(' '));
    return tokens.every((t) => hay.includes(t));
  });
}

/**
 * CommandPalette · `Ctrl+K` / `⌘K`. Diálogo en Portal (`--co-z-command`) con
 * búsqueda agrupada y navegación completa por teclado: ↑ ↓ mueven, Intro
 * ejecuta, Escape cierra (solo esta capa).
 */
export function CommandPalette({
  commands, open, onOpenChange, hotkey = true, placeholder = 'Buscar expediente, acción o pantalla…',
  emptyMessage = 'Ningún comando coincide', label = 'Paleta de comandos',
}: CommandPaletteProps) {
  const [inner, setInner] = useState(false);
  const isOpen = open ?? inner;
  const setOpen = (o: boolean) => {
    if (open === undefined) setInner(o);
    onOpenChange?.(o);
  };
  const layer = useLayer(isOpen);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/:/g, '');
  const listId = `co-cmd-${uid}-list`;
  const optId = (i: number) => `co-cmd-${uid}-opt-${i}`;

  const results = useMemo(() => filterCommands(commands, query), [commands, query]);
  const groups = useMemo(() => {
    const map = new Map<string, { cmd: Command; index: number }[]>();
    results.forEach((cmd, index) => {
      const g = cmd.group ?? 'Comandos';
      if (!map.has(g)) map.set(g, []);
      map.get(g)!.push({ cmd, index });
    });
    return [...map];
  }, [results]);

  // Atajo global
  const openRef = useRef(isOpen);
  openRef.current = isOpen;
  const setOpenRef = useRef(setOpen);
  setOpenRef.current = setOpen;
  useEffect(() => {
    if (!hotkey) return undefined;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpenRef.current(!openRef.current);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [hotkey]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActive(0);
    }
  }, [isOpen]);

  useEffect(() => {
    listRef.current?.querySelector(`#${CSS.escape(optId(active))}`)?.scrollIntoView?.({ block: 'nearest' });
    // optId depende solo de uid
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const run = (cmd: Command | undefined) => {
    if (!cmd || cmd.disabled) return;
    setOpen(false);
    cmd.onSelect();
  };

  const move = (delta: number) => {
    if (!results.length) return;
    let i = active;
    for (let n = 0; n < results.length; n++) {
      i = (i + delta + results.length) % results.length;
      if (!results[i]?.disabled) break;
    }
    setActive(i);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      move(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      move(-1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(results[active]);
    }
  };

  return (
    <BaseDialog.Root
      open={isOpen}
      onOpenChange={(next, details) => {
        if (!next && details.reason === 'escape-key' && !layer.isTop()) {
          details.cancel();
          return;
        }
        setOpen(next);
      }}
    >
      <BaseDialog.Portal className="co-layer-portal" data-co-layer="command">
        <BaseDialog.Backdrop className="co-dialog-backdrop co-command-backdrop" forceRender />
        <BaseDialog.Viewport className="co-dialog-viewport co-command-viewport">
          <BaseDialog.Popup className="co-command" aria-label={label} data-layer-id={layer.id}>
            <BaseDialog.Title className="co-sr-only">{label}</BaseDialog.Title>
            <div className="co-command__search">
              <Icon name="search" size="md" className="co-command__search-icon" />
              <input
                className="co-command__input"
                role="combobox"
                aria-expanded="true"
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={results.length ? optId(active) : undefined}
                aria-label={label}
                placeholder={placeholder}
                value={query}
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onKeyDown}
              />
              <span className="co-kbd" aria-hidden="true">
                <kbd>Esc</kbd>
              </span>
            </div>
            <div ref={listRef} id={listId} role="listbox" aria-label={label} className="co-command__list">
              {results.length === 0 ? <p className="co-command__empty">{emptyMessage}</p> : null}
              {groups.map(([group, entries]) => (
                <div key={group} role="group" aria-labelledby={`${listId}-${fold(group).replace(/\W+/g, '-')}`}>
                  <div className="co-group-label" id={`${listId}-${fold(group).replace(/\W+/g, '-')}`}>
                    {group}
                  </div>
                  {entries.map(({ cmd, index }) => (
                    <div
                      key={cmd.id}
                      id={optId(index)}
                      role="option"
                      aria-selected={index === active}
                      aria-disabled={cmd.disabled || undefined}
                      data-highlighted={index === active ? '' : undefined}
                      data-disabled={cmd.disabled ? '' : undefined}
                      className={cx('co-option', 'co-command__item')}
                      onMouseMove={() => index !== active && setActive(index)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => run(cmd)}
                    >
                      {cmd.icon ? <Icon name={cmd.icon} size="md" className="co-option__icon" /> : null}
                      <span className="co-option__text">
                        {cmd.label}
                        {cmd.description ? <span className="co-option__desc">{cmd.description}</span> : null}
                      </span>
                      {cmd.shortcut ? <Shortcut keys={cmd.shortcut} /> : null}
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <footer className="co-command__foot" aria-hidden="true">
              <span className="co-kbd">
                <kbd>↑</kbd>
                <kbd>↓</kbd> navegar
              </span>
              <span className="co-kbd">
                <kbd>Intro</kbd> ejecutar
              </span>
              <span className="co-kbd">
                <kbd>Ctrl</kbd>
                <kbd>K</kbd> abrir / cerrar
              </span>
            </footer>
          </BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

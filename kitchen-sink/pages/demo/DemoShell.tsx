import { useMemo, useState, type ReactNode } from 'react';
import {
  Button, CommandPalette, Drawer, DropdownMenu, Icon, IconButton, Logo, SegmentedControl, Tooltip, TopBar, useToast, type Command, type IconName,
} from '@ds';
import { VIEWS, type Density, type Prefs, type Theme, type View } from '../../lib/prefs';
import { useHotkey, useMediaQuery } from './hooks';

interface Module {
  id: string;
  label: string;
  icon: IconName;
  /** Vista del Kitchen Sink que lo demuestra. */
  view?: View;
}

const GROUPS: { label: string; items: Module[] }[] = [
  {
    label: 'Operativa',
    items: [
      { id: 'tower', label: 'Torre de control', icon: 'gauge' },
      { id: 'objects', label: 'Objetos', icon: 'table', view: 'objects' },
      { id: 'queues', label: 'Colas vivas', icon: 'kanban' },
      { id: 'case', label: 'Consola 360°', icon: 'cpu', view: 'case' },
    ],
  },
  {
    label: 'Taller y logística',
    items: [
      { id: 'workshop', label: 'Taller', icon: 'wrench' },
      { id: 'wms', label: 'Almacén WMS', icon: 'warehouse' },
      { id: 'shipping', label: 'Expediciones', icon: 'truck' },
      { id: 'field', label: 'Campo', icon: 'hard-hat' },
    ],
  },
  {
    label: 'Dirección',
    items: [
      { id: 'analytics', label: 'Analytics', icon: 'chart-line' },
      { id: 'settings', label: 'Ajustes', icon: 'settings' },
    ],
  },
];

interface DemoShellProps {
  prefs: Prefs;
  onPrefs: (patch: Partial<Prefs>) => void;
  /** Códigos de expediente que ofrece la paleta de comandos. */
  cases: readonly { code: string; customer: string }[];
  onOpenCase: (code: string) => void;
  children: ReactNode;
}

function SideNav({ active, collapsed, onSelect }: { active: View; collapsed: boolean; onSelect: (m: Module) => void }) {
  return (
    <nav aria-label="Módulos" className="co-demo-side__nav">
      {GROUPS.map((g) => (
        <div key={g.label} className="co-demo-side__group">
          <span className="co-demo-side__label co-eyebrow">{g.label}</span>
          <ul>
            {g.items.map((m) => {
              // El editor de presupuesto no tiene entrada propia: es uno de los Objetos.
              const page = m.view === active;
              const on = page || (active === 'quote' && m.view === 'objects');
              const item = (
                <button type="button" className="co-demo-side__item" aria-current={page ? 'page' : on || undefined} aria-label={m.label} onClick={() => onSelect(m)}>
                  <Icon name={m.icon} size="md" weight={on ? 'duotone' : 'regular'} />
                  <span className="co-demo-side__text">{m.label}</span>
                </button>
              );
              return (
                <li key={m.id}>
                  {collapsed ? (
                    <Tooltip content={m.label} placement="right">
                      {item}
                    </Tooltip>
                  ) : (
                    item
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** Armazón del ERP para las vistas críticas: TopBar de 48px y Sidebar de 208 ↔ 52px (DESIGN.md §13.1). */
export function DemoShell({ prefs, onPrefs, cases, onOpenCase, children }: DemoShellProps) {
  const toast = useToast();
  const mobile = useMediaQuery('(max-width: 900px)');
  const [collapsed, setCollapsed] = useState(() => typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 1100px)').matches);
  const [menu, setMenu] = useState(false);
  const [palette, setPalette] = useState(false);
  useHotkey('[', () => (mobile ? setMenu((v) => !v) : setCollapsed((v) => !v)));

  const select = (m: Module) => {
    setMenu(false);
    if (m.view) onPrefs({ view: m.view });
    else toast.add({ title: `${m.label} no forma parte de esta preview`, description: 'Las vistas críticas son Objetos, Consola 360° y Presupuesto.', tone: 'info' });
  };

  const commands = useMemo<Command[]>(
    () => [
      ...VIEWS.map((v) => ({ id: `view-${v.value}`, group: 'Vistas', label: v.label, icon: v.icon, onSelect: () => onPrefs({ view: v.value }) })),
      ...cases.map((c) => ({ id: c.code, group: 'Expedientes abiertos', label: `${c.code} · ${c.customer}`, icon: 'hash', onSelect: () => onOpenCase(c.code) })),
      { id: 'theme', group: 'Preferencias', label: 'Cambiar tema claro / oscuro', icon: 'moon', onSelect: () => onPrefs({ theme: prefs.theme === 'dark' ? 'light' : 'dark' }) },
    ],
    [cases, onOpenCase, onPrefs, prefs.theme],
  );

  return (
    <div className="co-demo-app" data-collapsed={collapsed || undefined}>
      <TopBar
        className="co-demo-topbar"
        logo={
          <>
            {mobile ? <IconButton icon="menu" label="Abrir módulos" variant="ghost" size="sm" onClick={() => setMenu(true)} /> : null}
            <Logo height={22} />
          </>
        }
        product="Gestión RMA"
        actions={
          <>
            <Button variant="secondary" size="sm" icon="search" className="co-demo-search" onClick={() => setPalette(true)} aria-label="Buscar expediente o acción">
              Buscar expediente o acción
              <span className="co-kbd" aria-hidden="true">
                <kbd>Ctrl</kbd>
                <kbd>K</kbd>
              </span>
            </Button>
            {mobile ? null : (
              <>
                <SegmentedControl<Density>
                  label="Densidad"
                  size="sm"
                  iconOnly
                  value={prefs.density}
                  onChange={(density) => onPrefs({ density })}
                  options={[
                    { value: 'compact', label: 'Compacta', icon: 'rows' },
                    { value: 'standard', label: 'Estándar', icon: 'menu' },
                  ]}
                />
                <SegmentedControl<Theme>
                  label="Tema"
                  size="sm"
                  iconOnly
                  value={prefs.theme}
                  onChange={(theme) => onPrefs({ theme })}
                  options={[
                    { value: 'light', label: 'Claro', icon: 'sun' },
                    { value: 'dark', label: 'Oscuro', icon: 'moon' },
                  ]}
                />
              </>
            )}
            <DropdownMenu
              label="Kitchen Sink"
              align="end"
              trigger={<IconButton icon="layout-grid" label="Vistas del Kitchen Sink" variant="ghost" size="sm" />}
              items={[
                { type: 'group', label: 'Vistas críticas', items: VIEWS.filter((v) => v.demo).map((v) => ({ label: v.label, icon: v.icon, onSelect: () => onPrefs({ view: v.value }) })) },
                { type: 'group', label: 'Design System', items: VIEWS.filter((v) => !v.demo).map((v) => ({ label: v.label, icon: v.icon, onSelect: () => onPrefs({ view: v.value }) })) },
                { type: 'separator' },
                { type: 'checkbox', label: 'Tema oscuro', checked: prefs.theme === 'dark', onCheckedChange: (on) => onPrefs({ theme: on ? 'dark' : 'light' }) },
                { type: 'checkbox', label: 'Densidad compacta', checked: prefs.density === 'compact', onCheckedChange: (on) => onPrefs({ density: on ? 'compact' : 'standard' }) },
              ]}
            />
          </>
        }
      />
      <div className="co-demo-body">
        {mobile ? (
          <Drawer open={menu} onClose={() => setMenu(false)} side="left" size="sm" title="Módulos">
            <SideNav active={prefs.view} collapsed={false} onSelect={select} />
          </Drawer>
        ) : (
          <aside className="co-demo-side" aria-label="Barra lateral">
            <SideNav active={prefs.view} collapsed={collapsed} onSelect={select} />
            <div className="co-demo-side__foot">
              <button
                type="button"
                className="co-demo-side__item"
                aria-expanded={!collapsed}
                aria-label={collapsed ? 'Expandir barra lateral' : 'Plegar barra lateral'}
                title={collapsed ? 'Expandir barra lateral ( [ )' : undefined}
                onClick={() => setCollapsed((v) => !v)}
              >
                <Icon name="sidebar" size="md" />
                <span className="co-demo-side__text">Plegar</span>
                <span className="co-kbd" aria-hidden="true">
                  <kbd>[</kbd>
                </span>
              </button>
            </div>
          </aside>
        )}
        <main className="co-demo-main" id="contenido">
          {children}
        </main>
      </div>
      <CommandPalette commands={commands} open={palette} onOpenChange={setPalette} />
    </div>
  );
}

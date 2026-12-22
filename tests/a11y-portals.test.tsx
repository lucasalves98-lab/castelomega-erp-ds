import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  Button, Combobox, Dialog, Drawer, DropdownMenu, Input, Popover, Select, Table, Tabs, Tooltip, TooltipProvider, TopBar, layerStack,
  type TableColumn, type TableSort,
} from '../src';
import { parseCssFile } from './helpers/css';

/** Sube por los ancestros hasta el hijo directo de <body>. */
function bodyChildOf(el: Element): Element | null {
  let n: Element | null = el;
  while (n && n.parentElement !== document.body) n = n.parentElement;
  return n;
}

/** El elemento cuelga de <body> fuera del contenedor de render (está en un Portal). */
function expectPortaled(el: Element, container: Element) {
  expect(container.contains(el)).toBe(false);
  expect(bodyChildOf(el)).not.toBeNull();
  expect(bodyChildOf(el)).not.toBe(container);
}

const escape = (target: Element | Document = document.activeElement ?? document.body) =>
  act(() => {
    fireEvent.keyDown(target, { key: 'Escape', code: 'Escape' });
  });

describe('Portales a document.body', () => {
  it('Dialog', async () => {
    const { container } = render(
      <div style={{ overflow: 'hidden' }}>
        <Dialog open title="Registrar PO" onClose={() => undefined}>
          cuerpo
        </Dialog>
      </div>,
    );
    const dialog = await screen.findByRole('dialog', { name: 'Registrar PO' });
    expectPortaled(dialog, container);
  });

  it('Drawer', async () => {
    const { container } = render(
      <Drawer open title="Pricing AI" onClose={() => undefined}>
        x
      </Drawer>,
    );
    const drawer = await screen.findByRole('dialog', { name: 'Pricing AI' });
    expectPortaled(drawer, container);
    expect(drawer).toHaveClass('co-drawer');
  });

  it('Select (listbox al abrir)', async () => {
    const { container } = render(<Select label="Departamento" options={['Electrónica', 'Motores']} defaultValue="Motores" />);
    const trigger = screen.getByRole('combobox', { name: 'Departamento' });
    act(() => {
      fireEvent.click(trigger);
    });
    const listbox = await screen.findByRole('listbox');
    expectPortaled(listbox, container);
    expect(within(listbox).getAllByRole('option')).toHaveLength(2);
  });

  it('Combobox (listbox al escribir)', async () => {
    const { container } = render(<Combobox label="Referencia" items={['6SN1118', '6SL3120', 'A06B-6079']} />);
    const input = screen.getByRole('combobox', { name: 'Referencia' });
    act(() => {
      input.focus();
      fireEvent.change(input, { target: { value: '6S' } });
    });
    // jsdom no emite el InputEvent confiable con el que Base UI abre al teclear: abrimos con ↓ (flujo de teclado real).
    act(() => {
      fireEvent.keyDown(input, { key: 'ArrowDown' });
    });
    const listbox = await screen.findByRole('listbox');
    expectPortaled(listbox, container);
    expect(within(listbox).getAllByRole('option')).toHaveLength(2);
  });

  it('Popover', async () => {
    const { container } = render(<Popover open title="Condiciones" trigger={<button type="button">Ver</button>}>Validez 10 días</Popover>);
    const popup = await screen.findByText('Validez 10 días');
    expectPortaled(popup, container);
  });

  it('DropdownMenu', async () => {
    const { container } = render(
      <DropdownMenu open trigger={<button type="button">Acciones</button>} items={[{ label: 'Duplicar', shortcut: ['Ctrl', 'D'] }]} />,
    );
    const menu = await screen.findByRole('menu');
    expectPortaled(menu, container);
    // atajo como <kbd>
    expect(within(menu).getByText('Ctrl').tagName).toBe('KBD');
  });

  it('Tooltip (con TooltipProvider)', async () => {
    const { container } = render(
      <TooltipProvider delay={0}>
        <Tooltip content="Último contacto hace 3 días" delay={0}>
          <button type="button">Seguimiento</button>
        </Tooltip>
      </TooltipProvider>,
    );
    const trigger = screen.getByRole('button', { name: 'Seguimiento' });
    // semántica v1: el disparador queda descrito aunque el popup no esté abierto
    expect(trigger).toHaveAccessibleDescription('Último contacto hace 3 días');
    act(() => {
      fireEvent.focus(trigger);
      trigger.focus();
    });
    await waitFor(() => expect(document.querySelector('.co-tooltip')).not.toBeNull());
    expectPortaled(document.querySelector('.co-tooltip')!, container);
  });
});

describe('Pila real de Escape', () => {
  it('Dialog sobre Dialog: el primer Escape cierra solo el hijo; el segundo, el padre', async () => {
    const closeParent = vi.fn();
    const closeChild = vi.fn();
    function Nested() {
      const [parent, setParent] = useState(true);
      const [child, setChild] = useState(true);
      return (
        <Dialog
          open={parent}
          title="Padre"
          onClose={() => {
            closeParent();
            setParent(false);
          }}
        >
          <Dialog
            open={child}
            title="Hijo"
            onClose={() => {
              closeChild();
              setChild(false);
            }}
          >
            <input aria-label="campo hijo" />
          </Dialog>
        </Dialog>
      );
    }
    render(<Nested />);
    await screen.findByRole('dialog', { name: 'Hijo' });
    expect(layerStack()).toHaveLength(2);
    // Velo del hijo más ligero (capa apilada); el del padre, completo.
    const veils = [...document.querySelectorAll('.co-dialog-backdrop')];
    expect(veils.filter((v) => v.classList.contains('co-dialog-backdrop--stacked'))).toHaveLength(1);
    expect(veils.filter((v) => !v.classList.contains('co-dialog-backdrop--stacked'))).toHaveLength(1);

    await escape();
    await waitFor(() => expect(closeChild).toHaveBeenCalledTimes(1));
    expect(closeParent).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Hijo' })).toBeNull());

    await escape();
    await waitFor(() => expect(closeParent).toHaveBeenCalledTimes(1));
    expect(closeChild).toHaveBeenCalledTimes(1);
  });

  it('Dialog sobre Drawer (hermanos en el árbol, no anidados): Escape cierra primero el Dialog', async () => {
    const closeDrawer = vi.fn();
    const closeDialog = vi.fn();
    function Siblings() {
      const [drawer, setDrawer] = useState(true);
      const [dialog, setDialog] = useState(false);
      return (
        <>
          <Drawer
            open={drawer}
            title="Sourcing"
            onClose={() => {
              closeDrawer();
              setDrawer(false);
            }}
          >
            <Button onClick={() => setDialog(true)}>Pedir aprobación</Button>
          </Drawer>
          <Dialog
            open={dialog}
            title="Aprobar"
            onClose={() => {
              closeDialog();
              setDialog(false);
            }}
          >
            <input aria-label="motivo" />
          </Dialog>
        </>
      );
    }
    render(<Siblings />);
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Pedir aprobación' }));
    });
    await screen.findByRole('dialog', { name: 'Aprobar' });
    expect(layerStack()).toHaveLength(2);

    await escape();
    await waitFor(() => expect(closeDialog).toHaveBeenCalledTimes(1));
    expect(closeDrawer).not.toHaveBeenCalled();

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Aprobar' })).toBeNull());
    await escape();
    await waitFor(() => expect(closeDrawer).toHaveBeenCalledTimes(1));
  });

  it('Dialog active={false} ignora Escape, no se muestra y conserva el estado', async () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <Dialog open active={false} title="Oculto" onClose={onClose}>
        <input aria-label="borrador" defaultValue="" />
      </Dialog>,
    );
    await escape(document.body);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog', { name: 'Oculto' })).toBeNull();
    expect(layerStack()).toEqual([]);

    rerender(
      <Dialog open active title="Oculto" onClose={onClose}>
        <input aria-label="borrador" defaultValue="" />
      </Dialog>,
    );
    await screen.findByRole('dialog', { name: 'Oculto' });
    await escape();
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    rerender(<Dialog open={false} title="Oculto" onClose={onClose} />);
  });

  it('Drawer active={false} ignora Escape', async () => {
    const onClose = vi.fn();
    render(
      <Drawer open active={false} title="Pestaña oculta" onClose={onClose}>
        x
      </Drawer>,
    );
    await escape(document.body);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog', { name: 'Pestaña oculta' })).toBeNull();
  });
});

describe('Table · aria-sort controlado', () => {
  type Row = { id: string; code: string; amount: number };
  const rows: Row[] = [
    { id: '1', code: 'RMA-2026-0003', amount: 30 },
    { id: '2', code: 'RMA-2026-0001', amount: 100 },
    { id: '3', code: 'RMA-2026-0002', amount: 5 },
  ];
  const columns: TableColumn<Row>[] = [
    { key: 'code', header: 'Expediente', mono: true },
    { key: 'amount', header: 'Importe', align: 'right' },
    { key: 'note', header: 'Nota', sortable: false },
  ];

  function Controlled({ onChange }: { onChange: (s: TableSort | null) => void }) {
    const [sort, setSort] = useState<TableSort | null>(null);
    return (
      <Table
        columns={columns}
        rows={rows}
        sort={sort}
        onSortChange={(s) => {
          onChange(s);
          setSort(s);
        }}
      />
    );
  }

  it('cicla none → ascending → descending → none y reordena', () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    const th = () => screen.getByRole('columnheader', { name: /Importe/ });
    const codes = () => screen.getAllByRole('row').slice(1).map((r) => within(r).getAllByRole('cell')[0]!.textContent);

    expect(th()).toHaveAttribute('aria-sort', 'none');
    expect(screen.getByRole('columnheader', { name: /Expediente/ })).toHaveAttribute('aria-sort', 'none');

    fireEvent.click(within(th()).getByRole('button'));
    expect(th()).toHaveAttribute('aria-sort', 'ascending');
    expect(onChange).toHaveBeenLastCalledWith({ key: 'amount', direction: 'asc' });
    expect(codes()).toEqual(['RMA-2026-0002', 'RMA-2026-0003', 'RMA-2026-0001']);

    fireEvent.click(within(th()).getByRole('button'));
    expect(th()).toHaveAttribute('aria-sort', 'descending');
    expect(codes()).toEqual(['RMA-2026-0001', 'RMA-2026-0003', 'RMA-2026-0002']);

    fireEvent.click(within(th()).getByRole('button'));
    expect(th()).toHaveAttribute('aria-sort', 'none');
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('una sola columna ordenada a la vez; `sortable: false` no escribe aria-sort', () => {
    render(<Table columns={columns} rows={rows} sort={{ key: 'code', direction: 'desc' }} onSortChange={() => undefined} />);
    expect(screen.getByRole('columnheader', { name: /Expediente/ })).toHaveAttribute('aria-sort', 'descending');
    expect(screen.getByRole('columnheader', { name: /Importe/ })).toHaveAttribute('aria-sort', 'none');
    expect(screen.getByRole('columnheader', { name: 'Nota' })).not.toHaveAttribute('aria-sort');
  });

  it('columnas align="right" llevan la clase de tabular-nums', () => {
    render(<Table columns={columns} rows={rows} />);
    expect(screen.getByRole('columnheader', { name: 'Importe' })).toHaveClass('co-table__num');
    for (const row of screen.getAllByRole('row').slice(1)) expect(within(row).getAllByRole('cell')[1]).toHaveClass('co-table__num');
    const css = parseCssFile('src/components/Table/Table.css');
    const num = css.rules.find((r) => r.selectors.includes('.co-table__num'));
    expect(num?.decls.get('font-variant-numeric')).toBe('tabular-nums');
  });

  it('modo v1 no controlado: columnas `sortable` ordenan solas', () => {
    render(<Table columns={[{ key: 'code', header: 'Expediente', sortable: true }]} rows={rows} />);
    const th = screen.getByRole('columnheader', { name: /Expediente/ });
    fireEvent.click(within(th).getByRole('button'));
    expect(th).toHaveAttribute('aria-sort', 'ascending');
  });
});

describe('Teclado', () => {
  it('Combobox controlado: no pierde lo tecleado si el padre recrea `items` a media escritura', async () => {
    const ui = (n: number) => <Combobox label="Empresa" value="a" items={[{ value: 'a', label: 'Alfa' }, { value: 'b', label: `Beta ${n}` }]} />;
    const { rerender } = render(ui(0));
    const input = screen.getByRole('combobox', { name: 'Empresa' });
    act(() => input.focus());
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    await screen.findByRole('listbox');
    fireEvent.change(input, { target: { value: 'Be' } });
    rerender(ui(1));
    expect(input).toHaveValue('Be');
    rerender(ui(2));
    expect(input).toHaveValue('Be');
  });

  it('Combobox: flechas resaltan, Intro selecciona', async () => {
    const onValueChange = vi.fn();
    render(<Combobox label="Referencia" items={['6SN1118', '6SL3120', '6SE7022']} onValueChange={onValueChange} />);
    const input = screen.getByRole('combobox', { name: 'Referencia' });
    act(() => {
      input.focus();
      fireEvent.change(input, { target: { value: '6S' } });
    });
    act(() => {
      fireEvent.keyDown(input, { key: 'ArrowDown' });
    });
    const listbox = await screen.findByRole('listbox');
    expect(within(listbox).getAllByRole('option')).toHaveLength(3);
    act(() => {
      fireEvent.keyDown(input, { key: 'ArrowDown' });
    });
    await waitFor(() => expect(input.getAttribute('aria-activedescendant')).toBeTruthy());
    act(() => {
      fireEvent.keyDown(input, { key: 'Enter' });
    });
    await waitFor(() => expect(onValueChange).toHaveBeenCalled());
    const [value] = onValueChange.mock.calls.at(-1)!;
    expect(['6SN1118', '6SL3120', '6SE7022']).toContain(value);
    expect(input).toHaveValue(value);
  });

  it('Tabs: flecha derecha activa la siguiente pestaña (activación al enfocar, como v1)', async () => {
    const onChange = vi.fn();
    render(
      <Tabs
        label="Secciones"
        onChange={onChange}
        items={[
          { value: 'a', label: 'Resumen', content: 'A' },
          { value: 'b', label: 'Diagnóstico', content: 'B' },
          { value: 'c', label: 'Auditoría', content: 'C', disabled: true },
        ]}
      />,
    );
    const tabs = screen.getAllByRole('tab');
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    act(() => {
      tabs[0]!.focus();
      fireEvent.keyDown(tabs[0]!, { key: 'ArrowRight' });
    });
    await waitFor(() => expect(screen.getByRole('tab', { name: 'Diagnóstico' })).toHaveAttribute('aria-selected', 'true'));
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Diagnóstico' }));
    expect(onChange).toHaveBeenLastCalledWith('b');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('B');
  });

  it('DropdownMenu: flechas navegan e Intro ejecuta la acción', async () => {
    const dup = vi.fn();
    const pdf = vi.fn();
    render(
      <DropdownMenu
        trigger={<button type="button">Acciones</button>}
        items={[
          { label: 'Duplicar', onSelect: dup },
          { type: 'separator' },
          { label: 'Exportar PDF', onSelect: pdf },
        ]}
      />,
    );
    const trigger = screen.getByRole('button', { name: 'Acciones' });
    act(() => {
      trigger.focus();
      fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    });
    const menu = await screen.findByRole('menu');
    const items = within(menu).getAllByRole('menuitem');
    await waitFor(() => expect(document.activeElement).toBe(items[0]));
    act(() => {
      fireEvent.keyDown(items[0]!, { key: 'ArrowDown' });
    });
    await waitFor(() => expect(document.activeElement).toBe(items[1]));
    act(() => {
      fireEvent.keyDown(items[1]!, { key: 'Enter' });
    });
    await waitFor(() => expect(pdf).toHaveBeenCalledTimes(1));
    expect(dup).not.toHaveBeenCalled();
  });
});

describe('Entrada rápida sin pérdida de caracteres (escáner QR)', () => {
  const SERIAL = 'XAN905-001234-T-J17040218-6SN1118-0DH21-0AA0';

  it('Input controlado recibe todas las pulsaciones en ráfaga', () => {
    const seen: string[] = [];
    function Scan() {
      const [v, setV] = useState('');
      return (
        <Input
          label="Nº de serie"
          mono
          value={v}
          onChange={(e) => {
            seen.push(e.target.value);
            setV(e.target.value);
          }}
        />
      );
    }
    render(<Scan />);
    const input = screen.getByRole('textbox', { name: 'Nº de serie' });
    act(() => {
      for (let i = 1; i <= SERIAL.length; i++) fireEvent.change(input, { target: { value: SERIAL.slice(0, i) } });
    });
    expect(input).toHaveValue(SERIAL);
    expect(seen).toHaveLength(SERIAL.length);
  });

  it('Combobox conserva la ráfaga completa en el campo', async () => {
    const typed: string[] = [];
    render(<Combobox label="Serie" items={['XAN905-001234']} onInputValueChange={(t) => typed.push(t)} />);
    const input = screen.getByRole('combobox', { name: 'Serie' });
    act(() => {
      input.focus();
      for (let i = 1; i <= SERIAL.length; i++) fireEvent.change(input, { target: { value: SERIAL.slice(0, i) } });
    });
    expect(input).toHaveValue(SERIAL);
    expect(typed.at(-1)).toBe(SERIAL);
    expect(typed).toHaveLength(SERIAL.length);
  });
});

describe('Botón primario deshabilitado: estilo neutro (DESIGN.md §3.4)', () => {
  it('se deshabilita de verdad y no lleva estado de carga', () => {
    render(
      <Button variant="primary" disabled icon="send">
        Enviar presupuesto
      </Button>,
    );
    const btn = screen.getByRole('button', { name: 'Enviar presupuesto' });
    expect(btn).toBeDisabled();
    expect(btn).toHaveClass('co-btn', 'co-btn--primary');
    expect(btn).not.toHaveAttribute('aria-busy');
  });

  it('la regla :disabled usa subtle / border-subtle / fg-disabled y nunca rojo', () => {
    const css = parseCssFile('src/components/Button/Button.css');
    const rule = css.rules.find((r) => r.selectors.includes('.co-btn:disabled') && r.selectors.includes('.co-btn[aria-disabled="true"]'));
    expect(rule).toBeDefined();
    expect(rule!.decls.get('background')).toBe('var(--co-bg-subtle)');
    expect(rule!.decls.get('border-color')).toBe('var(--co-border-subtle)');
    expect(rule!.decls.get('color')).toBe('var(--co-fg-disabled)');
    for (const v of rule!.decls.values()) expect(v).not.toMatch(/brand|danger|red/);
    // la regla genérica aplica a .co-btn--primary porque tiene más especificidad que las variantes
    const primary = css.rules.find((r) => r.selectors.includes('.co-btn--primary'));
    expect(primary).toBeDefined();
  });
});

describe('TopBar · tono por defecto', () => {
  it('sin `tone` es `surface` (sin forzar tema); `inverse` solo explícito', () => {
    const { container, rerender } = render(<TopBar product="Consola 360°" />);
    const bar = container.querySelector('header')!;
    expect(bar).toHaveClass('co-topbar--surface');
    expect(bar).not.toHaveAttribute('data-theme');
    rerender(<TopBar product="Consola 360°" tone="inverse" />);
    expect(container.querySelector('header')).toHaveClass('co-topbar--inverse');
    expect(container.querySelector('header')).toHaveAttribute('data-theme', 'dark');
  });
});

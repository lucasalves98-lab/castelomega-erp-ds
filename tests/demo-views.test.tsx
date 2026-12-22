import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ToastProvider, TooltipProvider } from '../src';
import { App } from '../kitchen-sink/App';
import { applyPrefs, type Prefs, type View } from '../kitchen-sink/lib/prefs';
import { caseFromCode, customerProfile, materialProfile } from '../kitchen-sink/pages/demo/directory';
import { OBJECTS } from '../kitchen-sink/pages/demo/objectsData';
import { computeEconomics } from '../kitchen-sink/pages/demo/quoteEngine';

function open(view: View) {
  const prefs: Prefs = { theme: 'light', density: 'standard', view };
  applyPrefs(prefs);
  return render(
    <TooltipProvider>
      <ToastProvider>
        <App initial={prefs} />
      </ToastProvider>
    </TooltipProvider>,
  );
}
/** jsdom mide 1024px: la ficha arranca plegada. */
const openFile = () => fireEvent.click(button('Desplegar ficha'));
const button = (name: string | RegExp) => screen.getByRole('button', { name });

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
});

describe('Consola 360°', () => {
  it('la WorkspaceBar es un <nav> con 5 expedientes, sin tablist', () => {
    open('case');
    const nav = screen.getByRole('navigation', { name: 'Registros abiertos' });
    expect(within(nav).getAllByRole('listitem')).toHaveLength(5);
    expect(within(nav).queryByRole('tablist')).toBeNull();
    expect(within(nav).getByRole('button', { name: 'RMA-2026-0166' })).toHaveAttribute('aria-current', 'page');
  });

  it('cambia y cierra expedientes; al cerrarlos todos queda una salida', () => {
    open('case');
    fireEvent.click(button('RMA-2026-0171'));
    expect(screen.getByRole('heading', { level: 1, name: 'RMA-2026-0171' })).toBeInTheDocument();
    for (const code of ['0171', '0166', '0158', '0180', '0149']) fireEvent.click(button(`Cerrar RMA-2026-${code}`));
    expect(screen.getByText('No hay expedientes abiertos')).toBeInTheDocument();
    fireEvent.click(button(/^Reabrir/));
    expect(screen.getByRole('heading', { level: 1, name: 'RMA-2026-0166' })).toBeInTheDocument();
  });

  it('el atajo [ pliega la barra lateral, salvo mientras se escribe', () => {
    open('case');
    const input = screen.getByRole('textbox', { name: 'Cantidad de Reparación de tarjeta de regulación' });
    const toggle = button(/^(Plegar|Expandir) barra lateral$/);
    const before = toggle.getAttribute('aria-expanded');
    fireEvent.keyDown(input, { key: '[' });
    expect(toggle).toHaveAttribute('aria-expanded', before);
    fireEvent.keyDown(document.body, { key: '[' });
    expect(toggle).not.toHaveAttribute('aria-expanded', before);
  });

  it('el panel derecho solo ofrece Siguiente acción y Relacionados', () => {
    open('case');
    const aside = screen.getByRole('complementary', { name: 'Siguiente acción y relacionados' });
    expect(within(aside).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Siguiente acción', 'Relacionados']);
  });

  it('el Muro solo está en su pestaña', () => {
    open('case');
    expect(screen.queryByRole('textbox', { name: 'Nueva nota interna' })).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: /^Muro/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Nueva nota interna' }), { target: { value: 'Cliente avisado' } });
    fireEvent.click(button('Publicar nota'));
    expect(screen.getByText('Cliente avisado')).toBeInTheDocument();
  });
});

describe('Barra lateral', () => {
  it('tiene exactamente la navegación acordada', () => {
    open('case');
    const nav = screen.getByRole('navigation', { name: 'Módulos' });
    const groups = [...nav.querySelectorAll('.co-demo-side__group')].map((g) => [g.querySelector('.co-eyebrow')!.textContent, ...within(g as HTMLElement).getAllByRole('button').map((b) => b.getAttribute('aria-label'))]);
    expect(groups).toEqual([
      ['Operativa', 'Torre de control', 'Objetos', 'Colas vivas', 'Consola 360°'],
      ['Taller y logística', 'Taller', 'Almacén WMS', 'Expediciones', 'Campo'],
      ['Dirección', 'Analytics', 'Ajustes'],
    ]);
    expect(within(nav).getByRole('button', { name: 'Consola 360°' })).toHaveAttribute('aria-current', 'page');
  });
});

describe('Fichas de cliente y material', () => {
  const bar = () => within(screen.getByRole('navigation', { name: 'Registros abiertos' }));

  it('cliente y referencia abren su pestaña sin cerrar el expediente, y la segunda vez la enfocan', () => {
    open('case');
    openFile();
    fireEvent.click(screen.getByRole('link', { name: 'Cliente Industrial 014' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Cliente Industrial 014' })).toBeInTheDocument();
    expect(bar().getAllByRole('listitem')).toHaveLength(6);

    fireEvent.click(button('Volver a RMA-2026-0166'));
    fireEvent.click(screen.getByRole('link', { name: '6SN1118-0DH21-0AA0' }));
    expect(screen.getByRole('heading', { level: 1, name: '6SN1118-0DH21-0AA0' })).toBeInTheDocument();
    expect(bar().getByRole('button', { name: 'REF · 6SN1118-0DH21-0AA0' })).toHaveAttribute('aria-current', 'page');

    fireEvent.click(bar().getByRole('button', { name: 'RMA-2026-0166' }));
    fireEvent.click(screen.getByRole('link', { name: 'Cliente Industrial 014' }));
    expect(bar().getAllByRole('listitem')).toHaveLength(7);
  });

  it('al cerrar una ficha se vuelve al expediente de origen', () => {
    open('case');
    openFile();
    fireEvent.click(screen.getByRole('link', { name: 'Cliente Industrial 014' }));
    fireEvent.click(button('Cerrar CLI · Cliente Industrial 014'));
    expect(screen.getByRole('heading', { level: 1, name: 'RMA-2026-0166' })).toBeInTheDocument();
  });

  it('el crédito y el histórico de la ficha cuadran con el expediente y con Objetos', () => {
    const c = customerProfile('Cliente Industrial 014');
    expect(c.credit).toEqual(caseFromCode('RMA-2026-0166').credit);
    expect(OBJECTS.find((o) => o.key === 'clientes')!.rows.find((r) => r['name'] === c.name)).toMatchObject({ code: c.code, credit: 82, status: c.status.label });
    const m = materialProfile('6SN1118-0DH21-0AA0');
    expect(m.band!.low).toBeLessThan(m.band!.high);
    expect(m.stock.every((s) => s.use === 'Solo piezas')).toBe(true); // Pricing AI: «Sin unidad propia»
  });
});

describe('Triaje de un email sin vincular', () => {
  const start = async () => {
    open('case');
    fireEvent.click(button('Email sin vincular'));
    expect(screen.getByText(/Contacto no registrado/)).toHaveTextContent('Contacto no registrado (j.garcia@cliente014.example) · Posible empresa detectada por dominio: Cliente Industrial 014');
    expect(screen.getByTestId('case-category')).toHaveTextContent('Sin categoría');
    fireEvent.click(button('Vincular / Crear contacto'));
    return within(await screen.findByRole('dialog'));
  };
  const choose = async (combo: HTMLElement, option: string) => {
    fireEvent.click(combo);
    const item = await screen.findByRole('option', { name: option });
    // Base UI solo acepta un clic que empezó sobre la propia opción.
    fireEvent.pointerDown(item, { pointerType: 'mouse' });
    fireEvent.mouseMove(item);
    fireEvent.click(item);
    await waitFor(() => expect(combo).toHaveTextContent(option));
  };

  it('vincula el contacto, actualiza la categoría y lo añade al directorio', async () => {
    const dialog = await start();
    expect(dialog.getByRole('combobox', { name: 'Empresa' })).toHaveValue('Cliente Industrial 014');
    expect(dialog.getByRole('textbox', { name: /^Email/ })).toHaveValue('j.garcia@cliente014.example');
    fireEvent.click(dialog.getByRole('button', { name: 'Vincular contacto' }));
    expect(dialog.getByText('Escribe el nombre del contacto.')).toBeInTheDocument();
    expect(dialog.getByText('Elige una categoría.')).toBeInTheDocument();

    fireEvent.change(dialog.getByRole('textbox', { name: /^Nombre/ }), { target: { value: 'Julia García' } });
    fireEvent.change(dialog.getByRole('textbox', { name: 'Cargo' }), { target: { value: 'Jefatura de turno' } });
    await choose(dialog.getByRole('combobox', { name: /Categoría del caso/ }), 'RMA');
    fireEvent.click(dialog.getByRole('button', { name: 'Vincular contacto' }));

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Vincular contacto' })).toBeNull());
    expect(screen.queryByText(/Contacto no registrado/)).toBeNull();
    expect(screen.getByTestId('case-category')).toHaveTextContent('RMA');
    expect(screen.queryByRole('button', { name: 'Email sin vincular' })).toBeNull();

    fireEvent.click(screen.getByRole('link', { name: 'Cliente Industrial 014' }));
    const contacts = screen.getByRole('table', { name: 'Contactos de la empresa' });
    expect(within(contacts).getByText('Julia García')).toBeInTheDocument();
    expect(within(contacts).getAllByRole('row')).toHaveLength(5);
  });

  // Teclear una empresa que no existe se comprueba en Chromium (scripts/audit-demos.mjs): jsdom no emite el InputEvent real.
  it('una empresa nueva pide su nombre y no admite repetir una existente', async () => {
    const dialog = await start();
    const company = dialog.getByRole('combobox', { name: 'Empresa' });
    act(() => company.focus());
    fireEvent.keyDown(company, { key: 'ArrowDown' });
    fireEvent.click(await screen.findByRole('option', { name: '+ Nueva empresa' }));
    const name = await dialog.findByRole('textbox', { name: /^Nombre de la nueva empresa/ });
    fireEvent.click(dialog.getByRole('button', { name: 'Vincular contacto' }));
    expect(dialog.getByText('Escribe el nombre de la empresa.')).toBeInTheDocument();
    fireEvent.change(name, { target: { value: 'cliente industrial 014' } });
    expect(dialog.getByText('Ya existe: elígela en la lista.')).toBeInTheDocument();
  });
});

describe('Presupuesto', () => {
  it('aplicar el precio sugerido sube el margen del 40 % y desbloquea Emitir', () => {
    open('quote');
    const issue = button('Emitir presupuesto');
    expect(issue).toBeDisabled();
    expect(screen.getByTestId('quote-margin')).toHaveTextContent('31,0 %');
    fireEvent.click(screen.getAllByRole('button', { name: 'Aplicar precio sugerido' })[0]!);
    expect(screen.getByTestId('quote-margin')).toHaveTextContent('46,1 %');
    expect(issue).toBeEnabled();
    expect(screen.getByText('Approval Gate superado.')).toBeInTheDocument();
  });

  it('edita el PVP sin perder teclas y recalcula en vivo', () => {
    open('quote');
    const price = screen.getByRole('textbox', { name: 'PVP unitario de Reparación de tarjeta de regulación' });
    act(() => price.focus());
    for (const text of ['6', '69', '690', '690,', '690,5']) {
      fireEvent.change(price, { target: { value: text } });
      expect(price).toHaveValue(text);
    }
    fireEvent.blur(price);
    expect(price).toHaveValue('690,50');
    expect(button('Emitir presupuesto')).toBeEnabled();
  });

  it('añade portes una sola vez y permite deshacer al quitar una partida', async () => {
    open('quote');
    fireEvent.click(button('Portes (56)'));
    expect(button('Portes (56)')).toBeDisabled();
    fireEvent.click(button('Quitar partida 56'));
    expect(screen.queryByText('Portes peninsulares 24 h')).toBeNull();
    fireEvent.click(await screen.findByRole('button', { name: 'Deshacer' }));
    expect(screen.getByText('Portes peninsulares 24 h')).toBeInTheDocument();
  });

  it('conserva las ediciones al ir a otra vista y volver', async () => {
    open('quote');
    fireEvent.click(screen.getAllByRole('button', { name: 'Aplicar precio sugerido' })[0]!);
    fireEvent.click(button('Objetos'));
    expect(screen.queryByTestId('quote-margin')).not.toBeVisible();
    fireEvent.click(button('Vistas del Kitchen Sink'));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Presupuesto' }));
    expect(screen.getByTestId('quote-margin')).toHaveTextContent('46,1 %');
  });
});

describe('Objetos', () => {
  it('tiene 9 objetos y cada contador es su número real de filas', () => {
    open('objects');
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual(OBJECTS.map((o) => `${o.label}${o.rows.length}`));
    expect(tabs).toHaveLength(9);
  });

  it('los códigos no se repiten dentro de un objeto', () => {
    for (const o of OBJECTS) expect(new Set(o.rows.map((r) => r.code)).size, o.label).toBe(o.rows.length);
  });

  it('la ficha que abre un expediente coincide con su fila', () => {
    for (const row of OBJECTS[0]!.rows) {
      const c = caseFromCode(row.code);
      expect([c.customer.name, c.equipment.reference, c.status.label, c.priority.label, c.owners.commercial]).toEqual([row['customer'], row['reference'], row.status, row['priority'], row['owner']]);
      expect(computeEconomics(c.lines).net).toBeCloseTo(Number(row['amount']), 2);
    }
  });

  it('ordena con aria-sort y cambia de objeto', () => {
    open('objects');
    const header = screen.getByRole('columnheader', { name: 'Importe' });
    expect(header).toHaveAttribute('aria-sort', 'none');
    fireEvent.click(within(header).getByRole('button'));
    expect(header).toHaveAttribute('aria-sort', 'ascending');
    fireEvent.click(screen.getByRole('tab', { name: /^Proveedores/ }));
    expect(screen.getByRole('columnheader', { name: 'Entregas a tiempo' })).toHaveAttribute('aria-sort', 'none');
  });

  it('busca al instante, ignora tildes y ofrece salida sin resultados', () => {
    open('objects');
    fireEvent.click(screen.getByRole('tab', { name: /^Campo/ }));
    const search = screen.getByRole('searchbox');
    fireEvent.click(button('Quitar filtro: Situación'));
    fireEvent.change(search, { target: { value: 'diagnostico' } });
    const wanted = OBJECTS.find((o) => o.key === 'campo')!.rows.filter((r) => r['service'] === 'Diagnóstico en planta').length;
    expect(screen.getAllByRole('link')).toHaveLength(wanted);
    fireEvent.change(search, { target: { value: 'zzz' } });
    fireEvent.click(button('Quitar búsqueda y filtros'));
    expect(search).toHaveValue('');
  });

  it('el menú de fila sale por Portal a <body>', async () => {
    const { container } = open('objects');
    fireEvent.click(button('Acciones de RMA-2026-0166'));
    const menu = await screen.findByRole('menu');
    expect(container.contains(menu)).toBe(false);
    expect(within(menu).getByRole('menuitem', { name: 'Abrir expediente' })).toBeInTheDocument();
  });

  it('un cliente abre su ficha en la Consola', () => {
    open('objects');
    fireEvent.click(screen.getByRole('tab', { name: /^Clientes/ }));
    fireEvent.click(screen.getAllByRole('link')[0]!);
    expect(screen.getByRole('heading', { level: 1, name: 'Cliente Final 102' })).toBeInTheDocument();
  });

  it('un código abre su expediente en la Consola', () => {
    open('objects');
    fireEvent.click(screen.getByRole('link', { name: 'RMA-2026-0158' }));
    expect(screen.getByRole('heading', { level: 1, name: 'RMA-2026-0158' })).toBeInTheDocument();
  });
});

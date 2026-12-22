import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ToastProvider, TooltipProvider } from '../src';
import { App } from '../kitchen-sink/App';
import { applyPrefs, type Prefs, type View } from '../kitchen-sink/lib/prefs';
import { OBJECTS, caseFromCode } from '../kitchen-sink/pages/demo/objectsData';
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
const button = (name: string | RegExp) => screen.getByRole('button', { name });

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
});

describe('Consola 360°', () => {
  it('la WorkspaceBar es un <nav> con 5 expedientes, sin tablist', () => {
    open('case');
    const nav = screen.getByRole('navigation', { name: 'Expedientes abiertos' });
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

  it('conserva las ediciones al ir a otra vista y volver', () => {
    open('quote');
    fireEvent.click(screen.getAllByRole('button', { name: 'Aplicar precio sugerido' })[0]!);
    fireEvent.click(button('Expedientes'));
    fireEvent.click(button('Presupuestos'));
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

  it('un código abre su expediente en la Consola', () => {
    open('objects');
    fireEvent.click(screen.getByRole('link', { name: 'RMA-2026-0158' }));
    expect(screen.getByRole('heading', { level: 1, name: 'RMA-2026-0158' })).toBeInTheDocument();
  });
});

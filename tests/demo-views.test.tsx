import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ToastProvider, TooltipProvider } from '../src';
import { App } from '../kitchen-sink/App';
import { applyPrefs, type Prefs, type View } from '../kitchen-sink/lib/prefs';
import { caseFromCode } from '../kitchen-sink/pages/demo/records';
import { OBJECTS } from '../kitchen-sink/pages/demo/objectsData';
import { COMPANIES } from '../kitchen-sink/pages/demo/accounts';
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
  it('la WorkspaceBar es un <nav> con 6 casos, sin tablist', () => {
    open('case');
    const nav = screen.getByRole('navigation', { name: 'Registros abiertos' });
    expect(within(nav).getAllByRole('listitem')).toHaveLength(6);
    expect(within(nav).queryByRole('tablist')).toBeNull();
    expect(within(nav).getByRole('button', { name: 'RMA-2026-0166' })).toHaveAttribute('aria-current', 'page');
  });

  it('cambia y cierra expedientes; al cerrarlos todos queda una salida', () => {
    open('case');
    fireEvent.click(button('RMA-2026-0171'));
    expect(screen.getByRole('heading', { level: 1, name: 'RMA-2026-0171' })).toBeInTheDocument();
    for (const code of ['RMA-2026-0171', 'RMA-2026-0166', 'RMA-2026-0158', 'RMA-2026-0180', 'RMA-2026-0149', 'SUP-2026-0042']) fireEvent.click(button(`Cerrar ${code}`));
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
    expect(bar().getAllByRole('listitem')).toHaveLength(7);

    fireEvent.click(button('Volver a RMA-2026-0166'));
    fireEvent.click(screen.getByRole('link', { name: '6SN1118-0DH21-0AA0' }));
    expect(screen.getByRole('heading', { level: 1, name: '6SN1118-0DH21-0AA0' })).toBeInTheDocument();
    expect(bar().getByRole('button', { name: 'REF · 6SN1118-0DH21-0AA0' })).toHaveAttribute('aria-current', 'page');

    fireEvent.click(bar().getByRole('button', { name: 'RMA-2026-0166' }));
    fireEvent.click(screen.getByRole('link', { name: 'Cliente Industrial 014' }));
    expect(bar().getAllByRole('listitem')).toHaveLength(8);
  });

  it('al cerrar una ficha se vuelve al expediente de origen', () => {
    open('case');
    openFile();
    fireEvent.click(screen.getByRole('link', { name: 'Cliente Industrial 014' }));
    fireEvent.click(button('Cerrar CLI · Cliente Industrial 014'));
    expect(screen.getByRole('heading', { level: 1, name: 'RMA-2026-0166' })).toBeInTheDocument();
  });
});

const menu = async (trigger: string | RegExp, item: string) => {
  fireEvent.click(button(trigger));
  fireEvent.click(await screen.findByRole('menuitem', { name: item }));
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
const type = (scope: ReturnType<typeof within>, name: string | RegExp, value: string) => fireEvent.change(scope.getByRole('textbox', { name }), { target: { value } });
const dialog = async (name: string) => within(await screen.findByRole('dialog', { name }));
const steps = () => within(screen.getByRole('list', { name: 'Ciclo del caso' })).getAllByRole('listitem').map((li) => li.getAttribute('title'));
/** Panel visible de la pestaña activa: los visitados siguen montados, ocultos. */
const panel = () => within(document.querySelector<HTMLElement>('article:not([hidden]) .co-tabs__panel:not([hidden])')!);
const heading = (name: string) => screen.getByRole('heading', { level: 1, name });
const openCustomer = () => {
  openFile();
  fireEvent.click(screen.getByRole('link', { name: 'Cliente Industrial 014' }));
};
const tab = (name: RegExp) => fireEvent.click(screen.getByRole('tab', { name }));
const viewAs = (role: string) => choose(screen.getByRole('combobox', { name: 'Ver como' }), `Ver como ${role}`);

describe('Triaje de un email sin vincular', () => {
  const start = () => {
    open('case');
    fireEvent.click(button('Email sin vincular'));
  };

  it('vincula el contacto y lo añade al directorio de la empresa', async () => {
    start();
    expect(steps()).toEqual(['Entrada', 'Triaje', 'Pendiente de tipo']);
    expect(screen.getByText(/Contacto no registrado/)).toHaveTextContent('Contacto no registrado (j.garcia@cliente014.example) · Posible empresa detectada por dominio: Cliente Industrial 014');
    fireEvent.click(button('Vincular / Crear contacto'));
    const d = await dialog('Vincular contacto');
    expect(d.getByRole('combobox', { name: 'Empresa' })).toHaveValue('Cliente Industrial 014');
    expect(d.getByRole('textbox', { name: /^Email/ })).toHaveValue('j.garcia@cliente014.example');
    fireEvent.click(d.getByRole('button', { name: 'Vincular contacto' }));
    expect(d.getByText('Escribe el nombre del contacto.')).toBeInTheDocument();
    type(d, /^Nombre/, 'Julia García');
    fireEvent.click(d.getByRole('button', { name: 'Vincular contacto' }));

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Vincular contacto' })).toBeNull());
    expect(screen.queryByText(/Contacto no registrado/)).toBeNull();
    expect(screen.getByText('Falta decidir el tipo de caso.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Email sin vincular' })).toBeNull();

    openCustomer();
    tab(/^Contactos/);
    expect(within(screen.getByRole('table', { name: 'Contactos de la empresa' })).getByText('Julia García')).toBeInTheDocument();
  });

  it('una empresa nueva pide su nombre y no admite repetir una existente', async () => {
    // Teclear una empresa que no existe se comprueba en Chromium (scripts/audit-demos.mjs): jsdom no emite el InputEvent real.
    start();
    fireEvent.click(button('Vincular / Crear contacto'));
    const d = await dialog('Vincular contacto');
    const company = d.getByRole('combobox', { name: 'Empresa' });
    act(() => company.focus());
    fireEvent.keyDown(company, { key: 'ArrowDown' });
    fireEvent.click(await screen.findByRole('option', { name: '+ Nueva empresa' }));
    const name = await d.findByRole('textbox', { name: /^Nombre de la nueva empresa/ });
    fireEvent.click(d.getByRole('button', { name: 'Vincular contacto' }));
    expect(d.getByText('Escribe el nombre de la empresa.')).toBeInTheDocument();
    fireEvent.change(name, { target: { value: COMPANIES[0]!.toUpperCase() } });
    expect(d.getByText('Ya existe: elígela en la lista.')).toBeInTheDocument();
  });

  it('categorizar cambia ciclo, código y categoría al instante', async () => {
    start();
    expect(screen.getByTestId('case-category')).toHaveTextContent('Sin categoría');
    await menu('Categorizar caso', 'Oferta');
    expect(steps()).toHaveLength(6);
    expect(heading('COM-2026-0141')).toBeInTheDocument();
    expect(screen.getByTestId('case-category')).toHaveTextContent('Oferta');
    tab(/^Actividad/);
    expect(screen.getByText('CASO-2026-0192 pasa a COM-2026-0141.')).toBeInTheDocument();
  });

  it('transferir exige motivo y queda en Actividad', async () => {
    start();
    fireEvent.click(button('Transferir'));
    const d = await dialog('Transferir a otra cola');
    fireEvent.click(d.getByRole('button', { name: 'Transferir' }));
    expect(d.getByText('Elige la cola destino.')).toBeInTheDocument();
    expect(d.getByText('Escribe el motivo del traspaso.')).toBeInTheDocument();
    await choose(d.getByRole('combobox', { name: /^Cola destino/ }), 'Comercial');
    type(d, /^Motivo/, 'Pide precio');
    fireEvent.click(d.getByRole('button', { name: 'Transferir' }));
    await waitFor(() => expect(screen.getByText('Cola Comercial')).toBeInTheDocument());
    tab(/^Actividad/);
    const trace = within(screen.getByRole('list', { name: 'Traza del caso' }));
    expect(trace.getByText('Transferido de Admin SAT a Comercial')).toBeInTheDocument();
    expect(trace.getByText('Motivo: Pide precio')).toBeInTheDocument();
  });
});

describe('Soporte Técnico', () => {
  it.each([
    ['RMA', 'RMA-2026-0187', 8, 'Convertido en RMA'],
    ['Oferta', 'COM-2026-0141', 6, 'Convertido en oferta'],
  ])('se transforma en %s sin perder emails, carpeta ni origen', async (target, code, count, result) => {
    open('case');
    fireEvent.click(button('SUP-2026-0042'));
    expect(steps()).toHaveLength(5);
    const counts = () => ['Emails', 'Carpeta', 'Muro'].map((n) => screen.getByRole('tab', { name: new RegExp(`^${n}`) }).textContent);
    const before = counts();
    await menu('Transformar caso', target);
    const d = await dialog(`Transformar en ${target}`);
    expect(d.getByRole('textbox', { name: /^Minutos invertidos/ })).toHaveValue('45');
    fireEvent.click(d.getByRole('button', { name: `Transformar en ${target}` }));

    expect(await screen.findByRole('heading', { level: 1, name: code })).toBeInTheDocument();
    expect(steps()).toHaveLength(count);
    expect(counts()).toEqual(before);
    expect(screen.getByTestId('case-origin')).toHaveTextContent('Origen: Soporte · TEC-03 · 45 min');
    const record = panel().getByTestId('support-record');
    expect(record).toHaveTextContent(result);
    expect(record).toHaveTextContent('SUP-2026-0042');
    expect(within(record).queryAllByRole('textbox')).toHaveLength(0);
    // Abrirlo por el código antiguo lleva al mismo caso.
    expect(screen.queryByRole('group', { name: 'Triaje del caso' })).toBeNull();
  });

  it('cerrar en remoto exige causa, solución y minutos', async () => {
    open('case');
    fireEvent.click(button('SUP-2026-0042'));
    fireEvent.click(button('Cerrar resuelto en remoto'));
    const d = await dialog('Cerrar resuelto en remoto');
    type(d, /^Causa/, ' ');
    type(d, /^Minutos/, 'cuarenta');
    fireEvent.click(d.getByRole('button', { name: 'Cerrar soporte' }));
    expect(d.getByText('Escribe el diagnóstico.')).toBeInTheDocument();
    expect(d.getByText('Escribe los minutos, como 45.')).toBeInTheDocument();
    type(d, /^Causa/, 'Parámetro mal cargado');
    type(d, /^Minutos/, '60');
    fireEvent.click(d.getByRole('button', { name: 'Cerrar soporte' }));
    await waitFor(() => expect(panel().getByTestId('support-record')).toHaveTextContent('60 min'));
    expect(heading('SUP-2026-0042')).toBeInTheDocument();
  });
});

describe('Ficha Cliente 360°', () => {
  it('tiene seis pestañas y las métricas de facturación solo en la última', () => {
    open('case');
    openCustomer();
    const names = within(screen.getByRole('tablist', { name: 'Secciones de Cliente Industrial 014' })).getAllByRole('tab').map((t) => t.querySelector('.co-tabs__label')!.textContent);
    expect(names).toEqual(['Resumen', 'Contactos', 'Datos de empresa', 'Casos', 'Presupuestos', 'Control y Facturación']);
    expect(screen.queryByText('Facturación 2026')).toBeNull();
    tab(/^Control/);
    expect(screen.getByText('Facturación 2026')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Tasa de conversión' })).toBeInTheDocument();
  });

  it('las notas fijadas se ven, cambian y desaparecen en el expediente al momento', () => {
    open('case');
    openFile();
    const FIRST = 'Línea 2 sin respaldo: avisar por teléfono en menos de 1 h si hay máquina parada.';
    const back = () => fireEvent.click(button('Volver a RMA-2026-0166'));
    const toCustomer = () => fireEvent.click(screen.getByRole('link', { name: 'Cliente Industrial 014' }));
    const file = () => within(screen.getByRole('complementary', { name: 'Ficha del expediente' }));
    expect(file().getByText(FIRST)).toBeInTheDocument();

    toCustomer();
    const notes = () => within(screen.getByRole('list', { name: 'Notas del cliente' })).getAllByRole('listitem');
    fireEvent.click(within(notes()[0]!).getByRole('switch', { name: 'Fijar en expedientes' }));
    fireEvent.click(within(notes()[1]!).getByRole('button', { name: 'Editar nota' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Editar nota' }), { target: { value: 'PO obligatorio en el albarán' } });
    fireEvent.click(button('Guardar nota'));
    fireEvent.change(screen.getByRole('textbox', { name: 'Nueva nota del cliente' }), { target: { value: 'Cierran en agosto' } });
    fireEvent.click(button('Añadir nota'));
    back();
    expect(file().queryByText(FIRST)).toBeNull();
    expect(file().getByText('PO obligatorio en el albarán')).toBeInTheDocument();
    expect(file().getByText('Cierran en agosto')).toBeInTheDocument();
  });

  it('un contacto abre sus casos y puede iniciar uno nuevo', async () => {
    open('case');
    openCustomer();
    tab(/^Contactos/);
    fireEvent.click(screen.getByRole('cell', { name: 'Nuria Costa' }));
    const d = await dialog('Nuria Costa');
    expect(d.getByRole('link', { name: 'SUP-2026-0042' })).toBeInTheDocument();
    fireEvent.click(d.getByRole('button', { name: 'Nuevo caso con este contacto' }));
    expect(heading('CASO-2026-0193')).toBeInTheDocument();
    expect(screen.getByText('Falta decidir el tipo de caso.')).toBeInTheDocument();
  });

  it('filtra casos por tipo y por origen Soporte', async () => {
    open('case');
    openCustomer();
    tab(/^Casos/);
    const table = () => within(screen.getByRole('table', { name: 'Casos del cliente' }));
    await choose(screen.getByRole('combobox', { name: 'Origen' }), 'Nacidos en Soporte');
    const rows = table().getAllByRole('row').slice(1);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row).toHaveTextContent('De Soporte');
    await choose(screen.getByRole('combobox', { name: 'Tipo' }), 'Reclamación / Garantía');
    expect(table().getByText('Ninguna fila coincide')).toBeInTheDocument();
  });

  it('Dirección edita con validación y el cambio llega al expediente', () => {
    open('case');
    openCustomer();
    tab(/^Datos de empresa/);
    fireEvent.click(button('Editar ficha'));
    fireEvent.change(screen.getByRole('textbox', { name: /^NIF/ }), { target: { value: 'B1' } });
    fireEvent.change(screen.getByRole('textbox', { name: /^Límite/ }), { target: { value: '40000' } });
    fireEvent.click(button('Guardar'));
    expect(screen.getByText('Escribe un NIF/CIF completo, como B-12345678.')).toBeInTheDocument();
    expect(screen.getByText('Revisa un campo antes de guardar.')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('textbox', { name: /^NIF/ }), { target: { value: 'B-12345678' } });
    fireEvent.click(button('Guardar'));
    expect(panel().getByText('B-12345678')).toBeInTheDocument();
    expect(panel().getByText('40.000 €')).toBeInTheDocument();
    fireEvent.click(button('Volver a RMA-2026-0166'));
    expect(screen.queryByText(/^Crédito al/)).toBeNull(); // 12.300 de 40.000 €: ya no avisa
  });

  it('Cancelar descarta los cambios', () => {
    open('case');
    openCustomer();
    tab(/^Datos de empresa/);
    fireEvent.click(button('Editar ficha'));
    fireEvent.change(screen.getByRole('textbox', { name: /^Razón social/ }), { target: { value: 'Otra' } });
    fireEvent.click(button('Cancelar'));
    expect(panel().getByText('Cliente Industrial 014, S. L.')).toBeInTheDocument();
  });

  it('Comercial edita lo comercial; lo fiscal y el crédito quedan bloqueados', async () => {
    open('case');
    openCustomer();
    await viewAs('Comercial');
    tab(/^Datos de empresa/);
    fireEvent.click(button('Editar ficha'));
    expect(screen.getByRole('combobox', { name: 'Sector' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /^NIF/ })).toBeNull();
    expect(screen.getAllByText('Dirección o Admin SAT')).toHaveLength(2);
  });

  it('Técnico Taller: sin pestaña económica, sin importes y sin edición', async () => {
    const { container } = open('case');
    openCustomer();
    tab(/^Control/);
    await viewAs('Técnico Taller');
    expect(screen.queryByRole('tab', { name: /^Control/ })).toBeNull();
    expect(screen.getByRole('tab', { name: /^Resumen/ })).toHaveAttribute('aria-selected', 'true');
    for (const name of [/^Resumen/, /^Contactos/, /^Datos de empresa/, /^Casos/, /^Presupuestos/]) {
      tab(name);
      const panel = container.querySelector('.co-demo-file .co-tabs__panel:not([hidden])')!;
      expect(panel.textContent, String(name)).not.toMatch(/€|Margen|Pago|Comentario|facturas vencidas/);
    }
    for (const name of ['Editar ficha', 'Añadir contacto', 'Añadir nota', 'Editar nota']) expect(screen.queryByRole('button', { name })).toBeNull();
    // El rol también recorta el expediente.
    fireEvent.click(button('Volver a RMA-2026-0166'));
    expect(screen.queryByRole('tab', { name: 'Presupuesto' })).toBeNull();
    expect(screen.queryByText(/^Crédito al/)).toBeNull();
    expect(button('Técnico Taller')).toBeInTheDocument();
  });
});

describe('Ficha Material 360°', () => {
  const openMaterial = () => {
    open('case');
    openFile();
    fireEvent.click(screen.getByRole('link', { name: '6SN1118-0DH21-0AA0' }));
  };

  it('tiene cinco pestañas con su contenido', () => {
    openMaterial();
    const list = within(screen.getByRole('tablist', { name: 'Secciones de 6SN1118-0DH21-0AA0' }));
    expect(list.getAllByRole('tab')).toHaveLength(5);
    expect(screen.getByRole('link', { name: '6SL3120-1TE21-0AA3' })).toBeInTheDocument();
    tab(/^Diagnóstico/);
    expect(screen.getAllByRole('progressbar')).toHaveLength(4);
    expect(screen.getByRole('columnheader', { name: 'Coste u.' })).toBeInTheDocument();
    tab(/^Pricing/);
    expect(within(screen.getByRole('table', { name: /^Banda de precios/ })).getAllByRole('row')).toHaveLength(3);
    expect(within(screen.getByRole('list', { name: 'Últimos precios vistos' })).getByText('eBay')).toBeInTheDocument();
  });

  it('busca por nº de serie y señala la reincidencia', () => {
    openMaterial();
    tab(/^Casos/);
    fireEvent.change(screen.getByRole('searchbox', { name: 'Nº de serie o código' }), { target: { value: 'T-J17040218' } });
    const rows = within(screen.getByRole('table', { name: 'Casos con esta referencia' })).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('Reincidente');
    expect(rows[1]).toHaveTextContent('RMA-2025-0731');
  });

  it('filtra los movimientos por tipo', async () => {
    openMaterial();
    tab(/^Stock/);
    expect(panel().getByText('Sin unidades para intercambio inmediato.')).toBeInTheDocument();
    await choose(screen.getByRole('combobox', { name: 'Tipo de movimiento' }), 'Expedición');
    const rows = within(screen.getByRole('table', { name: 'Movimientos de almacén' })).getAllByRole('row').slice(1);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row).toHaveTextContent('Expedición');
  });

  it('Técnico Taller no ve Pricing ni costes de componentes', async () => {
    const { container } = open('case');
    openFile();
    fireEvent.click(screen.getByRole('link', { name: '6SN1118-0DH21-0AA0' }));
    await viewAs('Técnico Taller');
    expect(screen.queryByRole('tab', { name: /^Pricing/ })).toBeNull();
    for (const name of [/^Resumen/, /^Diagnóstico/, /^Casos/, /^Stock/]) {
      tab(name);
      expect(container.querySelector('.co-demo-file .co-tabs__panel:not([hidden])')!.textContent, String(name)).not.toMatch(/€|Coste/);
    }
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

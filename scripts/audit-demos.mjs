/**
 * Comprobaciones de las 3 vistas críticas (DESIGN.md §13) para
 * scripts/audit-visual.mjs: medidas, scrolls internos, proporción de rojo en
 * píxeles, activos locales e interacciones reales con ratón y teclado.
 */

/** Rojo de marca o de error (matiz 340–15°, saturado) sobre el total de píxeles de la captura. */
async function redShare(page, png) {
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let red = 0;
    for (let i = 0; i < d.length; i += 4) {
      const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      if (max !== r || max - min < 70) continue;
      const hue = (60 * (g - b)) / (max - min);
      if (hue <= 15 && hue >= -20) red++;
    }
    return red / (d.length / 4);
  }, png.toString('base64'));
}

/** Todo lo medible sin tocar nada. */
function measure() {
  const visible = (s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length > 0);
  const size = (s) => {
    const r = visible(s)[0]?.getBoundingClientRect();
    return r ? { w: Math.round(r.width), h: Math.round(r.height) } : null;
  };
  const scroll = (s) => visible(s).reduce((m, e) => Math.max(m, e.scrollWidth - e.clientWidth), 0);
  return {
    size: Object.fromEntries(
      Object.entries({
        topbar: '.co-topbar', sidebar: '.co-demo-side', workspace: '.co-demo-workspace', head: '.co-demo-case__head', stepper: '.co-stepper--horizontal',
        summary: '.co-stepper__summary', inspector: '.co-demo-inspector', aside: '.co-demo-aside', partidas: '.co-demo-partidas > .co-card__head', econ: '.co-demo-econ__bar',
        pricing: '.co-demo-quote__aside', pricingBar: '.co-demo-quote__bar', switcher: '.co-demo-objects > .co-tabs > .co-tabs__scroller', row: '.co-table tbody tr',
      }).map(([k, s]) => [k, size(s)]),
    ),
    tableScroll: scroll('.co-table-wrap'),
    switcherScroll: scroll('.co-demo-objects > .co-tabs > .co-tabs__scroller'),
    /** Celdas recortadas con puntos suspensivos. */
    cut: visible('.co-demo-objects td, .co-demo-partidas td, .co-demo-desc__text')
      .filter((e) => e.scrollWidth > e.clientWidth + 1 && e.querySelector('input') === null)
      .map((e) => e.textContent),
    badges: visible('.co-badge').filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent),
    rowsInView: visible('.co-table tbody tr').filter((e) => e.getBoundingClientRect().bottom <= innerHeight).length,
    images: visible('img').map((i) => ({ src: new URL(i.currentSrc || i.src).pathname, ok: i.complete && i.naturalWidth > 0 })),
    remote: performance.getEntriesByType('resource').map((r) => r.name).filter((u) => new URL(u, location.href).origin !== location.origin && !u.startsWith('data:')),
    chakra: [...document.fonts].filter((f) => f.family.includes('Chakra Petch') && f.status === 'loaded').length,
  };
}

/**
 * Deja la vista como estaba al cargar para capturarla y después interactúa.
 * Devuelve la lista de problemas y las cifras para el informe.
 */
export async function auditDemo(page, { view, vp, capture, deliver }) {
  const problems = [];
  const check = (ok, text) => ok || problems.push(text);
  const mobile = vp.width <= 900;
  /** Pausa mínima y, después, a que terminen las animaciones finitas: los tiempos fijos fallan con la máquina cargada. */
  const settle = async (ms = 250) => {
    await page.waitForTimeout(ms);
    await page
      .waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity), undefined, { timeout: 4000 })
      .catch(() => undefined);
  };
  const button = (name) => page.getByRole('button', { name }).filter({ visible: true }).first();

  // El logo es `lazy`: con varias páginas a la vez puede llegar después de `networkidle`.
  await page.waitForFunction(() => [...document.querySelectorAll('img')].filter((i) => i.getClientRects().length > 0).every((i) => i.complete && i.naturalWidth > 0));
  const png = await capture();
  const red = await redShare(page, png);
  const m = await page.evaluate(measure);
  const expectSize = (key, axis, px) => check(m.size[key]?.[axis] === px, `${key}: ${m.size[key]?.[axis] ?? 'ausente'}px (esperado ${px})`);

  check(red < 0.03, `rojo ${(red * 100).toFixed(2)} % (máx. 3 %)`);
  check(m.images.length > 0 && m.images.every((i) => i.ok && i.src.endsWith('.png')), `logos: ${JSON.stringify(m.images)}`);
  check(m.chakra > 0, 'Chakra Petch local sin cargar');
  check(m.remote.length === 0, `peticiones externas: ${m.remote.join(', ')}`);
  check(m.tableScroll === 0, `scroll interno de tabla ${m.tableScroll}px`);
  check(m.badges.length === 0, `badges recortados: ${m.badges.join(', ')}`);
  expectSize('topbar', 'h', 48);
  if (!mobile) {
    const modules = await page.locator('.co-demo-side__nav .co-demo-side__item').evaluateAll((all) => all.map((e) => e.getAttribute('aria-label')));
    check(modules.join('|') === 'Torre de control|Objetos|Colas vivas|Consola 360°|Taller|Almacén WMS|Expediciones|Campo|Analytics|Ajustes', `barra lateral: ${modules.join('|')}`);
  }
  if (!mobile) {
    check(m.cut.length === 0, `celdas recortadas: ${m.cut.slice(0, 4).join(' | ')}`);
    expectSize('sidebar', 'w', 208);
    await page.keyboard.press('[');
    await settle(100);
    check((await page.locator('.co-demo-side').boundingBox())?.width === 52, 'el atajo [ no pliega la barra lateral a 52px');
    await page.keyboard.press('[');
    await settle(100);
  }

  const floating = async (selector, name) => {
    const r = await page.evaluate((s) => {
      const e = [...document.querySelectorAll(s)].filter((x) => x.getClientRects().length > 0).at(-1);
      if (!e) return null;
      const b = e.getBoundingClientRect();
      const hit = document.elementFromPoint(b.left + b.width / 2, b.top + Math.min(b.height / 2, 40));
      return { portal: !document.getElementById('root').contains(e), inside: b.left >= 0 && b.top >= 0 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1, onTop: hit !== null && e.contains(hit) };
    }, selector);
    check(r !== null, `${name}: no se abrió`);
    if (r) check(r.portal && r.inside && r.onTop, `${name}: ${JSON.stringify(r)}`);
  };

  const auditQuote = async () => {
    expectSize('partidas', 'h', mobile ? m.size.partidas?.h : 36);
    if (!mobile) expectSize('econ', 'h', 52);
    const container = await page.locator('.co-demo-quote').filter({ visible: true }).evaluate((e) => e.clientWidth);
    const wide = container >= 1040;
    check(Boolean(m.size.pricing) === wide && Boolean(m.size.pricingBar) === !wide, `@container ${container}px: panel=${Boolean(m.size.pricing)} barra=${Boolean(m.size.pricingBar)}`);
    if (wide) expectSize('pricing', 'w', 316);
    const columns = await page.locator('.co-demo-partidas thead th').filter({ visible: true }).allTextContents();
    check(columns.join('|') === 'Cód.|Descripción|Cant.|Coste u.|Margen %|PVP u.|Subtotal', `columnas: ${columns.join('|')}`);

    if (!wide) {
      await button('Ver análisis').click();
      await settle();
      await floating('[role="dialog"]', 'Drawer de Pricing AI');
      await page.keyboard.press('Escape');
      await settle();
    }
    const margin = async () => Number((await page.getByTestId('quote-margin').filter({ visible: true }).textContent()).replace(/[^\d,]/g, '').replace(',', '.'));
    const issue = button(/^Emitir presupuesto$/);
    const before = await margin();
    check(before < 40 && (await issue.isDisabled()), `estado inicial: margen ${before} %, Emitir ${(await issue.isDisabled()) ? 'bloqueado' : 'activo'}`);

    // Edición en la propia celda: el subtotal responde a cada tecla.
    const qty = page.getByRole('textbox', { name: 'Cantidad de Reparación de tarjeta de regulación' }).filter({ visible: true });
    await qty.click();
    await page.keyboard.type('2');
    check((await page.locator('.co-demo-partidas tbody tr').filter({ visible: true }).first().textContent()).includes('840,00'), 'editar la cantidad no recalcula el subtotal');
    await qty.fill('1');
    await qty.press('Enter');

    await button(/^Aplicar precio sugerido$/).click();
    await settle();
    const after = await margin();
    check(after > 40, `tras aplicar el precio, el margen es ${after} %`);
    check(await issue.isEnabled(), 'tras aplicar el precio, Emitir sigue bloqueado');
    check((await page.evaluate(measure)).tableScroll === 0, 'scroll interno en Partidas tras aplicar el precio');
    const redAfter = await redShare(page, await page.screenshot());
    check(redAfter < 0.03, `rojo con el primario activo ${(redAfter * 100).toFixed(2)} %`);
    return `margen ${before} → ${after} % · Emitir activo`;
  };

  /* ── Triaje, transferencia, transformación y fichas 360° ─────────── */
  const visible = (locator) => locator.filter({ visible: true });
  const nav = page.getByRole('navigation', { name: 'Registros abiertos' });
  const openTab = (name) => nav.getByRole('button', { name, exact: true });
  const link = (name) => visible(page.getByRole('link', { name, exact: true })).first();
  const heading = (name) => visible(page.getByRole('heading', { level: 1, name, exact: true }));
  const section = (name) => visible(page.getByRole('tab', { name: new RegExp(`^${name}`) }));
  const panel = () => page.locator('article:not([hidden]) .co-tabs__panel:not([hidden])').first();
  const dismiss = async () => {
    // Base UI deja el botón fuera del árbol accesible. El clic va directo al nodo: el aviso puede caducar mientras tanto.
    await page.evaluate(() => document.querySelectorAll('[aria-label="Cerrar aviso"]').forEach((b) => b.click()));
    await page.waitForFunction(() => document.querySelector('[aria-label="Cerrar aviso"]') === null, undefined, { timeout: 8000 });
  };
  const pick = async (trigger, item) => {
    await button(trigger).click();
    await page.getByRole('menuitem', { name: item, exact: true }).click();
    await settle(120);
  };
  const choose = async (combo, option) => {
    await combo.click();
    await page.getByRole('option', { name: option, exact: true }).click();
    await settle(120);
  };
  /** Sin desbordes, badges recortados, exceso de rojo ni negro puro. */
  const clean = async (name) => {
    await settle(80);
    const s = await page.evaluate(measure);
    const x = await page.evaluate(() => {
      const BLACK = /^(rgb\(0, 0, 0\)|oklch\(0 0 0\))$/;
      const root = document.documentElement;
      const all = [...document.querySelectorAll('body *')].filter((e) => e.getClientRects().length > 0);
      return {
        page: root.scrollWidth - root.clientWidth,
        panel: Math.max(0, ...all.filter((e) => e.matches('.co-tabs__panel')).map((e) => e.scrollWidth - e.clientWidth)),
        black: all.filter((e) => ['color', 'backgroundColor', 'borderTopColor'].some((p) => BLACK.test(getComputedStyle(e)[p]))).length,
      };
    });
    check(x.page === 0 && x.panel === 0 && s.tableScroll === 0 && s.badges.length === 0, `${name}: página ${x.page}px, panel ${x.panel}px, tabla ${s.tableScroll}px, badges ${s.badges.join()}`);
    check(x.black === 0, `${name}: ${x.black} elementos en negro puro`);
    const share = await redShare(page, await page.screenshot());
    check(share < 0.03, `${name}: rojo ${(share * 100).toFixed(2)} %`);
  };
  const openFrom = async (name) => {
    await openTab('RMA-2026-0166').click();
    if (mobile) {
      await button('Ficha').click();
      await settle();
    }
    await link(name).click();
    await settle();
  };
  const viewAs = (role) => choose(visible(page.getByRole('combobox', { name: 'Ver como' })), `Ver como ${role}`);

  const auditTriage = async () => {
    // Email de un contacto sin registrar.
    await button('Email sin vincular').click();
    const alert = visible(page.getByText(/Contacto no registrado/));
    check((await alert.textContent()).replace(/\s+/g, ' ').includes('Contacto no registrado (j.garcia@cliente014.example) · Posible empresa detectada por dominio: Cliente Industrial 014'), 'texto del aviso de triaje');
    await clean('caso sin vincular');
    await button('Vincular / Crear contacto').click();
    await settle();
    await floating('[role="dialog"]', 'Dialog de vincular contacto');
    const link014 = page.getByRole('dialog', { name: 'Vincular contacto' });
    const company = link014.getByRole('combobox', { name: 'Empresa' });
    check((await company.inputValue()) === 'Cliente Industrial 014', 'la empresa no viene preseleccionada');
    await company.press('Control+a');
    await company.pressSequentially('Talleres Nuevos');
    check((await company.inputValue()) === 'Talleres Nuevos' && (await page.getByRole('option', { name: '+ Nueva empresa: Talleres Nuevos' }).isVisible()), `alta de empresa: el campo tiene «${await company.inputValue()}»`);
    await company.press('Control+a');
    await company.pressSequentially('industrial 014');
    await page.getByRole('option', { name: 'Cliente Industrial 014' }).click();
    await link014.getByRole('textbox', { name: /^Nombre/ }).fill('Julia García');
    await link014.getByRole('textbox', { name: 'Cargo' }).fill('Jefatura de turno');
    await choose(link014.getByRole('combobox', { name: /^Planta/ }), 'Planta Norte');
    await link014.getByRole('button', { name: 'Vincular contacto' }).click();
    await settle(400);
    check((await link014.count()) === 0 && (await alert.count()) === 0, 'tras vincular, el diálogo o el aviso siguen ahí');

    // Transferencia con motivo obligatorio.
    await button('Transferir').click();
    await settle();
    const transfer = page.getByRole('dialog', { name: 'Transferir a otra cola' });
    await transfer.getByRole('button', { name: 'Transferir' }).click();
    check(await transfer.getByText('Escribe el motivo del traspaso.').isVisible(), 'la transferencia no exige motivo');
    await choose(transfer.getByRole('combobox', { name: /^Cola destino/ }), 'Taller Electrónica');
    await transfer.getByRole('textbox', { name: /^Motivo/ }).fill('El fallo F29 lo valora un técnico');
    await transfer.getByRole('button', { name: 'Transferir' }).click();
    await settle();
    await section('Actividad').click();
    check((await panel().textContent()).includes('Transferido de Admin SAT a Taller Electrónica'), 'el traspaso no queda en Actividad');

    // Categorizar como Soporte y avanzar hasta la derivación.
    const cycle = () => visible(page.locator('.co-stepper__summary')).count().then(async (n) => (n ? (await visible(page.locator('.co-stepper__count')).textContent()).split('/')[1] : String(await visible(page.locator('.co-stepper--horizontal > li')).count())));
    check((await cycle()) === '3', `ciclo sin categorizar: ${await cycle()} fases`);
    await pick('Categorizar caso', 'Soporte técnico');
    check((await cycle()) === '5' && (await heading('SUP-2026-0043').isVisible()), `ciclo de Soporte: ${await cycle()} fases`);
    for (const next of ['Análisis técnico', 'Esperando cliente', 'Resolución / Derivación']) await button(`Pasar a ${next}`).click();
    await dismiss();
    await clean('soporte en derivación');

    // El soporte de ejemplo se transforma en RMA; el recién creado, en Oferta.
    await openTab('SUP-2026-0042').click();
    await settle();
    await deliver('triage-soporte');
    const thread = async () => (await Promise.all(['Emails', 'Carpeta', 'Muro'].map((t) => section(t).textContent()))).join();
    const before = await thread();
    await pick('Transformar caso', 'RMA');
    await settle();
    await floating('[role="dialog"]', 'Dialog de transformar');
    await page.getByRole('dialog').getByRole('button', { name: 'Transformar en RMA' }).click();
    await settle(400);
    check((await cycle()) === '8' && (await heading('RMA-2026-0187').isVisible()), `tras transformar en RMA: ${await cycle()} fases`);
    check((await thread()) === before, 'la transformación pierde emails, carpeta o muro');
    if (!mobile) check((await visible(page.getByTestId('case-origin')).textContent()) === 'Origen: Soporte · TEC-03 · 45 min', 'chip de origen');
    const frozen = await panel().textContent();
    check(frozen.includes('Convertido en RMA') && frozen.includes('SUP-2026-0042'), 'registro de soporte ausente en Actividad');
    await dismiss();
    await clean('RMA nacido en Soporte');
    await openTab('SUP-2026-0043').click();
    await pick('Transformar caso', 'Oferta');
    const offer = page.getByRole('dialog', { name: 'Transformar en Oferta' });
    await offer.getByRole('textbox', { name: /^Diagnóstico/ }).fill('Etapa de potencia dañada');
    await offer.getByRole('textbox', { name: /^Gestión/ }).fill('El cliente prefiere un equipo nuevo');
    await offer.getByRole('textbox', { name: /^Minutos/ }).fill('20');
    await offer.getByRole('button', { name: 'Transformar en Oferta' }).click();
    await settle(400);
    check((await cycle()) === '6' && (await heading('COM-2026-0141').isVisible()), `tras transformar en Oferta: ${await cycle()} fases`);
    await dismiss();
  };

  const auditCustomer = async () => {
    const CLIENT = 'Cliente Industrial 014';
    await openFrom(CLIENT);
    check(await heading(CLIENT).isVisible(), 'el cliente no abre su ficha');
    await clean('cliente · Resumen');
    await deliver('customer-overview');

    // Nota nueva fijada: aparece en el expediente.
    await page.getByRole('textbox', { name: 'Nueva nota del cliente' }).fill('Cierran del 24 al 27/12');
    await button('Añadir nota').click();
    await openTab('RMA-2026-0166').click();
    if (mobile) await button('Ficha').click();
    await settle();
    check(await visible(page.getByText('Cierran del 24 al 27/12')).first().isVisible(), 'la nota fijada no llega al expediente');
    if (mobile) await page.keyboard.press('Escape');
    await settle();
    await openTab(`CLI · ${CLIENT}`).click();
    const seen = await openTab(`CLI · ${CLIENT}`).evaluate((e) => {
      const [t, n] = [e.getBoundingClientRect(), e.closest('nav').getBoundingClientRect()];
      return t.left >= n.left - 1 && t.right <= n.right + 1;
    });
    check(seen, 'la pestaña activa queda fuera de la vista');

    await section('Contactos').click();
    await settle(120);
    check((await panel().textContent()).includes('Julia García'), 'el contacto vinculado no está en el directorio');
    await clean('cliente · Contactos');
    await visible(page.getByRole('cell', { name: /^Nuria Costa/ })).click();
    await settle();
    await floating('[role="dialog"]', 'Drawer de contacto');
    check((await page.getByRole('dialog', { name: 'Nuria Costa' }).getByRole('link', { name: 'RMA-2026-0187' }).count()) === 1, 'el caso transformado no aparece en su contacto');
    await deliver('customer-contacts-drawer');
    await page.keyboard.press('Escape');
    await settle();
    for (const name of ['Datos de empresa', 'Casos', 'Presupuestos', 'Control']) {
      await section(name).click();
      await clean(`cliente · ${name}`);
      if (name === 'Control') await deliver('customer-finance');
    }
    await section('Datos de empresa').click();
    await button('Editar ficha').click();
    await page.getByRole('textbox', { name: /^NIF/ }).fill('B1');
    await button('Guardar').click();
    check(await visible(page.getByText(/NIF\/CIF completo/)).isVisible(), 'el NIF no se valida');
    await clean('cliente · edición');
    await page.getByRole('textbox', { name: /^NIF/ }).fill('B-12345678');
    await button('Guardar').click();
    await settle();
    check((await panel().textContent()).includes('B-12345678'), 'la edición no se guarda');
    await dismiss();

    await section('Control').click();
    await viewAs('Técnico Taller');
    check((await section('Control').count()) === 0, 'Técnico Taller ve Control y Facturación');
    for (const name of ['Resumen', 'Datos de empresa', 'Casos', 'Presupuestos']) {
      await section(name).click();
      await settle(80);
      check(!(await panel().textContent()).includes('€'), `Técnico Taller ve importes en ${name}`);
    }
    check((await visible(page.getByRole('button', { name: /^(Editar ficha|Añadir contacto|Añadir nota)$/ })).count()) === 0, 'Técnico Taller puede editar');
    await clean('cliente · Técnico Taller');
    await viewAs('Dirección');
  };

  const auditMaterial = async () => {
    const REF = '6SN1118-0DH21-0AA0';
    await openFrom(REF);
    check(await heading(REF).isVisible(), 'la referencia no abre su ficha');
    for (const name of ['Resumen técnico', 'Diagnóstico', 'Casos y RMAs', 'Stock', 'Pricing']) {
      await section(name).click();
      await clean(`material · ${name}`);
      if (name === 'Diagnóstico') await deliver('material-diagnosis');
      if (name === 'Pricing') await deliver('material-pricing-stock');
    }
    await section('Casos y RMAs').click();
    await visible(page.getByRole('searchbox', { name: 'Nº de serie o código' })).fill('T-J17040218');
    check((await panel().locator('tbody tr').count()) === 2, 'la búsqueda por nº de serie no encuentra los dos casos del equipo');
    await viewAs('Técnico Taller');
    check((await section('Pricing').count()) === 0, 'Técnico Taller ve Pricing');
    for (const name of ['Diagnóstico', 'Stock']) {
      await section(name).click();
      await settle(80);
      check(!(await panel().textContent()).includes('€'), `Técnico Taller ve importes en ${name} de material`);
    }
    await viewAs('Dirección');
  };

  if (view === 'quote') return { problems, info: `rojo ${(red * 100).toFixed(2)} % · ${await auditQuote()}` };

  if (view === 'case') {
    expectSize('workspace', 'h', 34);
    expectSize('head', 'h', 42);
    expectSize(mobile ? 'summary' : 'stepper', 'h', 32);
    const nav = page.getByRole('navigation', { name: 'Registros abiertos' });
    check((await nav.locator('li').count()) === 6 && (await nav.locator('[role="tablist"], [role="tab"]').count()) === 0, 'WorkspaceBar: se esperan 6 pestañas en <nav>, sin tablist');
    const h1 = await page.getByRole('heading', { level: 1, name: 'RMA-2026-0166' }).evaluate((e) => {
      const s = getComputedStyle(e);
      return `${s.fontFamily.split(',')[0]} ${s.fontSize}`;
    });
    check(/Chakra Petch/.test(h1) && h1.endsWith(' 20px'), `código del expediente en ${h1}`);

    if (!mobile) {
      const path = await page.locator('.co-stepper--horizontal').filter({ visible: true }).evaluate((ol) => {
        const steps = [...ol.children];
        const w = steps.map((li) => li.getBoundingClientRect().width);
        return {
          spread: Math.max(...w) - Math.min(...w),
          cut: steps.map((li) => li.querySelector('.co-stepper__label')).filter((l) => l.scrollWidth > l.clientWidth + 1).map((l) => l.textContent),
          // Centro del icono frente al centro del segmento, sin contar el borde inferior.
          off: Math.max(...steps.map((li) => { const s = li.getBoundingClientRect(); const i = li.querySelector('.co-stepper__icon').getBoundingClientRect(); return Math.abs(s.top + s.height / 2 - (i.top + i.height / 2)); })),
          icons: steps.map((li) => li.querySelector('.co-stepper__icon').getAttribute('data-icon')).join(),
          digits: /\d/.test(ol.textContent),
        };
      });
      check(path.spread <= 1.5 && path.off <= 0.5 && path.cut.length === 0 && !path.digits, `stepper: ${JSON.stringify(path)}`);
      check(path.icons === 'circle-check,circle-check,calculator,message-square,clipboard-check,wrench,truck,badge-check', `iconos del stepper: ${path.icons}`);
    }

    if (mobile) {
      const text = (await page.locator('.co-stepper__summary').filter({ visible: true }).textContent()).replace(/\s+/g, ' ');
      check(/Paso 3\/8.*Presupuesto/.test(text), `resumen del stepper: ${text}`);
      await button('Relacionados').click();
    } else {
      expectSize('inspector', 'w', 256);
      expectSize('aside', 'w', vp.width >= 1680 ? 272 : 40);
      if (vp.width < 1680) await button('Relacionados').click();
    }
    await settle();
    if (vp.width < 1680) await floating('[role="dialog"]', 'Drawer Relacionados');
    const codes = await page.locator('.co-demo-related .co-demo-code').filter({ visible: true }).evaluateAll((all) => all.map((e) => ({ t: e.textContent, lines: e.getClientRects().length, ws: getComputedStyle(e).whiteSpace })));
    check(codes.length >= 4 && codes.every((c) => c.lines === 1 && c.ws === 'nowrap'), `Relacionados: ${JSON.stringify(codes)}`);
    if (vp.width < 1680) {
      await page.keyboard.press('Escape');
      await settle();
    }

    const info = await auditQuote();
    for (const tab of ['Resumen', 'Proveedores', 'Emails', 'Muro', 'Carpeta', 'Actividad']) {
      await page.getByRole('tab', { name: new RegExp(`^${tab}`) }).filter({ visible: true }).click();
      await settle(80);
      const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      check(o === 0, `pestaña ${tab}: desbordamiento ${o}px`);
      const wall = await page.getByRole('textbox', { name: 'Nueva nota interna' }).filter({ visible: true }).count();
      check(wall === (tab === 'Muro' ? 1 : 0), `pestaña ${tab}: ${wall} muro(s) visibles`);
    }
    await dismiss();
    await auditTriage();
    await auditCustomer();
    await auditMaterial();
    return { problems, info: `rojo ${(red * 100).toFixed(2)} % · ${info} · triaje, cliente, material y roles OK` };
  }

  // Objetos
  expectSize('switcher', 'h', 38);
  if (!mobile) {
    expectSize('row', 'h', 34);
    check(m.switcherScroll === 0, `Object Switcher con scroll interno de ${m.switcherScroll}px`);
  }
  check(m.rowsInView >= (mobile ? 8 : 14), `solo ${m.rowsInView} filas en el primer pantallazo`);

  const header = page.getByRole('columnheader', { name: /^Expediente/ });
  const first = () => page.locator('.co-demo-objects tbody tr').filter({ visible: true }).first().locator('.co-demo-code').first().textContent();
  const seen = [await header.getAttribute('aria-sort')];
  const firsts = [];
  for (let i = 0; i < 2; i++) {
    await header.getByRole('button').click();
    seen.push(await header.getAttribute('aria-sort'));
    firsts.push(await first());
  }
  check(seen.join() === 'none,ascending,descending' && firsts[0] !== firsts[1], `aria-sort ${seen.join(' → ')} · primera fila ${firsts.join(' → ')}`);

  await page.getByRole('button', { name: /^Acciones de/ }).last().scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: /^Acciones de/ }).last().click();
  await settle();
  await floating('[role="menu"]', 'menú de la última fila');
  await page.keyboard.press('Escape');
  await settle();

  if (!mobile) {
    // Peor caso de ancho: todas las columnas a la vez.
    await button('Columnas').click();
    await settle();
    await floating('[role="dialog"]', 'Popover de columnas');
    await page.getByRole('checkbox', { name: 'Departamento' }).click();
    await page.keyboard.press('Escape');
    await settle();
    check((await page.evaluate(measure)).tableScroll === 0, 'scroll interno con todas las columnas visibles');
    await button('Columnas').click();
    await settle();
    await page.getByRole('checkbox', { name: 'Departamento' }).click();
    await page.keyboard.press('Escape');
    await settle();
  }

  let objects = 0;
  for (const tab of await page.getByRole('tab').all()) {
    await tab.click();
    await settle(80);
    const count = Number(await tab.locator('.co-tabs__count').textContent());
    const summary = await page.locator('.co-data-toolbar__summary').filter({ visible: true }).textContent();
    const label = await tab.locator('.co-tabs__label').textContent();
    const s = await page.evaluate(measure);
    check(summary.includes(`de ${count}`), `${label}: contador ${count} ≠ ${summary}`);
    check(s.tableScroll === 0, `${label}: scroll interno ${s.tableScroll}px`);
    if (!mobile) check(s.cut.length === 0, `${label}: celdas recortadas ${s.cut.slice(0, 3).join(' | ')}`);
    objects++;
  }
  check(objects === 9, `${objects} objetos`);

  // Búsqueda instantánea + apertura de un expediente en la Consola.
  await page.getByRole('tab', { name: /^Expedientes/ }).click();
  await page.getByRole('searchbox').pressSequentially('RMA-2026-0171');
  check((await page.locator('.co-demo-objects tbody tr').count()) === 1, 'la búsqueda no deja una sola fila');
  await page.getByRole('link', { name: 'RMA-2026-0171' }).click();
  await settle();
  check(await page.getByRole('heading', { level: 1, name: 'RMA-2026-0171' }).isVisible(), 'el código no abre la Consola 360°');
  return { problems, info: `rojo ${(red * 100).toFixed(2)} % · ${m.rowsInView} filas a la vista · 9 objetos` };
}

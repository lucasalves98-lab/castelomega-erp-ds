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
export async function auditDemo(page, { view, vp, capture }) {
  const problems = [];
  const check = (ok, text) => ok || problems.push(text);
  const mobile = vp.width <= 900;
  const settle = (ms = 250) => page.waitForTimeout(ms);
  const button = (name) => page.getByRole('button', { name }).filter({ visible: true }).first();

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

  if (view === 'quote') return { problems, info: `rojo ${(red * 100).toFixed(2)} % · ${await auditQuote()}` };

  if (view === 'case') {
    expectSize('workspace', 'h', 34);
    expectSize('head', 'h', 42);
    expectSize(mobile ? 'summary' : 'stepper', 'h', 26);
    const nav = page.getByRole('navigation', { name: 'Expedientes abiertos' });
    check((await nav.locator('li').count()) === 5 && (await nav.locator('[role="tablist"], [role="tab"]').count()) === 0, 'WorkspaceBar: se esperan 5 pestañas en <nav>, sin tablist');
    const h1 = await page.getByRole('heading', { level: 1, name: 'RMA-2026-0166' }).evaluate((e) => {
      const s = getComputedStyle(e);
      return `${s.fontFamily.split(',')[0]} ${s.fontSize}`;
    });
    check(/Chakra Petch/.test(h1) && h1.endsWith(' 20px'), `código del expediente en ${h1}`);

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
    return { problems, info: `rojo ${(red * 100).toFixed(2)} % · ${info}` };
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

#!/usr/bin/env node
/**
 * Auditoría visual de cierre de fase (CLAUDE.md §6.4).
 *
 *   npm run build && npm run audit:visual [-- --out <carpeta>] [-- --view case,quote]
 *
 * Sirve dist/ con `vite preview`, abre el Kitchen Sink en Chromium headless
 * (el del entorno: no se ejecuta `playwright install`) y, para cada viewport
 * × tema y para las vistas Tokens y Componentes, comprueba:
 *   - 0 errores de consola y 0 excepciones de página;
 *   - 0 px de desbordamiento horizontal;
 *   - ningún color computado negro puro;
 *   - orden efectivo de capas co-tokens → co-utilities;
 *   - fuentes Chakra Petch, Inter y JetBrains Mono cargadas;
 *   - 0 veredictos «No cumple» en la galería (tokens, data viz, rojo, puente).
 * En la vista Componentes abre además los portales (Dialog, Drawer,
 * DropdownMenu, Select, CommandPalette, Drawer→Dialog, Dialog→Dialog) y
 * verifica que cuelgan de <body>, que no desbordan y que Escape cierra solo
 * la capa superior. En las vistas críticas (Consola 360°, Presupuesto y
 * Objetos) añade las comprobaciones de scripts/audit-demos.mjs y guarda en
 * test-results/visual-fase3/ y visual-fase3-v2/ las capturas de entrega. Guarda capturas en --out (por defecto test-results/visual).
 * Cierra siempre el servidor y el navegador, también si algo falla.
 */
import { copyFile, mkdir } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { auditDemo } from './audit-demos.mjs';

const VIEWPORTS = [
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
  { width: 390, height: 844 },
];
const VIEWS = ['tokens', 'components', 'case', 'quote', 'objects'];
const DEMO_NAMES = { case: 'case-console', quote: 'quote-pricing', objects: 'objects-table' };
const DELIVERABLES = [
  'case-console-1920x1080-dark', 'case-console-1920x1080-light', 'case-console-1366x768-dark', 'quote-pricing-1920x1080-dark', 'quote-pricing-2560x1440-light',
  'objects-table-1366x768-light', 'objects-table-1920x1080-dark', 'case-console-390x844-light', 'objects-table-390x844-dark',
];
/** Capturas de la ampliación (triaje, fichas 360° y roles), en test-results/visual-fase3-v2/. */
const EXTENSION = ['triage-soporte-1920x1080-dark', 'customer-overview-1920x1080-light', 'customer-contacts-drawer-1920x1080-dark', 'customer-finance-1920x1080-light', 'material-diagnosis-1920x1080-dark', 'material-pricing-stock-1920x1080-light'];
const THEMES = ['light', 'dark'];
const LAYERS = ['co-tokens', 'co-legacy', 'co-base', 'co-components', 'co-utilities'];

const outArg = process.argv.indexOf('--out');
const outDir = resolve(outArg > -1 ? process.argv[outArg + 1] : 'test-results/visual');
const onlyArg = process.argv.indexOf('--view');
const only = onlyArg > -1 ? process.argv[onlyArg + 1].split(',') : null;
const deliverDir = resolve('test-results/visual-fase3');
const extensionDir = resolve('test-results/visual-fase3-v2');

/** Se ejecuta dentro de la página. */
function inspectPage(expectedLayers) {
  const BLACK = /^(rgba?\(0, 0, 0(, 1)?\)|oklch\(0 0 0\)|color\(srgb 0 0 0\))$/;
  const boxProps = ['color', 'background-color', 'border-top-color', 'border-bottom-color', 'outline-color'];
  // fill/stroke valen negro por defecto en todo elemento: solo pintan en formas SVG.
  const shapeProps = ['fill', 'stroke'];
  const SHAPES = new Set(['path', 'circle', 'rect', 'ellipse', 'line', 'polygon', 'polyline', 'text']);
  const black = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    const props = SHAPES.has(el.tagName.toLowerCase()) ? [...boxProps, ...shapeProps] : boxProps;
    for (const p of props) {
      if (BLACK.test(cs.getPropertyValue(p).trim()) && black.length < 5) black.push(`${el.tagName.toLowerCase()}.${el.getAttribute('class') ?? ''}: ${p}`);
    }
  }

  // Orden efectivo de capas = orden de primera aparición en las hojas.
  const seen = [];
  const walk = (rules) => {
    for (const r of rules) {
      if (r instanceof CSSLayerStatementRule) r.nameList.forEach((n) => seen.includes(n) || seen.push(n));
      else if (r instanceof CSSLayerBlockRule) {
        if (!seen.includes(r.name)) seen.push(r.name);
        walk(r.cssRules);
      } else if (r.cssRules) walk(r.cssRules);
    }
  };
  for (const sheet of document.styleSheets) walk(sheet.cssRules);
  const layers = seen.filter((n) => expectedLayers.includes(n));

  const root = document.documentElement;
  const loaded = (family) => [...document.fonts].some((f) => f.family.replaceAll('"', '') === family && f.status === 'loaded');
  return {
    overflowX: root.scrollWidth - root.clientWidth,
    black,
    layers,
    fonts: {
      // Cargada de verdad (no solo declarada), en el peso que use la vista.
      chakra: loaded('Chakra Petch'),
      inter: loaded('Inter Variable'),
      mono: loaded('JetBrains Mono Variable'),
    },
    fails: [...document.querySelectorAll('.co-ks-verdict--fail')].map((n) => n.closest('section')?.id + ': ' + n.textContent),
    verdicts: document.querySelectorAll('.co-ks-verdict').length,
    redShare: document.querySelector('#rojo .co-ks-card__aside')?.textContent ?? '',
  };
}

let server;
let browser;
let failures = 0;
const report = [];

const OPEN_DIALOGS = () => [...document.querySelectorAll('[role="dialog"]')].filter((e) => e.getClientRects().length > 0).length;
/**
 * Pulsa Escape y espera a que queden `expected` diálogos (la animación de
 * salida dura más con la máquina cargada). Después comprueba que se mantiene:
 * un Escape que cerrase dos capas también se detecta.
 */
async function escapeTo(page, expected) {
  await page.keyboard.press('Escape');
  await page.waitForFunction(([count, n]) => new Function(`return (${count})()`)() <= n, [String(OPEN_DIALOGS), expected], { timeout: 4000 }).catch(() => undefined);
  await page.waitForTimeout(400);
  return page.evaluate(OPEN_DIALOGS);
}

/** Abre, comprueba y fotografía una capa flotante. Devuelve problemas. */
async function scenario(page, name, open, { close = 'Escape', expectLayers, shotOf } = {}) {
  const problems = [];
  await open();
  await page.waitForTimeout(350);
  const r = await page.evaluate(() => {
    const root = document.getElementById('root');
    const floating = [...document.querySelectorAll('[role="dialog"], [role="menu"], [role="listbox"], .co-tooltip')].filter(
      (e) => e.getClientRects().length > 0,
    );
    // La capa debe estar realmente encima: el punto central no puede caer en #root.
    const covered = floating.filter((e) => {
      const r = e.getBoundingClientRect();
      const x = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1);
      const y = Math.min(Math.max(r.top + Math.min(r.height / 2, 40), 0), innerHeight - 1);
      const hit = document.elementFromPoint(x, y);
      return hit !== null && root.contains(hit);
    }).length;
    return {
      count: floating.length,
      covered,
      inRoot: floating.filter((e) => root.contains(e)).length,
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      dialogs: [...document.querySelectorAll('[role="dialog"]')].filter((e) => e.getClientRects().length > 0).map((e) => e.getAttribute('aria-labelledby') && document.getElementById(e.getAttribute('aria-labelledby'))?.textContent),
    };
  });
  if (r.count === 0) problems.push(`${name}: no se abrió ninguna capa`);
  if (r.inRoot > 0) problems.push(`${name}: ${r.inRoot} capa(s) fuera de Portal`);
  if (r.covered > 0) problems.push(`${name}: ${r.covered} capa(s) tapada(s) por el contenido de #root`);
  if (r.overflowX > 0) problems.push(`${name}: desbordamiento ${r.overflowX}px`);
  if (expectLayers !== undefined && r.dialogs.length !== expectLayers) problems.push(`${name}: ${r.dialogs.length} diálogos visibles (esperados ${expectLayers})`);
  if (shotOf) await shotOf(name);
  if (close === 'Escape') {
    await escapeTo(page, 0);
  } else if (close) await close();
  return { problems, dialogs: r.dialogs };
}

try {
  await mkdir(outDir, { recursive: true });
  await mkdir(deliverDir, { recursive: true });
  await mkdir(extensionDir, { recursive: true });
  server = await preview({ preview: { port: 4173, strictPort: false, open: false }, logLevel: 'error' });
  const base = server.resolvedUrls?.local?.[0];
  if (!base) throw new Error('vite preview no expuso URL local');

  browser = await chromium.launch();

  const jobs = VIEWS.filter((v) => !only || only.includes(v)).flatMap((view) => VIEWPORTS.flatMap((vp) => THEMES.map((theme) => ({ view, vp, theme }))));
  /** Una combinación aislada: contexto propio, sin estado compartido. */
  const run = async ({ view, vp, theme }) => {
    const context = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const consoleErrors = [];
    page.on('console', (msg) => msg.type() === 'error' && consoleErrors.push(msg.text()));
    page.on('pageerror', (err) => consoleErrors.push(String(err)));

    await page.goto(`${base}?theme=${theme}&density=standard&view=${view}`, { waitUntil: 'networkidle' });
    // En móvil, Objetos no muestra nada en mono: se pide para comprobar que el archivo existe.
    await page.evaluate(() => document.fonts.load('400 16px "JetBrains Mono Variable"').then(() => document.fonts.ready));
    await page.waitForTimeout(300);
    const r = await page.evaluate(inspectPage, LAYERS);

    const problems = [];
    if (r.overflowX > 0) problems.push(`desbordamiento horizontal ${r.overflowX}px`);
    if (r.black.length) problems.push(`negro puro: ${r.black.join('; ')}`);
    if (r.layers.join() !== LAYERS.join()) problems.push(`orden de capas: ${r.layers.join(' → ')}`);
    if (!r.fonts.chakra || !r.fonts.inter || !r.fonts.mono) problems.push(`fuentes: ${JSON.stringify(r.fonts)}`);
    if (view === 'tokens') {
      if (r.fails.length) problems.push(`veredictos fallidos: ${r.fails.join('; ')}`);
      if (r.verdicts === 0) problems.push('la galería no renderizó veredictos');
    }

    const tag = `${vp.width}x${vp.height}-${theme}`;
    const demo = DEMO_NAMES[view];
    const name = `${demo ?? view}-${tag}.png`;
    let extra = '';
    if (demo) {
      const d = await auditDemo(page, { view, vp, capture: () => page.screenshot({ path: resolve(outDir, name) }), deliver: async (shot) => {
        if (EXTENSION.includes(`${shot}-${tag}`)) await page.screenshot({ path: resolve(extensionDir, `${shot}-${tag}.png`) });
      } });
      problems.push(...d.problems);
      extra = ` · ${d.info}`;
      if (DELIVERABLES.includes(`${demo}-${tag}`)) await copyFile(resolve(outDir, name), resolve(deliverDir, name));
    } else await page.screenshot({ path: resolve(outDir, name), fullPage: true });

    if (view === 'components') {
      const shot = async (n) => page.screenshot({ path: resolve(outDir, `portal-${n}-${tag}.png`) });
      const click = (role, nameRx) => async () => {
        const el = page.getByRole(role, { name: nameRx }).first();
        await el.scrollIntoViewIfNeeded();
        await el.click();
      };
      const runs = [
        await scenario(page, 'dialog', click('button', /^Abrir Dialog$/), { expectLayers: 1, shotOf: shot }),
        await scenario(page, 'drawer', click('button', /^Abrir Drawer$/), { expectLayers: 1, shotOf: shot }),
        await scenario(page, 'dropdown', click('button', /^Acciones$/), { shotOf: shot }),
        await scenario(page, 'select', click('combobox', /^Departamento$/), { shotOf: shot }),
        await scenario(page, 'command', async () => {
          await page.locator('body').click({ position: { x: 2, y: 2 } }).catch(() => undefined);
          await page.keyboard.press('Control+k');
        }, { expectLayers: 1, shotOf: shot }),
      ];
      // (a) Drawer dentro de contenedor overflow:hidden + z-index alto → Dialog
      const a = await scenario(
        page,
        'drawer-dialog',
        async () => {
          const trap = page.getByTestId('trap').getByRole('button', { name: 'Abrir Drawer' });
          await trap.scrollIntoViewIfNeeded();
          await trap.click();
          await page.waitForTimeout(300);
          await page.getByRole('button', { name: 'Pedir aprobación' }).click();
        },
        { expectLayers: 2, shotOf: shot, close: null },
      );
      const afterA = await escapeTo(page, 1);
      if (afterA !== 1) a.problems.push(`drawer-dialog: tras un Escape quedan ${afterA} capas (esperada 1: el Drawer)`);
      await escapeTo(page, 0);
      // (b) Dialog hijo sobre Dialog padre
      const b = await scenario(
        page,
        'dialog-dialog',
        async () => {
          await click('button', /^Abrir Dialog padre$/)();
          await page.waitForTimeout(250);
          await page.getByRole('button', { name: 'Revisar condiciones' }).click();
        },
        { expectLayers: 2, shotOf: shot, close: null },
      );
      const afterB = await escapeTo(page, 1);
      if (afterB !== 1) b.problems.push(`dialog-dialog: tras un Escape quedan ${afterB} capas (esperada 1: el padre)`);
      const afterB2 = await escapeTo(page, 0);
      if (afterB2 !== 0) b.problems.push(`dialog-dialog: tras dos Escape quedan ${afterB2} capas`);
      for (const run of [...runs, a, b]) problems.push(...run.problems);

      // Recortes de secciones clave (sin la cabecera sticky del Kitchen Sink encima)
      await page.addStyleTag({ content: '.co-ks-topbar { position: static !important; }' });
      const topbars = page.locator('#cat-navegacion .co-ks-demo').filter({ has: page.locator('.co-topbar') });
      await topbars.first().scrollIntoViewIfNeeded();
      const tb = await page.locator('#cat-navegacion .co-ks-demos').boundingBox();
      const tb2 = await topbars.nth(1).boundingBox();
      if (tb && tb2) {
        await page.screenshot({ path: resolve(outDir, `topbar-inverse-vs-surface-${tag}.png`), clip: { x: tb.x, y: tb.y, width: tb.width, height: tb2.y + tb2.height - tb.y } });
      }
      for (const id of ['cat-formularios', 'cat-navegacion', 'cat-datos', 'cat-graficas', 'cat-estres']) {
        const el = page.locator(`#${id}`);
        await el.scrollIntoViewIfNeeded();
        await el.screenshot({ path: resolve(outDir, `section-${id}-${tag}.png`) });
      }
      // Foco vs error: foco por teclado en el campo con error
      const po = page.getByRole('textbox', { name: /PO formal del cliente/ });
      await po.scrollIntoViewIfNeeded();
      await po.focus();
      await page.keyboard.press('ArrowRight');
      await page.locator('#cat-formularios').screenshot({ path: resolve(outDir, `focus-vs-error-${tag}.png`) });
      // Tooltip de gráfico (Base UI, portaled)
      const bar = page.locator('#cat-graficas .co-chart__hit').nth(5);
      await bar.scrollIntoViewIfNeeded();
      await bar.hover();
      await page.waitForTimeout(250);
      const tipInBody = await page.evaluate(() => {
        const t = document.querySelector('.co-chart__tip');
        return t ? !document.getElementById('root').contains(t) : false;
      });
      if (!tipInBody) problems.push('tooltip de gráfico: no aparece en Portal');
      await page.locator('#cat-graficas').screenshot({ path: resolve(outDir, `chart-tooltip-${tag}.png`) });
      extra = ` · portales OK (${runs.length + 2} escenarios, Escape escalonado)`;
    }

    if (consoleErrors.length) problems.push(`consola: ${consoleErrors.join(' | ')}`);
    const label = `${view.padEnd(10)} ${String(vp.width).padStart(4)}×${vp.height} ${theme.padEnd(5)}`;
    if (problems.length) {
      failures++;
      console.log(`✗ ${label}  ${problems.join(' · ')}`);
    } else {
      const red = view === 'tokens' ? ` · ${r.verdicts} veredictos OK · rojo ${r.redShare.trim()}` : '';
      console.log(`✓ ${label}  overflow 0px · consola 0${red}${extra} · ${name}`);
    }
    report.push({ view, ...vp, theme, problems });
    await context.close();
  };
  // Varias a la vez, sin pasar de los núcleos disponibles.
  const worker = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) await run(job);
  };
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, worker));
} catch (err) {
  failures++;
  console.error('✗ auditoría abortada:', err);
} finally {
  await browser?.close();
  await new Promise((done) => (server ? server.httpServer.close(() => done()) : done()));
}

console.log(failures ? `\n${failures} combinación(es) con problemas` : '\nAuditoría visual superada · capturas en ' + outDir);
process.exit(failures ? 1 : 0);

#!/usr/bin/env node
/**
 * Auditoría visual de cierre de fase (CLAUDE.md §6.4).
 *
 *   npm run build && npm run audit:visual [-- --out <carpeta>]
 *
 * Sirve dist/ con `vite preview`, abre el Kitchen Sink en Chromium headless
 * (el del entorno: no se ejecuta `playwright install`) y, para cada viewport
 * × tema, comprueba:
 *   - 0 errores de consola y 0 excepciones de página;
 *   - 0 px de desbordamiento horizontal;
 *   - ningún color computado negro puro;
 *   - orden efectivo de capas co-tokens → co-utilities;
 *   - fuentes Chakra Petch, Inter y JetBrains Mono cargadas;
 *   - 0 veredictos «No cumple» en la galería (tokens, data viz, rojo, puente).
 * Guarda capturas de página completa en --out (por defecto test-results/visual).
 * Cierra siempre el servidor y el navegador, también si algo falla.
 */
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { preview } from 'vite';

const VIEWPORTS = [
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
  { width: 390, height: 844 },
];
const THEMES = ['light', 'dark'];
const LAYERS = ['co-tokens', 'co-legacy', 'co-base', 'co-components', 'co-utilities'];

const outArg = process.argv.indexOf('--out');
const outDir = resolve(outArg > -1 ? process.argv[outArg + 1] : 'test-results/visual');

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
  return {
    overflowX: root.scrollWidth - root.clientWidth,
    black,
    layers,
    fonts: {
      chakra: document.fonts.check('600 16px "Chakra Petch"'),
      inter: document.fonts.check('400 16px "Inter Variable"'),
      mono: document.fonts.check('400 16px "JetBrains Mono Variable"'),
    },
    fails: [...document.querySelectorAll('.co-ks-verdict--fail')].map((n) => n.closest('section')?.id + ': ' + n.textContent),
    verdicts: document.querySelectorAll('.co-ks-verdict').length,
    redShare: document.querySelector('#rojo .co-ks-card__aside')?.textContent ?? '',
  };
}

let server;
let browser;
let failures = 0;

try {
  await mkdir(outDir, { recursive: true });
  server = await preview({ preview: { port: 4173, strictPort: false, open: false }, logLevel: 'error' });
  const base = server.resolvedUrls?.local?.[0];
  if (!base) throw new Error('vite preview no expuso URL local');

  browser = await chromium.launch();

  for (const vp of VIEWPORTS) {
    for (const theme of THEMES) {
      const context = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
      const page = await context.newPage();
      const consoleErrors = [];
      page.on('console', (msg) => msg.type() === 'error' && consoleErrors.push(msg.text()));
      page.on('pageerror', (err) => consoleErrors.push(String(err)));

      await page.goto(`${base}?theme=${theme}&density=standard&view=tokens`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      const r = await page.evaluate(inspectPage, LAYERS);

      const problems = [];
      if (consoleErrors.length) problems.push(`consola: ${consoleErrors.join(' | ')}`);
      if (r.overflowX > 0) problems.push(`desbordamiento horizontal ${r.overflowX}px`);
      if (r.black.length) problems.push(`negro puro: ${r.black.join('; ')}`);
      if (r.layers.join() !== LAYERS.join()) problems.push(`orden de capas: ${r.layers.join(' → ')}`);
      if (!r.fonts.chakra || !r.fonts.inter || !r.fonts.mono) problems.push(`fuentes: ${JSON.stringify(r.fonts)}`);
      if (r.fails.length) problems.push(`veredictos fallidos: ${r.fails.join('; ')}`);
      if (r.verdicts === 0) problems.push('la galería no renderizó veredictos');

      const name = `tokens-${vp.width}x${vp.height}-${theme}.png`;
      await page.screenshot({ path: resolve(outDir, name), fullPage: true });

      const label = `${String(vp.width).padStart(4)}×${vp.height} ${theme.padEnd(5)}`;
      if (problems.length) {
        failures++;
        console.log(`✗ ${label}  ${problems.join(' · ')}`);
      } else {
        console.log(`✓ ${label}  overflow 0px · consola 0 · ${r.verdicts} veredictos OK · rojo ${r.redShare.trim()} · ${name}`);
      }
      await context.close();
    }
  }
} catch (err) {
  failures++;
  console.error('✗ auditoría abortada:', err);
} finally {
  await browser?.close();
  await new Promise((done) => (server ? server.httpServer.close(() => done()) : done()));
}

console.log(failures ? `\n${failures} combinación(es) con problemas` : '\nAuditoría visual superada · capturas en ' + outDir);
process.exit(failures ? 1 : 0);

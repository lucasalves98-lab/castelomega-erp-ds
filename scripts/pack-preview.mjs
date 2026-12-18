#!/usr/bin/env node
/**
 * pack:preview · empaqueta dist/ + el lanzador portable de Windows en un ZIP.
 *
 *   npm run pack:preview            → /home/user/castelomega-ds-preview.zip
 *   npm run pack:preview -- <ruta>  → ZIP en otra ruta
 *
 * ZIP escrito a mano (deflate de zlib + CRC32 de Node): sin dependencias ni
 * `zip` del sistema, así que funciona igual en Linux, macOS y Windows.
 * Antes de empaquetar normaliza y VERIFICA las codificaciones que exige
 * Windows PowerShell 5.1 y cmd.exe:
 *   - abrir-preview.ps1 · UTF-8 con BOM + CRLF
 *   - abrir-preview.bat · ASCII + CRLF
 *   - LEEME.txt        · UTF-8 con BOM + CRLF
 */
import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateRawSync } from 'node:zlib';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const WIN = join(ROOT, 'scripts', 'windows');
const OUT = resolve(process.argv[2] ?? '/home/user/castelomega-ds-preview.zip');
const PREFIX = 'castelomega-ds-preview/';
const BOM = Buffer.from([0xef, 0xbb, 0xbf]);

function toCrlf(text) {
  return text.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n');
}

/** Devuelve los bytes del archivo con la codificación exigida, o lanza si no puede cumplirla. */
async function windowsFile(name, { bom, ascii }) {
  let text = (await readFile(join(WIN, name), 'utf8')).replace(/^\uFEFF/, '');
  text = toCrlf(text);
  if (ascii && /[^\x00-\x7f]/.test(text)) throw new Error(`${name} debe ser ASCII puro`);
  const body = Buffer.from(text, ascii ? 'latin1' : 'utf8');
  const bytes = bom ? Buffer.concat([BOM, body]) : body;
  // Verificación explícita del resultado.
  if (bom !== bytes.subarray(0, 3).equals(BOM)) throw new Error(`${name}: BOM incorrecto`);
  if (/(?<!\r)\n/.test(bytes.toString('utf8'))) throw new Error(`${name}: quedan LF sin CR`);
  return bytes;
}

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out.sort();
}

function dosDateTime(date) {
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { time, day };
}

function buildZip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  const { time, day } = dosDateTime(new Date());

  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const deflated = deflateRawSync(data, { level: 9 });
    const useDeflate = deflated.length < data.length;
    const payload = useDeflate ? deflated : data;
    const method = useDeflate ? 8 : 0;
    const crc = crc32(data);
    const flags = 0x0800; // nombres en UTF-8

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(flags, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(day, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(payload.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    locals.push(local, nameBuf, payload);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(flags, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(day, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(payload.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, nameBuf);

    offset += local.length + nameBuf.length + payload.length;
  }

  const centralBuf = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, centralBuf, end]);
}

const distStat = await stat(join(DIST, 'index.html')).catch(() => null);
if (!distStat) {
  console.error('✗ Falta dist/index.html: ejecuta antes `npm run build`.');
  process.exit(1);
}

const entries = [];
for (const file of await walk(DIST)) {
  entries.push({ name: PREFIX + 'dist/' + relative(DIST, file).split(sep).join('/'), data: await readFile(file) });
}
entries.push({ name: PREFIX + 'abrir-preview.bat', data: await windowsFile('abrir-preview.bat', { bom: false, ascii: true }) });
entries.push({ name: PREFIX + 'abrir-preview.ps1', data: await windowsFile('abrir-preview.ps1', { bom: true, ascii: false }) });
entries.push({ name: PREFIX + 'LEEME.txt', data: await windowsFile('LEEME.txt', { bom: true, ascii: false }) });

const zip = buildZip(entries);
await writeFile(OUT, zip);
console.log(`✓ ${OUT} · ${entries.length} archivos · ${(zip.length / 1024).toFixed(0)} KiB`);

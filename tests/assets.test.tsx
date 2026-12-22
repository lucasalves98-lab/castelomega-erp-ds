import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Logo, LOGO_SOURCES } from '../src';
import { ROOT, readRepoFile } from './helpers/css';

const FACES = [300, 400, 500, 600, 700].flatMap((w) => (['latin', 'latin-ext'] as const).map((s) => `chakra-petch-${s}-${w}-normal.woff2`));
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

describe('Assets oficiales · Chakra Petch local', () => {
  const base = readRepoFile('src/styles/04-base.css');

  it.each(FACES)('%s existe, es WOFF2 y tiene su @font-face', (file) => {
    expect(readFileSync(join(ROOT, 'assets/fonts', file)).subarray(0, 4).toString('latin1')).toBe('wOF2');
    const weight = file.match(/-(\d{3})-/)![1];
    const face = base.split('@font-face').find((f) => f.includes(`/assets/fonts/${file}"`));
    expect(face).toMatch(/font-family: "Chakra Petch"/);
    expect(face).toContain(`font-weight: ${weight};`);
    expect(face).toContain('unicode-range:');
  });

  it('ninguna hoja pide fuentes fuera del repo y la licencia OFL acompaña a los archivos', () => {
    expect(base).not.toMatch(/https?:/);
    expect(readRepoFile('package.json')).not.toContain('@fontsource/chakra-petch');
    expect(existsSync(join(ROOT, 'assets/fonts/OFL.txt'))).toBe(true);
  });
});

describe('Assets oficiales · Logo', () => {
  it('LOGO_SOURCES apunta a cinco PNG reales', () => {
    expect(Object.keys(LOGO_SOURCES)).toHaveLength(5);
    for (const src of Object.values(LOGO_SOURCES)) {
      const file = src.slice(src.indexOf('assets/logos/'));
      expect(readFileSync(join(ROOT, file)).subarray(0, 4).equals(PNG), src).toBe(true);
    }
  });

  it('por defecto monta tinta y blanco con un único nombre accesible', () => {
    render(<Logo height={22} />);
    const logo = screen.getByRole('img', { name: 'CastelOmega' });
    expect([...logo.querySelectorAll('img')].map((i) => i.getAttribute('src'))).toEqual([LOGO_SOURCES['horizontal-ink'], LOGO_SOURCES['horizontal-white']]);
  });

  it('tone="white" e isotipo sirven un solo PNG; `src` propio manda (contrato v1)', () => {
    render(
      <>
        <Logo tone="white" alt="blanco" />
        <Logo variant="isotipo" alt="disco" />
        <Logo src="/propio.png" tone="ink" alt="propio" />
      </>,
    );
    expect(screen.getByAltText('blanco')).toHaveAttribute('src', LOGO_SOURCES['horizontal-white']);
    expect(screen.getByAltText('disco')).toHaveAttribute('src', LOGO_SOURCES.isotipo);
    expect(screen.getByAltText('propio')).toHaveAttribute('src', '/propio.png');
  });

  it('si el PNG no carga, cae al SVG de respaldo y avisa al consumidor', () => {
    const onError = vi.fn();
    const { container } = render(<Logo tone="white" onError={onError} />);
    fireEvent.error(screen.getByAltText('CastelOmega'));
    expect(onError).toHaveBeenCalledOnce();
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByRole('img', { name: 'CastelOmega' }).querySelector('svg')).not.toBeNull();
  });
});

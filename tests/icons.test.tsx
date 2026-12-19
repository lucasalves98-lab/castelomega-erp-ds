import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Icon, ICON_NAMES, V1_ICONS, V2_ICONS } from '../src';
import { readRepoFile } from './helpers/css';

const v1Names = JSON.parse(readRepoFile('tests/fixtures/v1-icon-names.json')) as string[];
const erp = JSON.parse(readRepoFile('tests/fixtures/erp-icon-usage.json')) as { names: string[] };

describe('Icon · adaptador Phosphor', () => {
  it('cubre el 100 % del set curado v1 (Icon.names, 106 nombres) en el mismo orden', () => {
    expect(v1Names).toHaveLength(106);
    expect(Object.keys(V1_ICONS)).toEqual(v1Names);
  });

  it('cubre el 100 % de los nombres usados por el ERP', () => {
    const missing = erp.names.filter((n) => !ICON_NAMES.includes(n as never));
    expect(missing).toEqual([]);
  });

  it('los semánticos v2 no pisan nombres v1', () => {
    for (const n of Object.keys(V2_ICONS)) expect(n in V1_ICONS, n).toBe(false);
  });

  it.each(ICON_NAMES)('«%s» renderiza un <svg> decorativo', (name) => {
    const { container } = render(<Icon name={name} />);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('data-icon', name);
  });

  it('tamaños sm 14 · md 16 · lg 20 · número; label lo hace accesible', () => {
    const { container, getByRole } = render(
      <>
        <Icon name="wrench" size="sm" />
        <Icon name="wrench" />
        <Icon name="wrench" size="lg" />
        <Icon name="wrench" size={15} label="Taller" />
      </>,
    );
    const sizes = [...container.querySelectorAll('svg')].map((s) => s.getAttribute('width'));
    expect(sizes).toEqual(['14', '16', '20', '15']);
    expect(getByRole('img', { name: 'Taller' })).toBeInTheDocument();
  });

  it('un nombre desconocido avisa una vez y no rompe el render', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { container } = render(
      <>
        <Icon name="no-existe" />
        <Icon name="no-existe" />
      </>,
    );
    expect(container.querySelector('svg')).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});

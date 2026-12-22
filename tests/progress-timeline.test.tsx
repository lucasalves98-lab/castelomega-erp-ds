import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BarChart, ProgressBar, StatGrid, Stat, Timeline } from '../src';
import { readRepoFile } from './helpers/css';

const fill = (bar: HTMLElement) => bar.querySelector('i')!.style.width;

describe('ProgressBar', () => {
  it('escribe el valor y expone los límites reales', () => {
    render(<ProgressBar label="Crédito dispuesto" value={12300} max={15000} valueText="12.300 € de 15.000 €" marker={{ value: 12000, label: 'Aviso al 80 %' }} />);
    const bar = screen.getByRole('progressbar', { name: 'Crédito dispuesto' });
    expect(bar).toHaveAttribute('aria-valuenow', '12300');
    expect(bar).toHaveAttribute('aria-valuemax', '15000');
    expect(bar).toHaveAttribute('aria-valuetext', '12.300 € de 15.000 €. Aviso al 80 %');
    expect(screen.getByText('12.300 € de 15.000 €')).toBeInTheDocument();
    expect(fill(bar)).toBe('82%');
    expect(bar.querySelector('b')!.style.insetInlineStart || bar.querySelector('b')!.getAttribute('style')).toContain('80%');
  });

  it.each([
    [150, 100, '100%'],
    [-5, 100, '0%'],
    [3, 0, '0%'],
  ])('acota %d de %d a %s', (value, max, width) => {
    render(<ProgressBar label="x" value={value} max={max} />);
    expect(fill(screen.getByRole('progressbar'))).toBe(width);
  });

  it('sin texto propio muestra el porcentaje', () => {
    render(<ProgressBar label="Ocurrencia" value={34} />);
    expect(screen.getByText('34 %')).toBeInTheDocument();
  });
});

describe('Timeline', () => {
  it('es una lista ordenada con autor, momento y detalle', () => {
    render(
      <Timeline
        label="Traza"
        items={[
          { id: 'b', title: 'Transferido', actor: 'Tú', when: '22/12', icon: 'transfer', tone: 'info', children: 'Motivo: precio' },
          { id: 'a', title: 'Abierto', when: '21/12' },
        ]}
      />,
    );
    const list = screen.getByRole('list', { name: 'Traza' });
    expect(list.tagName).toBe('OL');
    const [first, second] = within(list).getAllByRole('listitem');
    expect(first).toHaveTextContent('Transferido');
    expect(first).toHaveTextContent('Tú · 22/12');
    expect(first).toHaveTextContent('Motivo: precio');
    expect(second!.querySelector('.co-timeline__detail')).toBeNull();
  });
});

describe('Regresiones de la ampliación de Fase 3', () => {
  const axis = (value: number) => {
    const { container, unmount } = render(<BarChart title="Ventas" data={[{ label: 'Ene', value }]} />);
    const x = Number(container.querySelector('.co-chart__base')!.getAttribute('x1'));
    unmount();
    return x;
  };
  it('el eje de BarChart deja sitio a las cifras de cinco dígitos', () => {
    expect(axis(50)).toBe(44);
    expect(axis(15000)).toBeGreaterThanOrEqual(16 + 7 * '15.000'.length);
  });

  it('StatGrid no usa el color de borde como fondo: una fila incompleta no deja un hueco gris', () => {
    render(<StatGrid data-testid="g"><Stat label="A" value="1" /></StatGrid>);
    expect(screen.getByTestId('g')).toHaveClass('co-stat-grid');
    expect(readRepoFile('src/components/Stat/Stat.css')).toMatch(/\.co-stat-grid \{[^}]*background: var\(--co-bg-surface\)/);
  });
});

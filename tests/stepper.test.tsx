import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Stepper } from '../src';
import { readRepoFile } from './helpers/css';

const LEGACY = [{ label: 'Entrada' }, { label: 'Revisión' }, { label: 'Presupuesto', meta: 'Emitido 12/03' }, { label: 'Cierre' }];
const ICONS = LEGACY.map((s, i) => ({ ...s, icon: ['inbox', 'file-search', 'calculator', 'badge-check'][i] }));
const items = () => within(screen.getByRole('list')).getAllByRole('listitem');
const icon = (el: Element) => el.querySelector('.co-stepper__icon')?.getAttribute('data-icon') ?? null;

describe('Stepper · path segmentado', () => {
  it('completado = check; en curso y pendiente = icono de su etapa', () => {
    render(<Stepper steps={ICONS} current={2} label="Ciclo" />);
    expect(screen.getByRole('list', { name: 'Ciclo' })).toBeInTheDocument();
    expect(items().map(icon)).toEqual(['circle-check', 'circle-check', 'calculator', 'badge-check']);
    expect(items().map((li) => li.getAttribute('aria-current'))).toEqual([null, null, 'step', null]);
  });

  it('los pasos v1 sin `icon` pintan la marca geométrica y nunca un número', () => {
    render(<Stepper steps={LEGACY} current={1} />);
    expect(items().map((li) => li.querySelectorAll('.co-stepper__mark').length)).toEqual([0, 1, 1, 1]);
    for (const li of items()) expect(li.querySelector('.co-stepper__label')!.parentElement!.previousElementSibling!.textContent).toBe('');
    expect(document.querySelector('.co-stepper__node')).toBeNull();
  });

  it('valores por defecto de v1: primer paso activo y etiqueta «Progreso»', () => {
    render(<Stepper steps={LEGACY} />);
    expect(screen.getByRole('list', { name: 'Progreso' })).toBeInTheDocument();
    expect(items()[0]).toHaveAttribute('aria-current', 'step');
    expect(items()[0]).toHaveTextContent('Entrada (en curso)');
  });

  it.each([
    ['blocked', 'clock', '(en espera)'],
    ['error', 'circle-alert', '(incidencia)'],
  ] as const)('status="%s" se distingue sin color: icono %s y texto %s', (status, flag, text) => {
    render(<Stepper steps={ICONS} current={2} status={status} />);
    const li = items()[2]!;
    expect(li).toHaveClass(`co-stepper__step--${status}`);
    expect(li.querySelector('.co-stepper__flag')).toHaveAttribute('data-icon', flag);
    expect(li).toHaveTextContent(text);
    expect(icon(li)).toBe('calculator');
  });

  it('resume «Paso 3/4 · Presupuesto» con un tramo por etapa', () => {
    const { container } = render(<Stepper steps={ICONS} current={2} />);
    const summary = container.querySelector('.co-stepper__summary')!;
    expect(summary).toHaveTextContent('Paso 3/4Presupuesto');
    expect([...summary.querySelectorAll('.co-stepper__track > i')].map((i) => i.getAttribute('data-state'))).toEqual(['done', 'done', 'current', 'todo']);
  });

  it('todo completado: sin paso actual ni resumen', () => {
    const { container } = render(<Stepper steps={ICONS} current={4} />);
    expect(items().every((li) => icon(li) === 'circle-check')).toBe(true);
    expect(container.querySelector('.co-stepper__summary')).toBeNull();
  });

  it('vertical y compact siguen disponibles, con `meta`', () => {
    render(<Stepper steps={LEGACY} current={2} orientation="vertical" size="compact" />);
    expect(screen.getByRole('list')).toHaveClass('co-stepper--vertical', 'co-stepper--compact');
    expect(screen.getByText('Emitido 12/03')).toBeInTheDocument();
  });

  it('mide 32px y DESIGN.md dice lo mismo', () => {
    expect(readRepoFile('src/styles/01-primitives.css')).toMatch(/--co-h-stepper: 32px/);
    expect(readRepoFile('DESIGN.md')).toMatch(/\| `Stepper` \| `32px`/);
  });
});

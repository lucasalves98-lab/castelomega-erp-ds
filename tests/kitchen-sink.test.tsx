import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ToastProvider, TooltipProvider } from '../src';
import { App } from '../kitchen-sink/App';
import { applyPrefs, loadPrefs, type Prefs } from '../kitchen-sink/lib/prefs';

const DEFAULTS: Prefs = { theme: 'light', density: 'standard', view: 'tokens' };

function renderApp(prefs: Prefs = DEFAULTS) {
  applyPrefs(prefs);
  return render(<App initial={prefs} />);
}

describe('Kitchen Sink · shell', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  it('arranca en tema claro y densidad estándar por defecto', () => {
    expect(loadPrefs()).toEqual(DEFAULTS);
    renderApp();
    expect(document.documentElement.dataset['theme']).toBe('light');
    expect(document.documentElement.dataset['density']).toBe('standard');
    expect(screen.getByRole('heading', { level: 1, name: 'Tokens · Grafito Técnico' })).toBeInTheDocument();
  });

  it('el conmutador Claro / Oscuro cambia data-theme en <html> y lo recuerda', () => {
    renderApp();
    const dark = screen.getByRole('button', { name: 'Oscuro' });
    fireEvent.click(dark);
    expect(dark).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(loadPrefs().theme).toBe('dark');
  });

  it('el selector de densidad cambia data-density', () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'Compacta' }));
    expect(document.documentElement.dataset['density']).toBe('compact');
  });

  it('la URL manda sobre lo guardado (?theme=dark)', () => {
    applyPrefs({ ...DEFAULTS, theme: 'light' });
    window.history.replaceState(null, '', '/?theme=dark&view=contract');
    expect(loadPrefs()).toMatchObject({ theme: 'dark', view: 'contract' });
  });

  it('el conmutador de vistas muestra el contrato @ds con 25 + 15 componentes', () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'Contrato @ds' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Contrato @ds' })).toBeInTheDocument();
    expect(screen.getAllByText('Implementado')).toHaveLength(40);
  });

  it('el menú lateral enlaza todas las secciones de la galería', () => {
    renderApp();
    const nav = screen.getByRole('navigation', { name: 'Secciones de la vista' });
    for (const link of nav.querySelectorAll('a')) {
      const id = link.getAttribute('href')!.slice(1);
      expect(document.getElementById(id), id).not.toBeNull();
    }
  });

  it('la galería lista las 80 variables del puente legacy', () => {
    renderApp();
    expect(screen.getByRole('button', { name: /Todos\s*80/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('la vista Componentes monta el catálogo completo y el banco de estrés', () => {
    applyPrefs({ ...DEFAULTS, view: 'components' });
    render(
      <TooltipProvider>
        <ToastProvider>
          <App initial={{ ...DEFAULTS, view: 'components' }} />
        </ToastProvider>
      </TooltipProvider>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Catálogo de componentes' })).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Secciones de la vista' });
    expect(nav.querySelectorAll('a')).toHaveLength(9);
    for (const link of nav.querySelectorAll('a')) expect(document.getElementById(link.getAttribute('href')!.slice(1))).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Abrir Dialog padre' })).toBeInTheDocument();
    expect(screen.getByText(/Prioridad: ascending/)).toBeInTheDocument();
  });
});

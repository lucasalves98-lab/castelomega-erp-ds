import { MoonIcon, RowsIcon, SunIcon } from '@phosphor-icons/react';
import { useEffect, useState, type ReactNode } from 'react';
import { Button, EmptyState, Icon, Logo } from '@ds';
import { VIEWS, applyPrefs, isDemo, type Density, type Prefs, type Theme, type View } from './lib/prefs';
import { CATALOG_SECTIONS, ComponentsCatalog } from './pages/ComponentsCatalog';
import { CONTRACT_SECTIONS, ContractPage } from './pages/ContractPage';
import { DemoCaseConsole } from './pages/DemoCaseConsole';
import { DemoObjectsTable } from './pages/DemoObjectsTable';
import { DemoQuotePricing } from './pages/DemoQuotePricing';
import { DemoShell } from './pages/demo/DemoShell';
import { can } from './pages/demo/roles';
import { useWorkspace, type Workspace } from './pages/demo/useWorkspace';
import { TOKENS_SECTIONS, TokensGallery } from './pages/TokensGallery';
import { Segmented } from './ui/Segmented';

function useActiveSection(ids: readonly string[]): string | undefined {
  const [active, setActive] = useState<string | undefined>(ids[0]);
  useEffect(() => {
    setActive(ids[0]);
    if (typeof IntersectionObserver === 'undefined') return;
    const visible = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) visible.set(e.target.id, e.isIntersecting);
        const first = ids.find((id) => visible.get(id));
        if (first) setActive(first);
      },
      { rootMargin: '-56px 0px -55% 0px' },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [ids]);
  return active;
}

export function App({ initial }: { initial: Prefs }) {
  const [prefs, setPrefs] = useState<Prefs>(initial);
  const workspace = useWorkspace();

  const update = (patch: Partial<Prefs>): void => {
    const next = { ...prefs, ...patch };
    applyPrefs(next); // síncrono: los hijos leen el tema nuevo en su layout effect
    setPrefs(next);
    if (next.view !== prefs.view) window.scrollTo({ top: 0 });
  };

  return isDemo(prefs.view) ? <DemoViews prefs={prefs} onPrefs={update} workspace={workspace} /> : <Gallery prefs={prefs} onPrefs={update} />;
}

interface ViewProps {
  prefs: Prefs;
  onPrefs: (patch: Partial<Prefs>) => void;
}

/** Las 3 vistas críticas. Una vez visitadas siguen montadas: volver no pierde ediciones ni filtros. */
function DemoViews({ prefs, onPrefs, workspace }: ViewProps & { workspace: Workspace }) {
  const [visited, setVisited] = useState<readonly View[]>([prefs.view]);
  if (!visited.includes(prefs.view)) setVisited([...visited, prefs.view]);

  const openCase = (code: string) => {
    workspace.openCase(code);
    onPrefs({ view: 'case' });
  };
  const openCustomer = (name: string) => {
    workspace.openCustomer(name);
    onPrefs({ view: 'case' });
  };
  const view = (name: View, content: ReactNode, page = false) =>
    visited.includes(name) || prefs.view === name ? (
      <div className={page ? 'co-demo-view co-demo-view--page' : 'co-demo-view'} hidden={prefs.view !== name}>
        {content}
      </div>
    ) : null;

  return (
    <DemoShell
      prefs={prefs}
      onPrefs={onPrefs}
      cases={workspace.tabs.flatMap((t) => (t.kind === 'case' ? [{ code: t.record.code, customer: t.record.customer.name }] : []))}
      onOpenCase={openCase}
    >
      {view('case', <DemoCaseConsole workspace={workspace} onBack={() => onPrefs({ view: 'objects' })} />)}
      {view(
        'quote',
        <>
          <h1 className="co-sr-only">Presupuesto</h1>
          {can(workspace.role, 'finance') ? (
            <DemoQuotePricing active={prefs.view === 'quote'} />
          ) : (
            <EmptyState
              icon="lock"
              title={`${workspace.role} no ve presupuestos`}
              description="Costes, márgenes y precios requieren un rol con permiso económico."
              actions={
                <Button variant="secondary" onClick={() => workspace.setRole('Dirección')}>
                  Ver como Dirección
                </Button>
              }
            />
          )}
        </>,
        true,
      )}
      {view('objects', <DemoObjectsTable onOpenCase={openCase} onOpenCustomer={openCustomer} finance={can(workspace.role, 'finance')} />)}
    </DemoShell>
  );
}

/** Documentación viva: tokens, catálogo y contrato. */
function Gallery({ prefs, onPrefs: update }: ViewProps) {
  const sections = prefs.view === 'tokens' ? TOKENS_SECTIONS : prefs.view === 'components' ? CATALOG_SECTIONS : CONTRACT_SECTIONS;
  const active = useActiveSection(sections.map((s) => s.id));
  const revision = `${prefs.theme}:${prefs.density}`;

  const nav = (
    <ul className="co-ks-sidenav__list">
      {sections.map((s) => (
        <li key={s.id}>
          <a href={`#${s.id}`} className="co-ks-sidenav__item" aria-current={active === s.id ? 'location' : undefined}>
            {s.label}
          </a>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="co-ks-app">
      <header className="co-ks-topbar">
        <div className="co-ks-topbar__brand">
          <Logo variant="isotipo" height={24} />
          <span className="co-ks-topbar__name">CastelOmega</span>
          <span className="co-ks-topbar__product">DS v2 · Kitchen Sink</span>
        </div>

        <nav className="co-ks-topbar__views" aria-label="Vistas">
          {VIEWS.map((v) => (
            <button
              key={v.value}
              type="button"
              className="co-ks-viewtab"
              aria-current={prefs.view === v.value ? 'page' : undefined}
              onClick={() => update({ view: v.value })}
            >
              <Icon name={v.icon} size={16} />
              <span>{v.label}</span>
            </button>
          ))}
        </nav>

        <div className="co-ks-topbar__controls">
          <Segmented<Density>
            label="Densidad"
            value={prefs.density}
            onChange={(density) => update({ density })}
            options={[
              { value: 'compact', label: 'Compacta', icon: <RowsIcon size={16} aria-hidden /> },
              { value: 'standard', label: 'Estándar', icon: <RowsIcon size={16} weight="light" aria-hidden /> },
            ]}
          />
          <Segmented<Theme>
            label="Tema"
            value={prefs.theme}
            onChange={(theme) => update({ theme })}
            options={[
              { value: 'light', label: 'Claro', icon: <SunIcon size={16} aria-hidden /> },
              { value: 'dark', label: 'Oscuro', icon: <MoonIcon size={16} aria-hidden /> },
            ]}
          />
        </div>
      </header>

      <div className="co-ks-layout">
        <aside className="co-ks-sidenav" aria-label="Secciones">
          <nav className="co-ks-sidenav__desktop" aria-label="Secciones de la vista">
            {nav}
          </nav>
          <details className="co-ks-sidenav__mobile">
            <summary>Secciones</summary>
            {nav}
          </details>
        </aside>
        <main className="co-ks-main" id="contenido">
          {prefs.view === 'tokens' ? <TokensGallery revision={revision} /> : prefs.view === 'components' ? <ComponentsCatalog /> : <ContractPage />}
        </main>
      </div>
    </div>
  );
}

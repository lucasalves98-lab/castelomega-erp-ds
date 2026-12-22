import { CubeIcon, ListBulletsIcon, MoonIcon, RowsIcon, SunIcon, SquaresFourIcon } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { Logo } from '@ds';
import { applyPrefs, type Density, type Prefs, type Theme, type View } from './lib/prefs';
import { CATALOG_SECTIONS, ComponentsCatalog } from './pages/ComponentsCatalog';
import { CONTRACT_SECTIONS, ContractPage } from './pages/ContractPage';
import { TOKENS_SECTIONS, TokensGallery } from './pages/TokensGallery';
import { Segmented } from './ui/Segmented';

const VIEWS: readonly { value: View; label: string }[] = [
  { value: 'tokens', label: 'Tokens' },
  { value: 'components', label: 'Componentes' },
  { value: 'contract', label: 'Contrato @ds' },
];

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

  const update = (patch: Partial<Prefs>): void => {
    const next = { ...prefs, ...patch };
    applyPrefs(next); // síncrono: los hijos leen el tema nuevo en su layout effect
    setPrefs(next);
  };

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
              onClick={() => {
                update({ view: v.value });
                window.scrollTo({ top: 0 });
              }}
            >
              {v.value === 'tokens' ? (
                <SquaresFourIcon size={16} aria-hidden />
              ) : v.value === 'components' ? (
                <CubeIcon size={16} aria-hidden />
              ) : (
                <ListBulletsIcon size={16} aria-hidden />
              )}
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

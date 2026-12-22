import { DropIcon, PrinterIcon, WarningIcon, WrenchIcon } from '@phosphor-icons/react';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Logo } from '@ds';
import { Section } from '../../ui/Section';
import { Verdict } from '../../ui/Verdict';

type RedKind = 'isotipo' | 'cta' | 'indicador' | 'foco' | 'antipatron';

const KIND_LABEL: Record<RedKind, string> = {
  isotipo: 'Isotipo',
  cta: 'CTA primario único',
  indicador: 'Indicadores activos de 2px',
  foco: 'Anillo :focus-visible',
  antipatron: 'Antipatrones v1',
};

const LIMIT = 3;

/** Área roja de un elemento marcado con data-co-red, en px². */
function redArea(el: HTMLElement, kind: RedKind): number {
  const { width: w, height: h } = el.getBoundingClientRect();
  if (kind === 'isotipo') return Math.PI * (w / 2) ** 2; // cota superior: disco completo
  if (kind === 'foco') return (w + 8) * (h + 8) - (w + 4) * (h + 4); // anillo de 2px a 2px de distancia
  return w * h;
}

export function RedPolicy({ revision }: { revision: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const [legacy, setLegacy] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [measure, setMeasure] = useState<{ total: number; byKind: Partial<Record<RedKind, number>>; screen: string }>({
    total: 0,
    byKind: {},
    screen: '',
  });

  const recompute = useCallback(() => {
    const root = frame.current;
    if (!root) return;
    // La regla es «por pantalla»: los elementos rojos de la vista, a tamaño
    // real, sobre el área de la ventana actual.
    const screen = window.innerWidth * window.innerHeight;
    if (!screen) return;
    const byKind: Partial<Record<RedKind, number>> = {};
    root.querySelectorAll<HTMLElement>('[data-co-red]').forEach((el) => {
      const kind = el.dataset['coRed'] as RedKind;
      byKind[kind] = (byKind[kind] ?? 0) + (redArea(el, kind) / screen) * 100;
    });
    setMeasure({
      total: Object.values(byKind).reduce((a, b) => a + b, 0),
      byKind,
      screen: `${window.innerWidth}×${window.innerHeight}`,
    });
  }, []);

  useLayoutEffect(() => {
    recompute();
    window.addEventListener('resize', recompute);
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(recompute);
    if (frame.current) ro?.observe(frame.current);
    return () => {
      window.removeEventListener('resize', recompute);
      ro?.disconnect();
    };
  }, [recompute, legacy, revision]);

  const ok = measure.total < LIMIT;

  return (
    <Section
      id="rojo"
      title="Política del rojo < 3 %"
      icon={<DropIcon size={15} />}
      aside={<Verdict ok={ok}>{`${measure.total.toFixed(2)} % de rojo`}</Verdict>}
      intro="El rojo CastelOmega solo aparece en el isotipo, un CTA primario por vista, los indicadores activos de 2px y el anillo de foco. La medición suma el área real de esos elementos en la vista de ejemplo y la divide por el área de tu ventana; se recalcula al redimensionar."
    >
      <div className="co-ks-toolbar">
        <label className="co-ks-check">
          <input type="checkbox" checked={reveal} onChange={(e) => setReveal(e.target.checked)} />
          Resaltar zonas medidas
        </label>
        <label className="co-ks-check">
          <input type="checkbox" checked={legacy} onChange={(e) => setLegacy(e.target.checked)} />
          Simular pantalla v1 (antipatrones)
        </label>
      </div>

      <div ref={frame} className="co-ks-mock" data-reveal={reveal || undefined} data-legacy={legacy || undefined}>
        <nav className="co-ks-mock__nav" aria-label="Navegación de ejemplo">
          <span className="co-ks-mock__navitem">Consola 360°</span>
          <span className="co-ks-mock__navitem co-ks-mock__navitem--active">
            <span className="co-ks-mock__indicator co-ks-mock__indicator--side" data-co-red="indicador" aria-hidden />
            SAT Electrónica
          </span>
          <span className="co-ks-mock__navitem">WMS</span>
          <span className="co-ks-mock__navitem">Compras</span>
        </nav>

        <div className="co-ks-mock__main">
          <div className="co-ks-mock__head">
            {legacy ? (
              <span className="co-ks-mock__tile" data-co-red="antipatron" aria-hidden>
                <WrenchIcon size={28} />
              </span>
            ) : (
              <Logo variant="isotipo" height={20} />
            )}
            <div className="co-ks-mock__titles">
              <a className={`co-ks-code ${legacy ? 'co-ks-mock__redlink' : ''}`} href="#rojo" data-co-red={legacy ? 'antipatron' : undefined}>
                RMA-2026-0166
              </a>
              <span className="co-ks-meta">Variador Siemens G120 · Cliente Talleres Norte</span>
            </div>
            <span className="co-ks-badge co-ks-badge--warning">
              <WarningIcon size={14} weight="fill" aria-hidden />
              Pendiente de cliente
            </span>
            <span className="co-ks-mock__spacer" />
            <button type="button" className="co-ks-btn">
              <PrinterIcon size={16} aria-hidden />
              Imprimir
            </button>
            <button type="button" className="co-ks-btn co-ks-btn--primary" data-co-red="cta">
              Registrar diagnóstico
            </button>
          </div>

          <div className="co-ks-mock__tabs" role="tablist" aria-label="Secciones del expediente">
            <span role="tab" aria-selected="true" className="co-ks-mock__tab co-ks-mock__tab--active">
              Resumen
              <span className="co-ks-mock__indicator co-ks-mock__indicator--tab" data-co-red="indicador" aria-hidden />
            </span>
            <span role="tab" aria-selected="false" className="co-ks-mock__tab">
              Partidas
            </span>
            <span role="tab" aria-selected="false" className="co-ks-mock__tab">
              Historial
            </span>
          </div>

          {legacy ? (
            <div className="co-ks-mock__redalert" data-co-red="antipatron" role="note">
              <WarningIcon size={16} weight="fill" aria-hidden /> Presupuesto caducado
            </div>
          ) : null}

          <div className="co-ks-mock__body">
            <dl className="co-ks-kv co-ks-kv--grid">
              <dt>Nº de serie</dt>
              <dd className="co-ks-mono">SN 6SL3210-1KE21-3UF1</dd>
              <dt>Ubicación WMS</dt>
              <dd className="co-ks-mono">A-03-12-B</dd>
              <dt>Importe</dt>
              <dd className="co-ks-mono">1 284,50 €</dd>
            </dl>
            <label className="co-ks-field">
              <span className="co-ks-field__label">Referencia del cliente</span>
              <span className="co-ks-field__control co-ks-field__control--focus" data-co-red="foco">
                OT-77310
              </span>
            </label>
          </div>
        </div>
      </div>

      <table className="co-ks-table co-ks-table--compact">
        <thead>
          <tr>
            <th scope="col">Uso del rojo</th>
            <th scope="col" className="co-ks-num">
              % de la pantalla {measure.screen}
            </th>
          </tr>
        </thead>
        <tbody>
          {(Object.keys(KIND_LABEL) as RedKind[])
            .filter((k) => k !== 'antipatron' || legacy)
            .map((k) => (
              <tr key={k}>
                <td data-label="Uso">{KIND_LABEL[k]}</td>
                <td data-label="%" className="co-ks-num">
                  {(measure.byKind[k] ?? 0).toFixed(2)} %
                </td>
              </tr>
            ))}
          <tr className="co-ks-table__total">
            <td data-label="Uso">Total (límite {LIMIT} %)</td>
            <td data-label="%" className="co-ks-num">
              {measure.total.toFixed(2)} %
            </td>
          </tr>
        </tbody>
      </table>
    </Section>
  );
}

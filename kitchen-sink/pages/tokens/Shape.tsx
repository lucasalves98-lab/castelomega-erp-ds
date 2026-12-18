import { CornersOutIcon, RowsIcon, SquaresFourIcon } from '@phosphor-icons/react';
import { useCssVars } from '../../lib/useCssVars';
import { Section } from '../../ui/Section';

const RADII = ['xs', 'sm', 'md', 'lg', 'full'] as const;
const RADIUS_USE: Record<(typeof RADII)[number], string> = {
  xs: 'Badges, tags',
  sm: 'Botones, campos',
  md: 'Menús, popovers',
  lg: 'Tarjetas, diálogos',
  full: 'Puntos de estado, switch',
};

const SHADOWS = [
  { token: '--co-shadow-none', use: 'Plano', bg: '--co-bg-surface' },
  { token: '--co-shadow-sm', use: 'Tarjeta', bg: '--co-bg-surface' },
  { token: '--co-shadow-md', use: 'Menú / popover', bg: '--co-bg-elevated' },
  { token: '--co-shadow-lg', use: 'Diálogo / drawer', bg: '--co-bg-overlay' },
] as const;

const DENSITY = ['--co-density-control', '--co-density-row', '--co-density-card-header', '--co-density-pad-x', '--co-density-gap'] as const;

export function Shape({ revision }: { revision: string }) {
  const vars = useCssVars([...RADII.map((r) => `--co-radius-${r}`), ...DENSITY], revision);
  return (
    <>
      <Section id="radios" title="Micro-radios" icon={<CornersOutIcon size={15} />}>
        <ul className="co-ks-radii">
          {RADII.map((r) => (
            <li key={r}>
              <span className="co-ks-radii__box" style={{ borderRadius: `var(--co-radius-${r})` }} aria-hidden />
              <code>--co-radius-{r}</code>
              <span className="co-ks-meta co-ks-num">
                {vars[`--co-radius-${r}`]} · {RADIUS_USE[r]}
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="elevacion"
        title="Elevación y bisel"
        icon={<SquaresFourIcon size={15} />}
        intro="Borde de 1px en todos los planos. En oscuro se suma un bisel superior de 1px y una sombra sutil; nunca halos rojos."
      >
        <ul className="co-ks-elevation">
          {SHADOWS.map((s) => (
            <li key={s.token} className="co-ks-elevation__tile" style={{ boxShadow: `var(${s.token})`, background: `var(${s.bg})` }}>
              <code>{s.token}</code>
              <span className="co-ks-meta">
                {s.use} · <code>{s.bg}</code>
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="densidad"
        title="Densidad"
        icon={<RowsIcon size={15} />}
        intro="El selector de la barra superior cambia [data-density] en <html>. Los valores de abajo son los computados ahora mismo."
      >
        <div className="co-ks-split">
          <dl className="co-ks-kv co-ks-kv--grid">
            {DENSITY.map((d) => (
              <div key={d} className="co-ks-kv__pair">
                <dt>
                  <code>{d}</code>
                </dt>
                <dd className="co-ks-num">{vars[d]}</dd>
              </div>
            ))}
          </dl>
          <div className="co-ks-density-demo">
            <div className="co-ks-density-demo__controls">
              <span className="co-ks-field__control">Buscar por SN o expediente</span>
              <button type="button" className="co-ks-btn">
                Filtrar
              </button>
            </div>
            <table className="co-ks-table co-ks-table--rows">
              <thead>
                <tr>
                  <th scope="col">Expediente</th>
                  <th scope="col">Cliente</th>
                  <th scope="col" className="co-ks-num">
                    Importe
                  </th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['RMA-2026-0166', 'Talleres Norte', '1 284,50 €'],
                  ['RMA-2026-0171', 'Hidráulicas Levante', '97,00 €'],
                  ['RMA-2026-0174', 'Grúas Ebro', '12 040,75 €'],
                ].map(([code, client, amount]) => (
                  <tr key={code}>
                    <td data-label="Expediente">
                      <a className="co-ks-code" href="#densidad">
                        {code}
                      </a>
                    </td>
                    <td data-label="Cliente">{client}</td>
                    <td data-label="Importe" className="co-ks-num co-ks-mono">
                      {amount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Section>
    </>
  );
}

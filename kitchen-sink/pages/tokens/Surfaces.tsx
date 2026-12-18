import { StackIcon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { contrastRatio, parseColor } from '@ds';
import { describeColor, fmtRatio } from '../../lib/format';
import { useCssVars } from '../../lib/useCssVars';
import { Section } from '../../ui/Section';

const PLANES = [
  { token: '--co-bg-canvas', name: 'Canvas', use: 'Lienzo de la aplicación' },
  { token: '--co-bg-subtle', name: 'Subtle', use: 'Sidebar, cabeceras de tabla, campos' },
  { token: '--co-bg-surface', name: 'Surface', use: 'Tarjetas, tablas, paneles' },
  { token: '--co-bg-elevated', name: 'Elevated', use: 'Menús, popovers, drawer' },
  { token: '--co-bg-overlay', name: 'Overlay', use: 'Diálogos y paleta de comandos' },
] as const;

const INKS = ['--co-fg-primary', '--co-fg-secondary', '--co-fg-muted'] as const;
const INK_LABEL: Record<(typeof INKS)[number], string> = {
  '--co-fg-primary': 'Texto primario',
  '--co-fg-secondary': 'Texto secundario',
  '--co-fg-muted': 'Texto atenuado',
};

export function Surfaces({ revision }: { revision: string }) {
  const vars = useCssVars([...PLANES.map((p) => p.token), '--co-bg-inverse', '--co-fg-inverse', ...INKS], revision);

  const contrast = (fg: string, bg: string): string => {
    const a = parseColor(vars[fg] ?? '');
    const b = parseColor(vars[bg] ?? '');
    return a && b ? fmtRatio(contrastRatio(a.rgb, b.rgb)) : '—';
  };

  return (
    <Section
      id="superficies"
      title="Superficies · Grafito Técnico"
      icon={<StackIcon size={15} />}
      intro="Cuatro planos grafito que suben de luminancia con la elevación, más el plano de diálogo. En claro, Surface, Elevated y Overlay son blancos y los separa el borde de 1px; en oscuro los separa la luminancia y el bisel."
    >
      <div className="co-ks-planes" aria-label="Planos anidados">
        {PLANES.reduceRight<ReactNode>(
          (inner, plane) => (
            <div className="co-ks-plane" style={{ background: `var(${plane.token})` }}>
              <span className="co-ks-plane__label">
                {plane.name}
                <code>{plane.token}</code>
              </span>
              {inner}
            </div>
          ),
          null,
        )}
      </div>

      <table className="co-ks-table">
        <thead>
          <tr>
            <th scope="col">Plano</th>
            <th scope="col">Token</th>
            <th scope="col">Valor</th>
            <th scope="col" className="co-ks-num">
              Primario
            </th>
            <th scope="col" className="co-ks-num">
              Secundario
            </th>
            <th scope="col" className="co-ks-num">
              Atenuado
            </th>
          </tr>
        </thead>
        <tbody>
          {PLANES.map((p) => (
            <tr key={p.token}>
              <td data-label="Plano">
                <span className="co-ks-swatch" style={{ background: `var(${p.token})` }} aria-hidden />
                {p.name}
                <span className="co-ks-meta"> · {p.use}</span>
              </td>
              <td data-label="Token">
                <code>{p.token}</code>
              </td>
              <td data-label="Valor" className="co-ks-mono">
                {describeColor(vars[p.token] ?? '')}
              </td>
              {INKS.map((ink) => (
                <td key={ink} data-label={INK_LABEL[ink]} className="co-ks-num">
                  {contrast(ink, p.token)}
                </td>
              ))}
            </tr>
          ))}
          <tr>
            <td data-label="Plano">
              <span className="co-ks-swatch" style={{ background: 'var(--co-bg-inverse)' }} aria-hidden />
              Inverse
              <span className="co-ks-meta"> · Tooltips y barras invertidas</span>
            </td>
            <td data-label="Token">
              <code>--co-bg-inverse</code>
            </td>
            <td data-label="Valor" className="co-ks-mono">
              {describeColor(vars['--co-bg-inverse'] ?? '')}
            </td>
            <td data-label="Texto inverso" className="co-ks-num" colSpan={3}>
              {contrast('--co-fg-inverse', '--co-bg-inverse')} con <code>--co-fg-inverse</code>
            </td>
          </tr>
        </tbody>
      </table>
    </Section>
  );
}

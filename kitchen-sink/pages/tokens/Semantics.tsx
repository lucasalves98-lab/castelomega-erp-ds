import { CheckCircleIcon, InfoIcon, LinkSimpleIcon, WarningIcon, XCircleIcon, EnvelopeSimpleIcon, PhoneIcon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { contrastRatio, deltaE, parseColor } from '@ds';
import { fmtDelta, fmtRatio } from '../../lib/format';
import { useCssVars } from '../../lib/useCssVars';
import { Section } from '../../ui/Section';

interface Role {
  role: 'success' | 'warning' | 'danger' | 'info';
  name: string;
  verb: string;
  icon: ReactNode;
}

const ROLES: readonly Role[] = [
  { role: 'success', name: 'Success', verb: 'Reparado', icon: <CheckCircleIcon size={14} weight="fill" aria-hidden /> },
  { role: 'warning', name: 'Warning', verb: 'Pendiente de cliente', icon: <WarningIcon size={14} weight="fill" aria-hidden /> },
  { role: 'danger', name: 'Danger', verb: 'Rechazar presupuesto', icon: <XCircleIcon size={14} weight="fill" aria-hidden /> },
  { role: 'info', name: 'Info', verb: 'En diagnóstico', icon: <InfoIcon size={14} weight="fill" aria-hidden /> },
];

export function Semantics({ revision }: { revision: string }) {
  const tokens = ROLES.flatMap((r) => [`--co-${r.role}-fg`]);
  const vars = useCssVars([...tokens, '--co-bg-surface', '--co-brand', '--co-danger-fg', '--co-fg-link'], revision);
  const parsed = (t: string) => parseColor(vars[t] ?? '');
  const surface = parsed('--co-bg-surface');
  const brand = parsed('--co-brand');
  const danger = parsed('--co-danger-fg');
  const link = parsed('--co-fg-link');

  return (
    <>
      <Section
        id="semanticos"
        title="Estados semánticos"
        icon={<CheckCircleIcon size={15} />}
        intro="Cada estado lleva icono y verbo: el color nunca va solo. Fondos y bordes son el mismo tono que el texto con alfa, así que las alertas no saturan."
      >
        <div className="co-ks-grid co-ks-grid--4">
          {ROLES.map((r) => {
            const fg = parsed(`--co-${r.role}-fg`);
            return (
              <div key={r.role} className="co-ks-state">
                <span className={`co-ks-badge co-ks-badge--${r.role}`}>
                  {r.icon}
                  {r.verb}
                </span>
                <div className={`co-ks-alert co-ks-alert--${r.role}`} role="note">
                  {r.icon}
                  <span>
                    <strong>{r.name}.</strong> Texto <code>--co-{r.role}-fg</code> sobre <code>-bg</code> con borde <code>-border</code>.
                  </span>
                </div>
                <dl className="co-ks-kv">
                  <dt>Contraste del texto sobre Surface</dt>
                  <dd className="co-ks-num">{fg && surface ? fmtRatio(contrastRatio(fg.rgb, surface.rgb)) : '—'}</dd>
                </dl>
              </div>
            );
          })}
        </div>

        <div className="co-ks-compare">
          <div className="co-ks-compare__item">
            <span className="co-ks-swatch co-ks-swatch--lg" style={{ background: 'var(--co-brand)' }} aria-hidden />
            <div>
              <strong>Brand · H 25°</strong>
              <p className="co-ks-meta">Isotipo, un CTA, indicadores de 2px y foco.</p>
            </div>
          </div>
          <div className="co-ks-compare__item">
            <span className="co-ks-swatch co-ks-swatch--lg" style={{ background: 'var(--co-danger-fg)' }} aria-hidden />
            <div>
              <strong>Danger · H 18°</strong>
              <p className="co-ks-meta">Errores y bloqueos, siempre con icono y verbo.</p>
            </div>
          </div>
          <p className="co-ks-compare__delta">
            <span className="co-ks-meta">Separación brand ↔ danger</span>
            <span className="co-ks-num co-ks-strong">ΔE {brand && danger ? fmtDelta(deltaE(brand.rgb, danger.rgb)) : '—'}</span>
          </p>
        </div>
      </Section>

      <Section
        id="enlaces"
        title="Enlaces en azul acero"
        icon={<LinkSimpleIcon size={15} />}
        aside={
          <span className="co-ks-meta co-ks-num">
            {link && surface ? `${fmtRatio(contrastRatio(link.rgb, surface.rgb))} sobre Surface` : ''}
          </span>
        }
        intro="Códigos clicables, teléfonos y emails usan --co-fg-link. El rojo queda fuera de los enlaces: --brand-text de v1 ya apunta aquí."
      >
        <ul className="co-ks-links">
          <li>
            <span className="co-ks-meta">Expediente</span>
            <a className="co-ks-code" href="#enlaces">
              RMA-2026-0166
            </a>
          </li>
          <li>
            <span className="co-ks-meta">Pedido de compra</span>
            <a className="co-ks-code" href="#enlaces">
              PC-2026-01842
            </a>
          </li>
          <li>
            <span className="co-ks-meta">Teléfono</span>
            <a href="tel:+34910000000">
              <PhoneIcon size={14} aria-hidden /> +34 910 000 000
            </a>
          </li>
          <li>
            <span className="co-ks-meta">Email</span>
            <a href="mailto:sat@castelomega.example">
              <EnvelopeSimpleIcon size={14} aria-hidden /> sat@castelomega.example
            </a>
          </li>
        </ul>
      </Section>
    </>
  );
}

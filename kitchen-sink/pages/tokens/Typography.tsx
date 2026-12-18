import { TextAaIcon } from '@phosphor-icons/react';
import { Section } from '../../ui/Section';

const SCALE = [
  { token: '--co-text-page-title', role: 'page-title', spec: '20/26 · 600 · Chakra Petch', sample: 'Expediente RMA-2026-0166' },
  { token: '--co-text-kpi', role: 'kpi', spec: '24/28 · 600 · Chakra Petch', sample: '1 284,50 €' },
  { token: '--co-text-section-title', role: 'section-title', spec: '14/20 · 600 · Inter', sample: 'Partidas del presupuesto' },
  { token: '--co-text-body', role: 'body', spec: '13.5/20 · 400 · Inter', sample: 'El cliente confirma la recogida el lunes a primera hora.' },
  { token: '--co-text-body-strong', role: 'body (500)', spec: '13.5/20 · 500 · Inter', sample: 'Diagnóstico: IGBT de la etapa de potencia en cortocircuito.' },
  { token: '--co-text-table', role: 'table', spec: '13/18 · 400 · Inter', sample: 'Talleres Norte S.L. · 14 líneas · 3 pendientes' },
  { token: '--co-text-control', role: 'control', spec: '13/18 · 500 · Inter', sample: 'Registrar diagnóstico' },
  { token: '--co-text-micro-label', role: 'micro-label', spec: '11/14 · 600 · Inter', sample: 'Ubicación' },
  { token: '--co-text-mono', role: 'mono', spec: '12.5/18 · 400 · JetBrains Mono', sample: 'SN 6SL3210-1KE21-3UF1 · A-03-12-B' },
] as const;

const AMOUNTS = ['1 284,50', '97,00', '12 040,75', '311,11', '8,90'];

export function Typography() {
  return (
    <Section
      id="tipografia"
      title="Escala tipográfica ERP"
      icon={<TextAaIcon size={15} />}
      intro="Chakra Petch solo para códigos, KPIs e identidad; Inter para toda la UI; JetBrains Mono para series, referencias, ubicaciones e importes. Toda cifra en numerales tabulares."
    >
      <table className="co-ks-table co-ks-type">
        <thead>
          <tr>
            <th scope="col">Rol</th>
            <th scope="col">Muestra</th>
            <th scope="col">Especificación</th>
          </tr>
        </thead>
        <tbody>
          {SCALE.map((s) => (
            <tr key={s.token}>
              <td data-label="Rol">
                <code>{s.token}</code>
              </td>
              <td data-label="Muestra">
                <span style={{ font: `var(${s.token})` }} className={s.role === 'micro-label' ? 'co-ks-uppercase' : undefined}>
                  {s.sample}
                </span>
              </td>
              <td data-label="Especificación" className="co-ks-meta">
                {s.spec}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="co-ks-grid co-ks-grid--3">
        <div className="co-ks-figures">
          <span className="co-ks-field__label">Importes · JetBrains Mono tabular</span>
          {AMOUNTS.map((a) => (
            <span key={a} className="co-ks-mono co-ks-figures__row">
              {a} €
            </span>
          ))}
        </div>
        <div className="co-ks-figures">
          <span className="co-ks-field__label">Cantidades · Inter tabular</span>
          {AMOUNTS.map((a) => (
            <span key={a} className="co-ks-figures__row">
              {a}
            </span>
          ))}
        </div>
        <div className="co-ks-figures">
          <span className="co-ks-field__label">Códigos · Chakra Petch</span>
          {['RMA-2026-0166', 'RMA-2026-0171', 'PC-2026-01842', 'OT-77310', 'ALB-2026-0907'].map((c) => (
            <span key={c} className="co-ks-code co-ks-figures__row">
              {c}
            </span>
          ))}
        </div>
      </div>
    </Section>
  );
}

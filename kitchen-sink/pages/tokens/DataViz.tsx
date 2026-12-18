import { ChartBarIcon } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import {
  CVD_KINDS,
  CVD_LABEL,
  DATA_HIGHLIGHT,
  DATA_MUTED,
  DATA_SERIES,
  DATA_SERIES_LABEL,
  DATA_VIZ_THRESHOLDS as T,
  contrastRatio,
  parseColor,
  simulateCvd,
  toHex,
  worstPair,
  type CvdKind,
  type LinearRGB,
} from '@ds';
import { describeColor, fmtDelta, fmtRatio } from '../../lib/format';
import { useCssVars } from '../../lib/useCssVars';
import { Section } from '../../ui/Section';
import { Verdict } from '../../ui/Verdict';

/** Datos de ejemplo (no reales): expedientes abiertos por módulo. */
const SAMPLE = [
  { label: 'SAT Electrónica', value: 128 },
  { label: 'SAT Motores', value: 94 },
  { label: 'WMS', value: 61 },
  { label: 'Compras', value: 47 },
  { label: 'Campo', value: 33 },
] as const;

const ALL_TOKENS = [...DATA_SERIES, DATA_MUTED, DATA_HIGHLIGHT] as const;
const SHORT: Record<string, string> = {
  '--co-data-1': '1',
  '--co-data-2': '2',
  '--co-data-3': '3',
  '--co-data-4': '4',
  '--co-data-5': '5',
  [DATA_MUTED]: 'muted',
  [DATA_HIGHLIGHT]: 'highlight',
};

interface Swatch {
  name: string;
  rgb: LinearRGB;
}

function BarList({ colors, highlightIndex }: { colors: readonly string[]; highlightIndex?: number }) {
  const max = Math.max(...SAMPLE.map((d) => d.value));
  return (
    <ul className="co-ks-bars">
      {SAMPLE.map((d, i) => {
        const fill = highlightIndex === undefined ? colors[i] : i === highlightIndex ? 'var(--co-data-highlight)' : 'var(--co-data-muted)';
        return (
          <li key={d.label} className="co-ks-bars__row" title={`${d.label}: ${d.value} expedientes`}>
            <span className="co-ks-bars__label">{d.label}</span>
            <span className="co-ks-bars__track">
              <span className="co-ks-bars__bar" style={{ width: `${(d.value / max) * 100}%`, background: fill }} />
            </span>
            <span className="co-ks-bars__value co-ks-num">{d.value}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function DataViz({ revision }: { revision: string }) {
  const vars = useCssVars([...ALL_TOKENS, '--co-bg-surface'], revision);
  const [highlight, setHighlight] = useState(false);

  const analysis = useMemo(() => {
    const surface = parseColor(vars['--co-bg-surface'] ?? '');
    const palette: Swatch[] = ALL_TOKENS.flatMap((name) => {
      const c = parseColor(vars[name] ?? '');
      return c ? [{ name, rgb: c.rgb }] : [];
    });
    if (!surface || palette.length !== ALL_TOKENS.length) return null;
    const contrast = Object.fromEntries(palette.map((s) => [s.name, contrastRatio(s.rgb, surface.rgb)]));
    const normal = worstPair(palette);
    const cvd = Object.fromEntries(CVD_KINDS.map((k) => [k, worstPair(palette, k)])) as Record<CvdKind, ReturnType<typeof worstPair>>;
    return { palette, surface, contrast, normal, cvd };
  }, [vars]);

  const allOk =
    !!analysis &&
    analysis.normal.deltaE >= T.normalMinDeltaE &&
    CVD_KINDS.every((k) => analysis.cvd[k].deltaE >= T.cvdMinDeltaE) &&
    [...DATA_SERIES, DATA_MUTED].every((t) => (analysis.contrast[t] ?? 0) >= T.minContrast);

  return (
    <Section
      id="dataviz"
      title="Data Viz CVD-safe"
      icon={<ChartBarIcon size={15} />}
      aside={<Verdict ok={allOk}>{allOk ? 'Validada en este tema' : 'Revisar paleta'}</Verdict>}
      intro="Cinco series en orden fijo, un neutro de contexto y el rojo de marca reservado a un único destacado. Los valores se leen en vivo del tema activo y se validan con la misma función que el test de Vitest."
    >
      <ul className="co-ks-series">
        {ALL_TOKENS.map((t) => (
          <li key={t} className="co-ks-series__item">
            <span className="co-ks-swatch co-ks-swatch--lg" style={{ background: `var(${t})` }} aria-hidden />
            <span className="co-ks-series__text">
              <strong>
                {t in DATA_SERIES_LABEL ? DATA_SERIES_LABEL[t as keyof typeof DATA_SERIES_LABEL] : t === DATA_MUTED ? 'Contexto / Otros' : 'Destacado (= brand)'}
              </strong>
              <code>{t}</code>
              <span className="co-ks-meta co-ks-mono">{describeColor(vars[t] ?? '')}</span>
              <span className="co-ks-meta co-ks-num">
                {analysis ? `${fmtRatio(analysis.contrast[t] ?? 0)} sobre Surface` : ''}
              </span>
            </span>
          </li>
        ))}
      </ul>

      <div className="co-ks-split">
        <figure className="co-ks-figure">
          <figcaption>
            <span className="co-ks-strong">Expedientes abiertos por módulo</span>
            <span className="co-ks-meta"> · datos de ejemplo</span>
          </figcaption>
          <BarList colors={DATA_SERIES.map((t) => `var(${t})`)} {...(highlight ? { highlightIndex: 0 } : {})} />
          <label className="co-ks-check">
            <input type="checkbox" checked={highlight} onChange={(e) => setHighlight(e.target.checked)} />
            Destacar SAT Electrónica (el resto pasa a muted)
          </label>
        </figure>

        <table className="co-ks-table co-ks-table--compact">
          <caption className="co-ks-sr">Comprobaciones de la paleta en el tema activo</caption>
          <thead>
            <tr>
              <th scope="col">Comprobación (todos los pares)</th>
              <th scope="col">Peor par</th>
              <th scope="col" className="co-ks-num">
                ΔE
              </th>
              <th scope="col">Resultado</th>
            </tr>
          </thead>
          <tbody>
            {analysis
              ? [
                  { kind: 'normal' as const, pair: analysis.normal, min: T.normalMinDeltaE },
                  ...CVD_KINDS.map((k) => ({ kind: k, pair: analysis.cvd[k], min: T.cvdMinDeltaE })),
                ].map(({ kind, pair, min }) => (
                  <tr key={kind}>
                    <td data-label="Comprobación">
                      {CVD_LABEL[kind]} <span className="co-ks-meta">≥ {min}</span>
                    </td>
                    <td data-label="Peor par" className="co-ks-mono">
                      {SHORT[pair.a]} ↔ {SHORT[pair.b]}
                    </td>
                    <td data-label="ΔE" className="co-ks-num">
                      {fmtDelta(pair.deltaE)}
                    </td>
                    <td data-label="Resultado">
                      <Verdict ok={pair.deltaE >= min} />
                    </td>
                  </tr>
                ))
              : null}
          </tbody>
        </table>
      </div>

      <div className="co-ks-cvd" role="list" aria-label="Vista comparativa de visión cromática">
        {(['normal', ...CVD_KINDS] as const).map((kind) => (
          <figure key={kind} className="co-ks-cvd__panel" role="listitem">
            <figcaption className="co-ks-strong">{CVD_LABEL[kind]}</figcaption>
            <div className="co-ks-cvd__strip">
              {analysis?.palette.map((s) => (
                <span
                  key={s.name}
                  className="co-ks-cvd__chip"
                  style={{ background: kind === 'normal' ? `var(${s.name})` : toHex(simulateCvd(s.rgb, kind)) }}
                  title={`${s.name} · ${CVD_LABEL[kind]}`}
                >
                  <span className="co-ks-cvd__tag">{SHORT[s.name]}</span>
                </span>
              ))}
            </div>
            <div className="co-ks-cvd__bars" aria-hidden>
              {analysis?.palette.slice(0, 5).map((s, i) => (
                <span
                  key={s.name}
                  style={{
                    height: `${(SAMPLE[i]!.value / SAMPLE[0].value) * 100}%`,
                    background: kind === 'normal' ? `var(${s.name})` : toHex(simulateCvd(s.rgb, kind)),
                  }}
                />
              ))}
            </div>
          </figure>
        ))}
      </div>
    </Section>
  );
}

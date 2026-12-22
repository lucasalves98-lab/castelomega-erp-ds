import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { useEffect, useRef, useState, type HTMLAttributes, type ReactNode, type SVGAttributes } from 'react';
import { cx } from '../_shared/utils';
import { SegmentedControl } from '../SegmentedControl/SegmentedControl';
import { Table, type TableColumn } from '../Table/Table';

/* ---------- utilidades ---------- */

/** Número es-ES: punto de millares, coma decimal y signo menos tipográfico. 1.284 · 7,4 · −3 */
export function formatNumber(value: number | null | undefined, decimals = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const [i = '0', f] = Math.abs(value).toFixed(decimals).split('.');
  return (value < 0 ? '−' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (f ? `,${f}` : '');
}

const withUnit = (txt: string, unit?: string) => (unit ? `${txt} ${unit}` : txt);

/** Orden categórico fijo, nunca cíclico: `--co-data-1…5`, después `--co-data-muted` («Otros»). */
export function seriesColor(index: number): string {
  return index < 5 ? `var(--co-data-${index + 1})` : 'var(--co-data-muted)';
}

function niceScale(min: number, max: number, ticks = 4) {
  const span = Math.max(max - min, 1e-9);
  const raw = span / ticks;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const out: number[] = [];
  for (let t = lo; t <= hi + step / 2; t += step) out.push(+t.toFixed(10));
  return { lo, hi: hi === lo ? lo + step : hi, ticks: out, dec: step < 1 ? (step < 0.1 ? 2 : 1) : 0 };
}

function useWidth(fallback = 640) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const set = () => setW(Math.max(200, Math.round(el.clientWidth || el.getBoundingClientRect().width || fallback)));
    set();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fallback]);
  return [ref, w] as const;
}

/* ---------- tipos ---------- */

export interface ChartSeries {
  name: string;
  values: number[];
}

export interface LegendItem {
  name: string;
  /** Color CSS; por defecto el orden fijo `--co-data-n`. */
  color?: string | undefined;
}

/* ---------- Legend ---------- */

/** Legend · muestras cuadradas + nombres en texto (no en el color de la serie). Siempre con 2+ series. */
export function Legend({ items = [], className }: { items: LegendItem[]; className?: string | undefined }) {
  return (
    <ul className={cx('co-legend', className)}>
      {items.map((it, i) => (
        <li key={it.name}>
          <i style={{ background: it.color ?? seriesColor(i) }} aria-hidden="true" />
          {it.name}
        </li>
      ))}
    </ul>
  );
}

/* ---------- ChartFrame ---------- */

export interface ChartFrameProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: ReactNode | undefined;
  subtitle?: ReactNode | undefined;
  legend?: LegendItem[] | null | undefined;
  /** Fuente y base, p. ej. «Fuente: ERP · 412 expedientes · últimos 90 días». */
  note?: ReactNode | undefined;
  /** Vista de tabla tras el conmutador Gráfico/Tabla (filas con `_k` único). */
  table?: { columns: TableColumn[]; rows: any[]; rowKey?: string | undefined } | undefined;
  actions?: ReactNode | undefined;
}

/** ChartFrame · título, leyenda, gráfico, nota de base/fuente y conmutador Gráfico/Tabla. */
export function ChartFrame({ title, subtitle, legend, note, table, actions, className, children, ...rest }: ChartFrameProps) {
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const asTable = view === 'table' && Boolean(table);
  return (
    <figure className={cx('co-chart', className)} {...rest}>
      {title || table || actions ? (
        <figcaption className="co-chart__head">
          <div className="co-chart__titles">
            {title ? <span className="co-chart__title">{title}</span> : null}
            {subtitle ? <span className="co-chart__sub">{subtitle}</span> : null}
          </div>
          <div className="co-chart__actions">
            {actions}
            {table ? (
              <SegmentedControl
                size="sm"
                label="Vista del gráfico"
                value={view}
                onChange={setView}
                iconOnly
                options={[
                  { value: 'chart', label: 'Gráfico', icon: 'chart-column' },
                  { value: 'table', label: 'Tabla', icon: 'table' },
                ]}
              />
            ) : null}
          </div>
        </figcaption>
      ) : null}
      {legend && legend.length > 1 && !asTable ? <Legend items={legend} /> : null}
      <div className="co-chart__body">
        {asTable && table ? <Table dense columns={table.columns} rows={table.rows} rowKey={table.rowKey ?? '_k'} /> : children}
      </div>
      {note ? <p className="co-chart__note">{note}</p> : null}
    </figure>
  );
}

/* ---------- Tooltip de gráfico (Base UI, portaled) ---------- */

interface TipRow {
  name: string;
  value: number | undefined;
  color: string;
}

type Anchor = Element | { getBoundingClientRect: () => DOMRect };

function ChartTip({ anchor, title, rows, unit, decimals }: { anchor: Anchor | null; title: string; rows: TipRow[]; unit?: string | undefined; decimals: number }) {
  return (
    <BaseTooltip.Root open={anchor !== null}>
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner anchor={anchor} side="top" sideOffset={8} className="co-tooltip-positioner">
          <BaseTooltip.Popup className="co-tooltip co-chart__tip">
            <span className="co-chart__tip-title">{title}</span>
            {rows.map((r) => (
              <span key={r.name} className="co-chart__tip-row">
                <i style={{ background: r.color }} aria-hidden="true" />
                {rows.length > 1 ? <span className="co-chart__tip-name">{r.name}</span> : null}
                <b>{withUnit(formatNumber(r.value, decimals), unit)}</b>
              </span>
            ))}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}

function normalize(data: BarChartProps['data'], categories?: string[], series?: ChartSeries[], name?: string) {
  if (data) return { cats: data.map((d) => d.label), sers: [{ name: name ?? 'Valor', values: data.map((d) => d.value) }] };
  return { cats: categories ?? [], sers: series ?? [] };
}

function tableFor(cats: string[], sers: ChartSeries[], unit: string | undefined, decimals: number, first = 'Categoría') {
  return {
    columns: [{ key: '_c', header: first } as TableColumn].concat(
      sers.map((s, i) => ({ key: `s${i}`, header: unit ? `${s.name} (${unit})` : s.name, align: 'right' as const })),
    ),
    rows: cats.map((c, ci) => sers.reduce<Record<string, string>>((row, s, si) => ({ ...row, [`s${si}`]: formatNumber(s.values[ci], decimals) }), { _k: String(c), _c: c })),
  };
}

const titleText = (t: ReactNode, fallback: string) => (typeof t === 'string' ? t : fallback);

/** Hueco del eje Y según su marca más larga: «15.000» no cabe en lo que ocupa «50». */
const axisWidth = (sc: { ticks: number[]; dec: number }): number => Math.max(44, 16 + 7 * Math.max(...sc.ticks.map((t) => formatNumber(t, sc.dec).length)));

/* ---------- BarChart ---------- */

export interface BarChartProps extends Omit<ChartFrameProps, 'legend' | 'table'> {
  /** Una serie. */
  data?: Array<{ label: string; value: number }> | undefined;
  /** Agrupado: categorías + hasta 5 series. */
  categories?: string[] | undefined;
  series?: ChartSeries[] | undefined;
  orientation?: 'vertical' | 'horizontal' | undefined;
  /** Etiqueta destacada en `--co-data-highlight`; el resto pasa a `--co-data-muted` (una serie). */
  highlight?: string | undefined;
  unit?: string | undefined;
  decimals?: number | undefined;
  /** Alto del área en px (vertical). Por defecto 240. */
  height?: number | undefined;
  labels?: 'highlight' | 'all' | 'none' | undefined;
  /** Columna de etiquetas en px (horizontal). Por defecto 150. */
  labelWidth?: number | undefined;
}

/** BarChart · barras sobre base cero; vertical (tiempo, ≤ 12 categorías) u horizontal (rankings). */
export function BarChart({
  data, categories, series, orientation = 'vertical', highlight, unit, decimals = 0, height = 240, labels, labelWidth = 150,
  title, subtitle, note, className, ...rest
}: BarChartProps) {
  const [ref, W] = useWidth();
  const [hover, setHover] = useState<{ i: number; el: Element } | null>(null);
  const { cats, sers } = normalize(data, categories, series, typeof title === 'string' ? title : undefined);
  const k = sers.length;
  const all = sers.flatMap((s) => s.values);
  const sc = niceScale(Math.min(0, ...all), Math.max(0, ...all));
  const showLabels = labels ?? (orientation === 'horizontal' ? 'all' : 'highlight');
  const colorOf = (si: number, ci: number) =>
    k === 1 && highlight !== undefined ? (cats[ci] === highlight ? 'var(--co-data-highlight)' : 'var(--co-data-muted)') : seriesColor(si);
  const wantLabel = (ci: number) => showLabels === 'all' || (showLabels === 'highlight' && cats[ci] === highlight);
  const hitProps = (ci: number) => ({
    className: 'co-chart__hit',
    tabIndex: 0,
    role: 'img' as const,
    'aria-label': `${cats[ci]}: ${sers.map((s) => `${k > 1 ? `${s.name} ` : ''}${withUnit(formatNumber(s.values[ci], decimals), unit)}`).join(', ')}`,
    onMouseEnter: (e: { currentTarget: Element }) => setHover({ i: ci, el: e.currentTarget }),
    onFocus: (e: { currentTarget: Element }) => setHover({ i: ci, el: e.currentTarget }),
    onMouseLeave: () => setHover(null),
    onBlur: () => setHover(null),
  });
  let svg: ReactNode;

  if (orientation === 'horizontal') {
    const lw = Math.min(labelWidth, Math.round(W * 0.42));
    const barH = k === 1 ? 18 : 12;
    const rowH = k * barH + (k - 1) * 2 + 14;
    const padR = 64;
    const H = cats.length * rowH + 8;
    const plotW = Math.max(40, W - lw - padR);
    const xs = (v: number) => lw + ((v - sc.lo) / (sc.hi - sc.lo)) * plotW;
    svg = (
      <svg width={W} height={H} className="co-chart__svg" role="group" aria-label={titleText(title, 'Gráfico de barras')}>
        {sc.ticks.map((t) => (
          <line key={t} className="co-chart__grid" x1={xs(t)} x2={xs(t)} y1={0} y2={H - 8} />
        ))}
        <line className="co-chart__base" x1={xs(0)} x2={xs(0)} y1={0} y2={H - 8} />
        {cats.map((c, ci) => {
          const y0 = ci * rowH + 8;
          return (
            <g key={c}>
              <text className="co-chart__cat" x={lw - 10} y={y0 + (k * barH + (k - 1) * 2) / 2} dominantBaseline="middle" textAnchor="end">
                {c}
              </text>
              {sers.map((s, si) => {
                const v = s.values[ci] ?? 0;
                const y = y0 + si * (barH + 2);
                return (
                  <g key={s.name}>
                    <rect x={xs(Math.min(0, v))} y={y} width={Math.max(Math.abs(xs(v) - xs(0)), 1)} height={barH} rx={1.5} style={{ fill: colorOf(si, ci) }} />
                    {wantLabel(ci) ? (
                      <text className="co-chart__val" x={xs(Math.max(0, v)) + 6} y={y + barH / 2} dominantBaseline="middle">
                        {withUnit(formatNumber(v, decimals), unit)}
                      </text>
                    ) : null}
                  </g>
                );
              })}
              <rect x={0} y={ci * rowH + 4} width={W} height={rowH} {...hitProps(ci)} />
            </g>
          );
        })}
      </svg>
    );
  } else {
    const padL = axisWidth(sc);
    const padR = 8;
    const padT = 20;
    const padB = 30;
    const H = height;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const band = plotW / Math.max(cats.length, 1);
    const groupW = Math.min(band * 0.64, k * 36);
    const barW = (groupW - 2 * (k - 1)) / Math.max(k, 1);
    const ys = (v: number) => padT + plotH - ((v - sc.lo) / (sc.hi - sc.lo)) * plotH;
    const every = band < 44 ? Math.ceil(44 / band) : 1;
    svg = (
      <svg width={W} height={H} className="co-chart__svg" role="group" aria-label={titleText(title, 'Gráfico de columnas')}>
        {sc.ticks.map((t) => (
          <g key={t}>
            <line className="co-chart__grid" x1={padL} x2={W - padR} y1={ys(t)} y2={ys(t)} />
            <text className="co-chart__tick" x={padL - 8} y={ys(t)} dominantBaseline="middle" textAnchor="end">
              {formatNumber(t, sc.dec)}
            </text>
          </g>
        ))}
        {cats.map((c, ci) => {
          const gx = padL + ci * band + (band - groupW) / 2;
          return (
            <g key={c}>
              {sers.map((s, si) => {
                const v = s.values[ci] ?? 0;
                const x = gx + si * (barW + 2);
                const y = ys(Math.max(0, v));
                return (
                  <g key={s.name}>
                    <rect x={x} y={y} width={barW} height={Math.max(Math.abs(ys(v) - ys(0)), 1)} rx={1.5} style={{ fill: colorOf(si, ci) }} />
                    {wantLabel(ci) ? (
                      <text className="co-chart__val" x={x + barW / 2} y={y - 6} textAnchor="middle">
                        {formatNumber(v, decimals)}
                      </text>
                    ) : null}
                  </g>
                );
              })}
              {ci % every === 0 ? (
                <text className="co-chart__cat" x={padL + ci * band + band / 2} y={H - 10} textAnchor="middle">
                  {c}
                </text>
              ) : null}
              <rect x={padL + ci * band} y={padT} width={band} height={plotH} {...hitProps(ci)} />
            </g>
          );
        })}
        <line className="co-chart__base" x1={padL} x2={W - padR} y1={ys(0)} y2={ys(0)} />
      </svg>
    );
  }

  return (
    <ChartFrame
      title={title}
      subtitle={subtitle}
      note={note}
      className={className}
      legend={k > 1 ? sers.map((s, i) => ({ name: s.name, color: seriesColor(i) })) : null}
      table={tableFor(cats, sers, unit, decimals)}
      {...rest}
    >
      <div ref={ref} className="co-chart__plot">
        {svg}
      </div>
      <ChartTip
        anchor={hover?.el ?? null}
        title={hover ? (cats[hover.i] ?? '') : ''}
        unit={unit}
        decimals={decimals}
        rows={hover ? sers.map((s, si) => ({ name: s.name, value: s.values[hover.i], color: colorOf(si, hover.i) })) : []}
      />
    </ChartFrame>
  );
}

/* ---------- LineChart ---------- */

export interface LineChartProps extends Omit<ChartFrameProps, 'legend' | 'table'> {
  labels: string[];
  series: ChartSeries[];
  /** Línea de referencia discontinua. */
  target?: { value: number; label?: string | undefined } | undefined;
  unit?: string | undefined;
  decimals?: number | undefined;
  height?: number | undefined;
  /** Inicio del eje Y; por defecto 0. */
  yMin?: number | undefined;
  /** Nombra cada línea en su extremo (2–4 series). Por defecto `true`. */
  endLabels?: boolean | undefined;
}

/** LineChart · evolución temporal; un solo eje Y; leyenda con 2+ series. */
export function LineChart({
  labels = [], series = [], target, unit, decimals = 0, height = 240, yMin, endLabels = true, title, subtitle, note, className, ...rest
}: LineChartProps) {
  const [ref, W] = useWidth();
  const svgRef = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const k = series.length;
  const showEnd = endLabels && k > 1 && k <= 4 && W > 420;
  const padR = showEnd ? 104 : 16;
  const padT = 16;
  const padB = 30;
  const H = height;
  const plotH = H - padT - padB;
  const vals = series.flatMap((s) => s.values).concat(target ? [target.value] : []);
  const sc = niceScale(yMin ?? Math.min(0, ...vals), Math.max(...vals));
  const padL = axisWidth(sc);
  const plotW = W - padL - padR;
  const n = labels.length;
  const xs = (i: number) => padL + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const ys = (v: number) => padT + plotH - ((v - sc.lo) / (sc.hi - sc.lo)) * plotH;
  const every = plotW / Math.max(n, 1) < 44 ? Math.ceil(44 / (plotW / Math.max(n, 1))) : 1;

  const ends = series.map((s, si) => ({ si, y: ys(s.values[n - 1] ?? 0) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i += 1) {
    const prev = ends[i - 1]!;
    const cur = ends[i]!;
    if (cur.y - prev.y < 16) cur.y = prev.y + 16;
  }

  const onMove = (e: { clientX: number; currentTarget: SVGSVGElement }) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) * (W / (r.width || W)) - padL;
    setHover(Math.max(0, Math.min(n - 1, Math.round((px / plotW) * (n - 1)))));
  };

  const anchor =
    hover !== null && svgRef.current
      ? {
          getBoundingClientRect: () => {
            const r = svgRef.current!.getBoundingClientRect();
            return new DOMRect(r.left + xs(hover), r.top + padT, 0, plotH);
          },
        }
      : null;

  return (
    <ChartFrame
      title={title}
      subtitle={subtitle}
      note={note}
      className={className}
      legend={k > 1 ? series.map((s, i) => ({ name: s.name, color: seriesColor(i) })) : null}
      table={tableFor(labels, series, unit, decimals, 'Periodo')}
      {...rest}
    >
      <div ref={ref} className="co-chart__plot">
        <svg
          ref={svgRef}
          width={W}
          height={H}
          className="co-chart__svg"
          role="img"
          aria-label={titleText(title, 'Gráfico de líneas')}
          tabIndex={0}
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
          onBlur={() => setHover(null)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') setHover((h) => Math.min(n - 1, (h ?? -1) + 1));
            if (e.key === 'ArrowLeft') setHover((h) => Math.max(0, (h ?? n) - 1));
          }}
        >
          {sc.ticks.map((t) => (
            <g key={t}>
              <line className="co-chart__grid" x1={padL} x2={padL + plotW} y1={ys(t)} y2={ys(t)} />
              <text className="co-chart__tick" x={padL - 8} y={ys(t)} dominantBaseline="middle" textAnchor="end">
                {formatNumber(t, sc.dec)}
              </text>
            </g>
          ))}
          {labels.map((l, i) =>
            i % every === 0 || i === n - 1 ? (
              <text key={l} className="co-chart__cat" x={xs(i)} y={H - 10} textAnchor="middle">
                {l}
              </text>
            ) : null,
          )}
          {target ? (
            <g className="co-chart__target">
              <line x1={padL} x2={padL + plotW} y1={ys(target.value)} y2={ys(target.value)} />
              <text x={padL + 4} y={ys(target.value) - 6}>
                {target.label ?? `Objetivo ${withUnit(formatNumber(target.value, decimals), unit)}`}
              </text>
            </g>
          ) : null}
          {series.map((s, si) => (
            <path
              key={s.name}
              className="co-chart__line"
              style={{ stroke: seriesColor(si) }}
              d={s.values.map((v, i) => `${i ? 'L' : 'M'}${xs(i).toFixed(1)},${ys(v).toFixed(1)}`).join('')}
            />
          ))}
          {series.map((s, si) => (
            <circle key={s.name} className="co-chart__dot" cx={xs(n - 1)} cy={ys(s.values[n - 1] ?? 0)} r={3.5} style={{ fill: seriesColor(si) }} />
          ))}
          {showEnd
            ? ends.map(({ si, y }) => (
                <text key={si} className="co-chart__end" x={padL + plotW + 10} y={y} dominantBaseline="middle">
                  {series[si]?.name}
                </text>
              ))
            : null}
          {hover !== null ? (
            <g>
              <line className="co-chart__cross" x1={xs(hover)} x2={xs(hover)} y1={padT} y2={padT + plotH} />
              {series.map((s, si) => (
                <circle key={s.name} className="co-chart__dot" cx={xs(hover)} cy={ys(s.values[hover] ?? 0)} r={4.5} style={{ fill: seriesColor(si) }} />
              ))}
            </g>
          ) : null}
          <rect className="co-chart__hit" x={padL} y={padT} width={Math.max(plotW, 0)} height={Math.max(plotH, 0)} />
        </svg>
      </div>
      <ChartTip
        anchor={anchor}
        title={hover !== null ? (labels[hover] ?? '') : ''}
        unit={unit}
        decimals={decimals}
        rows={hover !== null ? series.map((s, si) => ({ name: s.name, value: s.values[hover], color: seriesColor(si) })) : []}
      />
    </ChartFrame>
  );
}

/* ---------- Sparkline ---------- */

export interface SparklineProps extends Omit<SVGAttributes<SVGSVGElement>, 'values'> {
  values: number[];
  width?: number | undefined;
  height?: number | undefined;
  label?: string | undefined;
}

/** Sparkline · tendencia en línea para un Stat o una celda: trazo neutro, último punto en `--co-data-1`. */
export function Sparkline({ values = [], width = 96, height = 28, label, className, ...rest }: SparklineProps) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (i: number) => 3 + (i / (values.length - 1)) * (width - 6);
  const y = (v: number) => 3 + (height - 6) - ((v - min) / span) * (height - 6);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const last = values.length - 1;
  return (
    <svg
      width={width}
      height={height}
      className={cx('co-spark', className)}
      role="img"
      aria-label={label ?? `Tendencia: de ${formatNumber(values[0], 1)} a ${formatNumber(values[last], 1)}`}
      {...rest}
    >
      <path d={d} />
      <circle cx={x(last)} cy={y(values[last] ?? 0)} r={2.5} />
    </svg>
  );
}

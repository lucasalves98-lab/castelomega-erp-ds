import { useId, useState } from 'react';
import {
  Alert, Badge, Button, Card, Checkbox, Dialog, Drawer, Icon, IconButton, Input, Logo, Select, Stat, Table, formatNumber, useToast,
  type IconName, type TableColumn,
} from '@ds';
import { CASES, PRICE_ANCHOR, anchorFor, type CaseRecord } from './demo/caseData';
import { NumCell } from './demo/NumCell';
import { RULES, applyRecommended, computeEconomics, itemsNet, lineMargin, passesGate, recommendPrice, type LineKind, type QuoteLine } from './demo/quoteEngine';

const eur = (n: number) => `${formatNumber(n, 2)} €`;
const pct = (n: number) => `${formatNumber(n * 100, 1)} %`;

const NEW_LINE: Record<Exclude<LineKind, 'servicio'>, Omit<QuoteLine, 'id'>> = {
  material: { code: 'MAT', kind: 'material', description: 'Material de taller', quantity: 1, unitCost: 25, unitPrice: 48 },
  mano_obra: { code: 'MO-01', kind: 'mano_obra', description: 'Mano de obra adicional (1 h)', quantity: 1, unitCost: RULES.hourlyRate, unitPrice: 110 },
  portes: { code: '56', kind: 'portes', description: 'Portes peninsulares 24 h', quantity: 1, unitCost: 22, unitPrice: 35 },
};

/** Los 4 factores del precio, relativos al histórico `anchor` de la referencia. */
const factors = (anchor: number): { icon: IconName; title: string; effect: string; text: string }[] => [
  { icon: 'handshake', title: 'Estándar cliente', effect: `${formatNumber((anchor * 1040) / PRICE_ANCHOR, 0)} €`, text: 'P75 de sus reparaciones aceptadas en 12 meses.' },
  { icon: 'package', title: 'Escasez / Stock', effect: '+5 %', text: 'Sin unidad propia. Una rehabilitada en la UE a 4 días.' },
  { icon: 'globe', title: 'Mercado fiable', effect: `${formatNumber((anchor * 1264.5) / PRICE_ANCHOR, 2)} €`, text: 'Techo: sustituto comparable con envío incluido.' },
  { icon: 'timer', title: 'SLA / Urgencia', effect: '+5 %', text: 'Máquina parada con compromiso de 4 días hábiles.' },
];

interface DemoQuotePricingProps {
  record?: CaseRecord;
  /** `false` si el expediente está en una pestaña oculta: aparca sus capas flotantes. */
  active?: boolean;
  onIssued?: () => void;
}

/**
 * Editor de presupuesto con Economía en vivo y Pricing AI. Lo gobierna el
 * ancho de su contenedor (@container ≥ 1040px): vale igual como página propia
 * que dentro de la pestaña «Presupuesto» de la Consola 360°.
 */
export function DemoQuotePricing({ record = CASES[0]!, active = true, onIssued }: DemoQuotePricingProps) {
  const toast = useToast();
  const breakdownId = useId();
  const [lines, setLines] = useState<QuoteLine[]>(record.lines);
  const [saved, setSaved] = useState<QuoteLine[]>(record.lines);
  const [issued, setIssued] = useState(record.step > 2);
  const [breakdown, setBreakdown] = useState(false);
  const [layer, setLayer] = useState<'pricing' | 'preview' | 'confirm' | null>(null);
  const [seq, setSeq] = useState(1);

  const econ = computeEconomics(lines);
  const ok = passesGate(econ);
  const anchor = anchorFor(record.lines, record.step);
  const recommended = recommendPrice(lines, anchor);
  const suggested = recommended === null ? null : applyRecommended(lines, recommended);
  const suggestedMargin = suggested ? computeEconomics(suggested).margin : null;
  const applied = recommended !== null && Math.abs(itemsNet(lines) - recommended) < 0.05;
  const hasShipping = lines.some((l) => l.kind === 'portes');
  const dirty = lines !== saved;

  const patch = (id: string, change: Partial<QuoteLine>) => setLines((all) => all.map((l) => (l.id === id ? { ...l, ...change } : l)));
  const add = (kind: keyof typeof NEW_LINE) => {
    setLines((all) => [...all, { ...NEW_LINE[kind], id: `n${seq}` }]);
    setSeq((n) => n + 1);
  };
  const remove = (line: QuoteLine) => {
    const before = lines;
    setLines((all) => all.filter((l) => l.id !== line.id));
    toast.add({ title: `Partida ${line.code} quitada`, action: { label: 'Deshacer', onClick: () => setLines(before) } });
  };
  const applyPrice = () => {
    if (!suggested || recommended === null) return;
    const before = lines;
    setLines(suggested);
    setLayer(null);
    toast.add({
      title: `Precio sugerido aplicado: ${eur(recommended)}`,
      description: suggestedMargin === null ? undefined : `Margen neto ${pct(suggestedMargin)}`,
      tone: 'success',
      action: { label: 'Deshacer', onClick: () => setLines(before) },
    });
  };
  const issue = () => {
    setSaved(lines);
    setIssued(true);
    setLayer(null);
    toast.add({ title: `${record.quoteNumber} emitido`, description: 'El expediente pasa a Seguimiento.', tone: 'success' });
    onIssued?.();
  };

  const columns: TableColumn<QuoteLine>[] = [
    { key: 'code', header: 'Cód.', width: 84, mono: true },
    {
      key: 'description',
      header: 'Descripción',
      render: (l) => (
        <span className="co-demo-desc">
          <span className="co-demo-desc__text" title={l.description}>
            {l.description}
          </span>
          {issued ? null : (
            <IconButton icon="x" size="sm" variant="ghost" label={`Quitar partida ${l.code}`} className="co-demo-desc__remove" onClick={() => remove(l)} />
          )}
        </span>
      ),
    },
    {
      key: 'quantity',
      header: 'Cant.',
      align: 'right',
      width: 68,
      render: (l) => <NumCell label={`Cantidad de ${l.description}`} value={l.quantity} decimals={0} min={1} disabled={issued} onChange={(quantity) => patch(l.id, { quantity })} />,
    },
    { key: 'unitCost', header: 'Coste u.', align: 'right', mono: true, width: 84, render: (l) => formatNumber(l.unitCost, 2) },
    {
      key: 'margin',
      header: 'Margen %',
      align: 'right',
      mono: true,
      width: 84,
      render: (l) => {
        const m = lineMargin(l);
        if (m === null) return '—';
        const low = m < RULES.floor;
        return (
          <span className={low ? 'co-demo-low' : undefined} title={low ? 'Por debajo del suelo del 40 %' : undefined}>
            {low ? <Icon name="arrow-down" size={11} weight="bold" label="Bajo el suelo" /> : null}
            {formatNumber(m * 100, 1)}
          </span>
        );
      },
    },
    {
      key: 'unitPrice',
      header: 'PVP u.',
      align: 'right',
      width: 98,
      render: (l) => <NumCell label={`PVP unitario de ${l.description}`} value={l.unitPrice} disabled={issued} onChange={(unitPrice) => patch(l.id, { unitPrice })} />,
    },
    { key: 'subtotal', header: 'Subtotal', align: 'right', mono: true, width: 98, render: (l) => <strong className="co-demo-strong">{formatNumber(l.unitPrice * l.quantity, 2)}</strong> },
  ];

  const applyButton = (block: boolean) => (
    <Button variant="secondary" size="sm" icon="check" block={block} disabled={issued || applied || recommended === null} onClick={applyPrice}>
      {applied ? 'Precio sugerido aplicado' : 'Aplicar precio sugerido'}
    </Button>
  );

  const pricing = (
    <div className="co-demo-pricing">
      <Stat
        label="Precio recomendado (sin portes)"
        value={recommended === null ? '—' : eur(recommended)}
        note={suggestedMargin === null ? 'Añade una partida para calcularlo' : `Deja un margen neto del ${pct(suggestedMargin)}`}
      />
      {applyButton(true)}
      <ul className="co-demo-factors">
        {factors(anchor).map((f) => (
          <li key={f.title}>
            <Icon name={f.icon} size={15} className="co-demo-factors__icon" />
            <span className="co-demo-factors__title">{f.title}</span>
            <span className="co-demo-factors__effect">{f.effect}</span>
            <span className="co-demo-factors__text">{f.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
  const internal = (
    <Badge icon="lock" variant="outline">
      Solo interno
    </Badge>
  );

  return (
    <div className="co-demo-quote">
      <div className="co-demo-quote__inner">
        <header className="co-demo-quote__head">
          <h2 className="co-demo-quote__title">{record.quoteNumber}</h2>
          <Badge variant="dot" tone={issued ? 'success' : 'neutral'}>
            {issued ? 'Emitido' : 'Borrador'}
          </Badge>
          {dirty && !issued ? <span className="co-demo-quote__dirty">Cambios sin guardar</span> : null}
          <div className="co-demo-quote__actions">
            <Button variant="secondary" size="sm" icon="file-pdf" className="co-demo-iconize" onClick={() => setLayer('preview')}>
              Vista previa PDF
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon="save"
              className="co-demo-iconize"
              disabled={!dirty || issued}
              onClick={() => {
                setSaved(lines);
                toast.add({ title: 'Borrador guardado', tone: 'success' });
              }}
            >
              Guardar
            </Button>
            <Button size="sm" icon="send" disabled={!ok || issued} onClick={() => setLayer('confirm')}>
              Emitir presupuesto
            </Button>
          </div>
        </header>

        {issued ? (
          <Alert tone="success" className="co-demo-gate">
            <strong>Presupuesto emitido.</strong> Las partidas quedan bloqueadas; para cambiarlas, crea una revisión.
          </Alert>
        ) : ok ? (
          <Alert tone="success" className="co-demo-gate">
            <strong>Approval Gate superado.</strong> Margen neto {pct(econ.margin)}, por encima del suelo del 40 %.
          </Alert>
        ) : (
          <Alert tone="warning" className="co-demo-gate">
            <strong>Margen neto {'<'} 40 %.</strong> Está en {pct(econ.margin)}: sube la base a {eur(econ.minNet)} o pide la aprobación de Dirección.
          </Alert>
        )}

        <div className="co-demo-quote__bar">
          <Icon name="target" size={15} className="co-demo-quote__baricon" />
          <span className="co-demo-quote__barname">Pricing AI</span>
          {internal}
          <Stat variant="inline" label="Recomendado" value={recommended === null ? '—' : eur(recommended)} />
          <div className="co-demo-quote__baractions">
            {applyButton(false)}
            <Button variant="ghost" size="sm" trailingIcon="chevron-right" onClick={() => setLayer('pricing')}>
              Ver análisis
            </Button>
          </div>
        </div>

        <div className="co-demo-quote__grid">
          <div className="co-demo-quote__main">
            <Card
              title="Partidas"
              icon="list"
              flush
              className="co-demo-partidas"
              actions={
                issued ? null : (
                  <>
                    <Button variant="ghost" size="sm" icon="plus" onClick={() => add('material')}>
                      Material
                    </Button>
                    <Button variant="ghost" size="sm" icon="plus" onClick={() => add('mano_obra')}>
                      Mano de obra
                    </Button>
                    <Button variant="ghost" size="sm" icon="plus" disabled={hasShipping} title={hasShipping ? 'Ya hay una línea de portes' : undefined} onClick={() => add('portes')}>
                      Portes (56)
                    </Button>
                  </>
                )
              }
            >
              <Table caption="Partidas del presupuesto" columns={columns} rows={lines} density="compact" empty="Sin partidas. Añade material o mano de obra." />
              <div className="co-demo-econ" role="group" aria-label="Economía en vivo">
                {breakdown ? (
                  <div id={breakdownId} className="co-demo-econ__detail">
                    <Stat variant="inline" label="Mano de obra" value={eur(econ.labor)} />
                    <Stat variant="inline" label="Material" value={eur(econ.material)} />
                    <Stat variant="inline" label="Aduana (30 %)" value={eur(econ.customs)} />
                    <Stat variant="inline" label="Portes" value={eur(econ.shipping)} />
                    <Stat variant="inline" label="Comisión (3 %)" value={eur(econ.commission)} />
                    <Stat variant="inline" label="Rappel (2 %)" value={eur(econ.rappel)} />
                    <Stat variant="inline" label="Margen neto" value={eur(econ.marginEur)} />
                    <Stat variant="inline" label="Base mínima" value={eur(econ.minNet)} />
                  </div>
                ) : null}
                <div className="co-demo-econ__bar">
                  <Stat variant="inline" label="Coste" value={eur(econ.cost)} />
                  <Stat variant="inline" label="Base" value={eur(econ.net)} />
                  <div className="co-demo-econ__margin">
                    <Stat variant="inline" label="Margen" value={pct(econ.margin)} data-testid="quote-margin" />
                    <Badge tone={ok ? 'success' : 'warning'}>{ok ? 'Sobre el suelo 40 %' : 'Bajo el suelo 40 %'}</Badge>
                  </div>
                  <Stat variant="inline" label="Total + IVA" value={eur(econ.total)} className="co-demo-econ__total" />
                  <Button
                    variant="ghost"
                    size="sm"
                    trailingIcon={breakdown ? 'chevron-down' : 'chevron-up'}
                    aria-expanded={breakdown}
                    aria-controls={breakdown ? breakdownId : undefined}
                    onClick={() => setBreakdown((v) => !v)}
                  >
                    Desglose
                  </Button>
                </div>
              </div>
            </Card>
            <Terms disabled={issued} />
          </div>
          <Card title="Pricing AI" icon="target" actions={internal} className="co-demo-quote__aside">
            {pricing}
          </Card>
        </div>
      </div>

      <Drawer open={layer === 'pricing'} active={active} onClose={() => setLayer(null)} size="sm" title="Pricing AI" eyebrow="Solo interno">
        {pricing}
      </Drawer>
      <Dialog
        open={layer === 'confirm'}
        active={active}
        onClose={() => setLayer(null)}
        size="sm"
        title={`Emitir ${record.quoteNumber}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => setLayer(null)}>
              Seguir editando
            </Button>
            <Button icon="send" onClick={issue}>
              Emitir
            </Button>
          </>
        }
      >
        Se enviará a {record.customer.name} por {eur(econ.total)} (IVA incluido). Después no se podrán editar las partidas.
      </Dialog>
      <Dialog open={layer === 'preview'} active={active} onClose={() => setLayer(null)} size="lg" title="Vista previa PDF" description="Lo que recibe el cliente: sin costes, márgenes ni datos de Pricing AI.">
        <Paper record={record} lines={lines} />
      </Dialog>
    </div>
  );
}

function Terms({ disabled }: { disabled: boolean }) {
  const [days, setDays] = useState('4');
  const valid = /^[1-9]\d?$/.test(days.trim());
  return (
    <Card title="Plazo y condiciones" icon="clipboard-check">
      <div className="co-demo-terms">
        <Input
          label="Plazo de entrega"
          suffix="días hábiles"
          inputMode="numeric"
          value={days}
          disabled={disabled}
          error={valid ? undefined : 'Escribe un número de 1 a 99.'}
          onChange={(e) => setDays(e.target.value)}
        />
        <Select
          label="Plantilla"
          defaultValue="128"
          disabled={disabled}
          options={[
            { value: '128', label: '128 · Presupuesto estándar' },
            { value: '224', label: '224 · Pago 13 (transferencia)' },
          ]}
        />
        <div className="co-demo-terms__checks">
          <Checkbox label="Garantía de 6 meses sobre la reparación" defaultChecked disabled={disabled} />
          <Checkbox label="No se admiten devoluciones" disabled={disabled} />
        </div>
      </div>
    </Card>
  );
}

/** Documento del cliente: siempre papel claro, también en tema oscuro. */
function Paper({ record, lines }: { record: CaseRecord; lines: readonly QuoteLine[] }) {
  const { net, vat, total } = computeEconomics(lines);
  return (
    <div className="co-demo-paper" data-theme="light" data-density="compact">
      <div className="co-demo-paper__head">
        <Logo height={30} />
        <div>
          <strong className="co-demo-paper__number">{record.quoteNumber}</strong>
          <span>Expediente {record.code}</span>
        </div>
      </div>
      <p>
        {record.customer.name}
        <br />
        {record.equipment.name} · {record.equipment.reference}
      </p>
      <Table
        caption="Presupuesto para el cliente"
        rows={[...lines]}
        columns={[
          { key: 'description', header: 'Descripción' },
          { key: 'quantity', header: 'Cant.', align: 'right' },
          { key: 'unitPrice', header: 'Precio', align: 'right', mono: true, render: (l: QuoteLine) => formatNumber(l.unitPrice, 2) },
          { key: 'subtotal', header: 'Importe', align: 'right', mono: true, render: (l: QuoteLine) => formatNumber(l.unitPrice * l.quantity, 2) },
        ]}
      />
      <div className="co-demo-paper__totals">
        <Stat variant="inline" label="Base" value={eur(net)} />
        <Stat variant="inline" label="IVA 21 %" value={eur(vat)} />
        <Stat variant="inline" label="Total" value={eur(total)} />
      </div>
    </div>
  );
}

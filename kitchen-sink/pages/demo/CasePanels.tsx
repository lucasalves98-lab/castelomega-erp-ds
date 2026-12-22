/** Pestañas del expediente: resumen, proveedores, emails, muro, carpeta y actividad. */
import { useState } from 'react';
import { Badge, Button, Card, EmptyState, Input, KeyValueList, Stat, StatGrid, Table, Timeline, formatNumber } from '@ds';
import { SUPPLIER_OFFERS, type CaseRecord, type Doc, type Mail } from './caseData';
import { KINDS, RESULT_LABEL, type SupportRecord } from './caseFlow';

const eur = (n: number, d = 2) => `${formatNumber(n, d)} €`;
const PHASE = { preventa: 'Preventa', postventa: 'Posventa' } as const;

function daysOpen({ owners }: CaseRecord): number {
  const [d, m, y] = owners.since.slice(0, 10).split('/').map(Number);
  return Math.round((Date.UTC(2026, 11, 22) - Date.UTC(y!, m! - 1, d!)) / 86_400_000);
}

/** Bloque congelado con lo que hizo Soporte. Solo lectura, siempre. */
export function SupportCard({ support }: { support: SupportRecord }) {
  return (
    <Card title="Registro de soporte" icon="lock" eyebrow="Inmutable" className="co-demo-frozen" data-testid="support-record">
      <KeyValueList
        labelWidth="120px"
        items={[
          { label: 'Técnico', value: `${support.technician} · ${PHASE[support.phase]}` },
          { label: 'Tiempo sin cargo', value: `${support.minutes} min`, mono: true },
          { label: 'Diagnóstico', value: support.diagnosis },
          { label: 'Gestión', value: support.action },
          { label: 'Resultado', value: <Badge tone={support.result === 'resuelto_remoto' ? 'success' : 'info'}>{RESULT_LABEL[support.result]}</Badge> },
          { label: 'Código de origen', value: `${support.code} · ${support.closedAt}`, mono: true },
        ]}
      />
    </Card>
  );
}

export function Summary({ record, step, finance }: { record: CaseRecord; step: number; finance: boolean }) {
  const { steps } = KINDS[record.kind];
  const { support, supportRecord, findings } = record;
  const isSupport = record.kind === 'soporte_tecnico';
  return (
    <div className="co-demo-stack">
      <StatGrid>
        <Stat label="Días abierto" value={daysOpen(record)} note={`Desde el ${record.owners.since.slice(0, 10)}`} />
        {isSupport ? (
          <Stat label="Tiempo de soporte" value={support?.minutes ?? supportRecord?.minutes ?? 0} unit="min" note="Sin cargo para el cliente" />
        ) : (
          <Stat label="Horas de taller" value={formatNumber(findings ? 1.5 : 0, 1)} unit="h" note={findings ? 'Revisión en banco 2' : 'Aún sin revisión'} />
        )}
        {finance && !isSupport ? <Stat label="Coste acumulado" value={eur(findings ? 87 : 0)} note={findings ? 'Solo revisión' : 'Sin costes imputados'} /> : null}
        <Stat label="Etapa" value={`${step + 1}/${steps.length}`} note={steps[step]?.label} />
      </StatGrid>
      {support ? (
        <Card title="Análisis de soporte" icon="phone">
          <div className="co-demo-prose">
            <KeyValueList
              labelWidth="120px"
              items={[
                { label: 'Técnico', value: `${support.technician} · ${PHASE[support.phase]}` },
                { label: 'Diagnóstico', value: support.diagnosis || 'Pendiente de análisis' },
                { label: 'Gestión', value: support.action || 'Sin gestiones registradas' },
              ]}
            />
          </div>
        </Card>
      ) : null}
      {supportRecord ? <SupportCard support={supportRecord} /> : null}
      {isSupport ? null : findings ? (
        <Card title="Diagnóstico del taller" icon="wrench">
          <div className="co-demo-prose">
            <p>{findings}</p>
            <KeyValueList
              labelWidth="160px"
              items={[
                { label: 'Reparable', value: <Badge tone="success">Sí, en taller propio</Badge> },
                { label: 'Horas estimadas', value: '5,5 h', mono: true },
                { label: 'Referencia', value: record.equipment.reference, mono: true },
              ]}
            />
          </div>
        </Card>
      ) : (
        <EmptyState size="compact" icon="wrench" title="Sin diagnóstico de taller" description={record.kind === 'oferta' ? 'Esta oferta no pasa por el banco.' : 'Aparecerá al cerrar la revisión del equipo.'} />
      )}
    </div>
  );
}

export function Suppliers({ record }: { record: CaseRecord }) {
  // Las ofertas de ejemplo son de los expedientes con presupuesto; un caso recién creado aún no ha pedido precio.
  const rows = record.lines.length ? SUPPLIER_OFFERS : [];
  return (
    <Card title="Ofertas de proveedores" icon="globe" {...(rows.length ? { eyebrow: 'RFQ-2026-0093' } : {})} flush>
      <Table
        caption="Ofertas de proveedores"
        density="compact"
        rows={rows}
        columns={[
          { key: 'supplier', header: 'Proveedor' },
          { key: 'portal', header: 'Canal' },
          { key: 'condition', header: 'Condición' },
          { key: 'days', header: 'Días', align: 'right', sortable: true },
          { key: 'price', header: 'Precio + envío', align: 'right', mono: true, sortable: true, sortValue: (r) => r.price + r.shipping, render: (r) => eur(r.price + r.shipping) },
          { key: 'status', header: 'Estado', render: (r) => <Badge variant="dot" tone={r.tone}>{r.status}</Badge> },
        ]}
        empty={<EmptyState size="compact" icon="globe" title="Sin peticiones de precio" description="Las respuestas de los proveedores aparecerán aquí." />}
      />
    </Card>
  );
}

export function Emails({ emails }: { emails: readonly Mail[] }) {
  return (
    <Card title="Emails del caso" icon="mail" flush>
      {emails.length === 0 ? <EmptyState size="compact" icon="mail" title="Sin emails" description="El hilo empezará con el primer mensaje al cliente." /> : null}
      <ul className="co-demo-list co-demo-list--mail">
        {emails.map((m, i) => (
          <li key={m.id}>
            <span className="co-demo-list__title">{m.subject}</span>
            <Badge variant="dot" tone={m.tone}>
              {m.status}
            </Badge>
            <span className="co-demo-list__meta">
              {m.from} · {m.when}
            </span>
            {m.body ? (
              <details open={i === 0}>
                <summary>Mensaje</summary>
                {m.body.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </details>
            ) : null}
            {m.attachment ? (
              <span className="co-demo-list__wide">
                <Badge icon="paperclip" variant="outline">
                  {m.attachment}
                </Badge>
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function Wall({ record }: { record: CaseRecord }) {
  const [own, setOwn] = useState<CaseRecord['wall']>([]);
  const [text, setText] = useState('');
  const notes = [...own, ...record.wall];
  const publish = () => {
    if (!text.trim()) return;
    setOwn((all) => [{ id: `n${all.length}`, who: 'Tú', when: 'Ahora', text: text.trim() }, ...all]);
    setText('');
  };
  return (
    <Card title="Muro" icon="note" eyebrow="Notas internas">
      <form
        className="co-demo-wall"
        onSubmit={(e) => {
          e.preventDefault();
          publish();
        }}
      >
        <Input aria-label="Nueva nota interna" placeholder="Escribe una nota para el equipo" value={text} onChange={(e) => setText(e.target.value)} fieldClassName="co-demo-wall__field" />
        <Button type="submit" variant="secondary" disabled={!text.trim()}>
          Publicar nota
        </Button>
      </form>
      <ul className="co-demo-list co-demo-list--notes">
        {notes.map((n) => (
          <li key={n.id}>
            <span className="co-demo-list__title">{n.who}</span>
            <span className="co-demo-list__meta">{n.when}</span>
            <p>{n.text}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function Folder({ documents }: { documents: readonly Doc[] }) {
  return (
    <Card title="Carpeta" icon="folder" flush>
      <Table
        caption="Documentos del caso"
        density="compact"
        rows={[...documents]}
        columns={[
          { key: 'name', header: 'Documento' },
          { key: 'kind', header: 'Origen' },
          { key: 'date', header: 'Fecha', align: 'right' },
          { key: 'size', header: 'Tamaño', align: 'right' },
        ]}
        empty={<EmptyState size="compact" icon="folder" title="Carpeta vacía" description="Los adjuntos de los emails se guardan aquí." />}
      />
    </Card>
  );
}

export function Activity({ record }: { record: CaseRecord }) {
  return (
    <div className="co-demo-stack">
      {record.supportRecord ? <SupportCard support={record.supportRecord} /> : null}
      <Card title="Actividad" icon="history">
        <Timeline label="Traza del caso" items={record.log.map(({ detail, ...entry }) => ({ ...entry, children: detail }))} />
      </Card>
    </div>
  );
}

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Badge, Button, CommandPalette, Dialog, Drawer, Input, KeyValueList, Table, layerStack, type TableSort,
} from '@ds';
import { RMA_ROWS, STATUS_LABEL, STATUS_TONE, PRIORITY_LABEL, eur, makeCommands, rmaColumns } from './data';

/** Lee en vivo dónde cuelgan los portales abiertos (para inspección visual). */
function PortalReadout() {
  const [text, setText] = useState('Sin capas abiertas');
  useLayoutEffect(() => {
    const tick = () => {
      const popups = [...document.querySelectorAll<HTMLElement>('[data-layer-id]')].filter((p) => !p.hidden && p.getClientRects().length > 0);
      if (!popups.length) {
        setText('Sin capas abiertas');
        return;
      }
      const toBody = popups.every((p) => {
        let n: HTMLElement | null = p;
        while (n && n.parentElement !== document.body) n = n.parentElement;
        return n !== null && !document.getElementById('root')?.contains(p);
      });
      setText(`${popups.length} capa(s) abierta(s) · pila ${layerStack().length} · fuera de #root, en <body>: ${toBody ? 'sí' : 'NO'}`);
    };
    const id = window.setInterval(tick, 250);
    tick();
    return () => window.clearInterval(id);
  }, []);
  return (
    <output className="co-ks-readout" aria-live="polite">
      {text}
    </output>
  );
}

export function StressBench() {
  // (a) Drawer en contenedor overflow:hidden + z-index alto → Dialog dentro
  const [drawer, setDrawer] = useState(false);
  const [drawerDialog, setDrawerDialog] = useState(false);
  // (b) Dialog sobre Dialog
  const [parent, setParent] = useState(false);
  const [child, setChild] = useState(false);
  // (c) CommandPalette
  const [palette, setPalette] = useState(false);
  const [lastCommand, setLastCommand] = useState('—');
  const commands = useMemo(() => makeCommands((m) => setLastCommand(m)), []);
  // (d) Table ordenable controlada
  const [sort, setSort] = useState<TableSort | null>({ key: 'priority', direction: 'asc' });
  const tableRef = useRef<HTMLDivElement>(null);
  const [ariaSort, setAriaSort] = useState<string[]>([]);
  useLayoutEffect(() => {
    const ths = tableRef.current?.querySelectorAll('th') ?? [];
    setAriaSort([...ths].map((th) => `${th.textContent?.trim()}: ${th.getAttribute('aria-sort') ?? '—'}`));
  }, [sort]);

  const columns = rmaColumns({
    status: (r) => <Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>,
    priority: (r) => (
      <Badge variant="dot" tone={r.priority === 1 ? 'danger' : r.priority === 2 ? 'warning' : 'neutral'}>
        {PRIORITY_LABEL[r.priority]}
      </Badge>
    ),
  });

  return (
    <div className="co-ks-stress">
      <PortalReadout />

      <div className="co-ks-stress__grid">
        <div className="co-ks-stress__case">
          <h3 className="co-ks-stress__title">(a) Dialog desde Drawer en contenedor recortado</h3>
          <p className="co-ks-stress__hint">
            Contenedor con <code>overflow: hidden</code> y <code>z-index: 9000</code>. Drawer y Dialog salen por Portal a <code>&lt;body&gt;</code> y
            quedan por encima.
          </p>
          <div className="co-ks-trap" data-testid="trap">
            <span className="co-ks-trap__label">overflow: hidden · z-index: 9000</span>
            <Button variant="secondary" icon="sidebar" onClick={() => setDrawer(true)}>
              Abrir Drawer
            </Button>
            <Drawer
              open={drawer}
              onClose={() => setDrawer(false)}
              eyebrow="Expediente RMA-2026-0166"
              title="Sourcing · 5 portales"
              description="El Drawer no saca al usuario del expediente."
              actions={
                <>
                  <Button variant="ghost" onClick={() => setDrawer(false)}>
                    Cerrar
                  </Button>
                  <Button icon="send" onClick={() => setDrawerDialog(true)}>
                    Pedir aprobación
                  </Button>
                </>
              }
            >
              <KeyValueList
                items={[
                  { label: 'Referencia', value: '6SN1118-0DH21-0AA0', mono: true },
                  { label: 'Mejor oferta', value: eur(1284.4), numeric: true, mono: true },
                  { label: 'Plazo', value: '3 días hábiles' },
                  { label: 'Estado', value: <Badge tone="warning">Requiere aprobación</Badge> },
                ]}
              />
              <p className="co-ks-stress__hint">Pulsa «Pedir aprobación»: el Dialog queda encima y Escape lo cierra antes que el Drawer.</p>
              <Dialog
                open={drawerDialog}
                onClose={() => setDrawerDialog(false)}
                size="sm"
                eyebrow="Approval Gate"
                title="Aprobar excepción de margen"
                actions={
                  <>
                    <Button variant="ghost" onClick={() => setDrawerDialog(false)}>
                      Cancelar
                    </Button>
                    <Button icon="check" onClick={() => setDrawerDialog(false)}>
                      Aprobar
                    </Button>
                  </>
                }
              >
                <Input label="Motivo" multiline placeholder="Queda en la auditoría con fecha y hora" />
              </Dialog>
            </Drawer>
          </div>
        </div>

        <div className="co-ks-stress__case">
          <h3 className="co-ks-stress__title">(b) Dialog hijo sobre Dialog padre</h3>
          <p className="co-ks-stress__hint">El primer Escape cierra solo el hijo; el segundo, el padre.</p>
          <Button variant="secondary" icon="layers" onClick={() => setParent(true)}>
            Abrir Dialog padre
          </Button>
          <Dialog
            open={parent}
            onClose={() => setParent(false)}
            eyebrow="Presupuesto OF-2026-0042"
            title="Emitir presupuesto"
            actions={
              <>
                <Button variant="ghost" onClick={() => setParent(false)}>
                  Cancelar
                </Button>
                <Button variant="secondary" icon="triangle-alert" onClick={() => setChild(true)}>
                  Revisar condiciones
                </Button>
              </>
            }
          >
            <Input label="Plazo de entrega" suffix="días hábiles" type="number" defaultValue={5} />
            <Dialog
              open={child}
              onClose={() => setChild(false)}
              size="sm"
              title="Condiciones estructuradas"
              description="Validez 10 días · sin devoluciones · pedido conjunto obligatorio."
              actions={
                <Button icon="check" onClick={() => setChild(false)}>
                  Entendido
                </Button>
              }
            >
              <p className="co-ks-stress__hint">Pulsa Escape: se cierra este diálogo y el padre sigue abierto.</p>
            </Dialog>
          </Dialog>
        </div>

        <div className="co-ks-stress__case">
          <h3 className="co-ks-stress__title">(c) CommandPalette · Ctrl+K</h3>
          <p className="co-ks-stress__hint">
            <kbd>Ctrl</kbd> + <kbd>K</kbd> (o <kbd>⌘K</kbd>) en cualquier punto. ↑ ↓ navegan, Intro ejecuta.
          </p>
          <Button variant="secondary" icon="command" onClick={() => setPalette(true)}>
            Abrir paleta
          </Button>
          <p className="co-ks-stress__hint">
            Último comando: <strong>{lastCommand}</strong>
          </p>
          <CommandPalette commands={commands} open={palette} onOpenChange={setPalette} />
        </div>

        <div className="co-ks-stress__case co-ks-stress__case--wide">
          <h3 className="co-ks-stress__title">(d) Table ordenable · aria-sort inspeccionable</h3>
          <div ref={tableRef}>
            <Table caption="Expedientes ordenables" columns={columns} rows={RMA_ROWS} sort={sort} onSortChange={setSort} density="compact" maxHeight={260} />
          </div>
          <pre className="co-ks-aria" aria-label="Valores aria-sort de las cabeceras">
            {ariaSort.join('\n')}
          </pre>
        </div>
      </div>
    </div>
  );
}

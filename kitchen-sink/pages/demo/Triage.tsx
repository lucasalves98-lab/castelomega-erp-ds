import { useId, useState, type FormEvent } from 'react';
import { Alert, Button, Combobox, Dialog, DropdownMenu, Input, SegmentedControl, Select, useToast, type ComboboxItem } from '@ds';
import { COMPANIES } from './accounts';
import type { CaseRecord } from './caseData';
import { KINDS, QUEUES, SUPPORT_EXIT_STEP, SUPPORT_TARGETS, TYPED_KINDS, type Queue, type SupportDraft, type SupportPhase, type SupportTarget, type TypedKind } from './caseFlow';
import { ContactForm } from './ContactForm';
import type { NewContact, Workspace } from './useWorkspace';

const NEW = '+ Nueva empresa';
const same = (a: string, b: string) => a.trim().localeCompare(b.trim(), 'es', { sensitivity: 'base' }) === 0;

/** Diálogo abierto sobre un caso. `exit`: salida de Soporte, en remoto o hacia otro ciclo. */
export type CaseLayer = { type: 'link' } | { type: 'transfer' } | { type: 'exit'; target: SupportTarget | null };

interface TriageBarProps {
  record: CaseRecord;
  workspace: Workspace;
  onLayer: (layer: CaseLayer) => void;
}

/**
 * Barra operativa bajo el Stepper mientras el caso espera una decisión: quién
 * escribe, de qué tipo es, qué cola lo lleva y, en Soporte, cómo termina.
 */
export function TriageBar({ record, workspace, onLayer }: TriageBarProps) {
  const toast = useToast();
  const { sender, kind, support, step } = record;
  const untyped = kind === 'sin_categorizar';
  if (!untyped && !support) return null;

  const categorize = (next: TypedKind) => {
    workspace.categorize(record.id, next);
    toast.add({ title: `Caso categorizado como ${KINDS[next].label}`, description: `El código ${record.code} queda en su traza.`, tone: 'success' });
  };
  const exiting = step >= SUPPORT_EXIT_STEP;

  return (
    <Alert tone={sender ? 'warning' : 'info'} className="co-demo-triagebar" role="group" aria-label="Triaje del caso">
      <span className="co-demo-triagebar__text">
        {sender ? (
          <>
            Contacto no registrado (<span className="co-mono">{sender.email}</span>)
            {sender.suggested ? (
              <>
                {' '}
                · Posible empresa detectada por dominio: <strong>{sender.suggested}</strong>
              </>
            ) : null}
          </>
        ) : untyped ? (
          <>
            <strong>Falta decidir el tipo de caso.</strong> Al elegirlo adopta su ciclo y su código.
          </>
        ) : exiting ? (
          <>
            <strong>Decide la salida del soporte.</strong> {support!.technician} lleva {support!.minutes} min sin cargo.
          </>
        ) : (
          <>
            <strong>Soporte técnico en curso.</strong> {support!.technician} · {support!.minutes} min sin cargo.
          </>
        )}
      </span>
      <span className="co-demo-triagebar__actions">
        {sender ? (
          <Button size="sm" icon="users" onClick={() => onLayer({ type: 'link' })}>
            Vincular / Crear contacto
          </Button>
        ) : null}
        {untyped ? (
          <DropdownMenu
            label="Tipo de caso"
            align="end"
            trigger={
              <Button size="sm" variant={sender ? 'secondary' : 'primary'} icon="tag" trailingIcon="chevron-down">
                Categorizar caso
              </Button>
            }
            items={TYPED_KINDS.map((k) => ({ label: KINDS[k].label, icon: KINDS[k].icon, onSelect: () => categorize(k) }))}
          />
        ) : exiting ? (
          <>
            <Button size="sm" variant="secondary" icon="circle-check" onClick={() => onLayer({ type: 'exit', target: null })}>
              Cerrar resuelto en remoto
            </Button>
            <DropdownMenu
              label="Transformar en"
              align="end"
              trigger={
                <Button size="sm" icon="route" trailingIcon="chevron-down">
                  Transformar caso
                </Button>
              }
              items={SUPPORT_TARGETS.map((k) => ({ label: KINDS[k].label, icon: KINDS[k].icon, onSelect: () => onLayer({ type: 'exit', target: k }) }))}
            />
          </>
        ) : (
          <Button size="sm" trailingIcon="arrow-right" onClick={() => workspace.advance(record.id)}>
            Pasar a {KINDS.soporte_tecnico.steps[step + 1]!.label}
          </Button>
        )}
        <Button size="sm" variant="secondary" icon="transfer" onClick={() => onLayer({ type: 'transfer' })}>
          Transferir
        </Button>
      </span>
    </Alert>
  );
}

interface CaseDialogsProps {
  layer: CaseLayer | null;
  active: boolean;
  record: CaseRecord;
  workspace: Workspace;
  onClose: () => void;
  /** El caso ha salido de Soporte: conviene enseñar su traza. */
  onExit: () => void;
}

export function CaseDialogs({ layer, active, record, workspace, onClose, onExit }: CaseDialogsProps) {
  const toast = useToast();
  const formId = useId();
  const foot = (label: string, icon: string) => (
    <>
      <Button variant="secondary" onClick={onClose}>
        Cancelar
      </Button>
      <Button type="submit" form={formId} icon={icon}>
        {label}
      </Button>
    </>
  );
  const common = { active, onClose, dismissible: false };
  const target = layer?.type === 'exit' ? layer.target : null;

  return (
    <>
      <Dialog {...common} open={layer?.type === 'link'} title="Vincular contacto" description={`Remitente de ${record.code}`} actions={foot('Vincular contacto', 'check')}>
        {record.sender ? (
          <LinkForm
            id={formId}
            sender={record.sender}
            workspace={workspace}
            onLink={(company, contact, category) => {
              workspace.linkContact(record.id, company, contact, category);
              onClose();
              toast.add({ title: `Contacto vinculado a ${company}`, description: category ? `${contact.name} · caso de ${KINDS[category].label}.` : contact.name, tone: 'success', action: { label: 'Ver cliente', onClick: () => workspace.openCustomer(company) } });
            }}
          />
        ) : null}
      </Dialog>
      <Dialog {...common} open={layer?.type === 'transfer'} size="sm" title="Transferir a otra cola" description={`${record.code} está en ${record.queue}`} actions={foot('Transferir', 'transfer')}>
        <TransferForm
          id={formId}
          from={record.queue}
          onTransfer={(queue, reason) => {
            workspace.transfer(record.id, queue, reason);
            onClose();
            toast.add({ title: `${record.code} transferido a ${queue}`, description: 'El motivo queda en Actividad.', tone: 'success' });
          }}
        />
      </Dialog>
      <Dialog
        {...common}
        open={layer?.type === 'exit'}
        title={target ? `Transformar en ${KINDS[target].label}` : 'Cerrar resuelto en remoto'}
        description={target ? 'Es el mismo caso: conserva emails, carpeta y traza.' : 'La causa y la solución alimentan Diagnosis AI.'}
        actions={target ? foot(`Transformar en ${KINDS[target].label}`, 'route') : foot('Cerrar soporte', 'circle-check')}
      >
        {record.support ? (
          <ExitForm
            key={target ?? 'remote'}
            id={formId}
            target={target}
            draft={record.support}
            onSave={(draft, queue) => {
              if (target) workspace.transform(record.id, target, queue, draft);
              else workspace.resolveSupport(record.id, draft);
              onClose();
              onExit();
              toast.add(target ? { title: `Caso transformado en ${KINDS[target].label}`, description: `Cola destino: ${queue}. ${record.code} queda en la traza.`, tone: 'success' } : { title: 'Soporte cerrado', description: `${draft.minutes} min registrados sin cargo.`, tone: 'success' });
            }}
          />
        ) : null}
      </Dialog>
    </>
  );
}

function TransferForm({ id, from, onTransfer }: { id: string; from: Queue; onTransfer: (queue: Queue, reason: string) => void }) {
  const [queue, setQueue] = useState('');
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (queue && reason.trim()) onTransfer(queue as Queue, reason);
  };
  return (
    <form id={id} className="co-demo-form" noValidate onSubmit={submit}>
      <Select label="Cola destino" placeholder="Elige una cola" options={QUEUES.filter((q) => q !== from)} value={queue} onValueChange={setQueue} error={tried && !queue ? 'Elige la cola destino.' : undefined} required />
      <Input label="Motivo" multiline value={reason} onChange={(e) => setReason(e.target.value)} hint="Lo leerá quien reciba el caso." error={tried && !reason.trim() ? 'Escribe el motivo del traspaso.' : undefined} required />
    </form>
  );
}

function ExitForm({ id, target, draft, onSave }: { id: string; target: SupportTarget | null; draft: SupportDraft; onSave: (draft: SupportDraft, queue: Queue) => void }) {
  const [diagnosis, setDiagnosis] = useState(draft.diagnosis);
  const [action, setAction] = useState(draft.action);
  const [minutes, setMinutes] = useState(draft.minutes ? String(draft.minutes) : '');
  const [phase, setPhase] = useState<SupportPhase>(draft.phase);
  const [queue, setQueue] = useState<Queue>(target ? KINDS[target].queue : 'Admin SAT');
  const [tried, setTried] = useState(false);
  const errors = {
    diagnosis: diagnosis.trim() ? undefined : 'Escribe el diagnóstico.',
    action: action.trim() ? undefined : target ? 'Escribe qué se ha hecho.' : 'Escribe la solución aplicada.',
    minutes: /^[1-9]\d{0,3}$/.test(minutes.trim()) ? undefined : 'Escribe los minutos, como 45.',
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    onSave({ technician: draft.technician, phase, minutes: Number(minutes), diagnosis: diagnosis.trim(), action: action.trim() }, queue);
  };
  return (
    <form id={id} className="co-demo-form" noValidate onSubmit={submit}>
      <Input label={target ? 'Diagnóstico' : 'Causa'} multiline value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} error={tried ? errors.diagnosis : undefined} required />
      <Input label={target ? 'Gestión realizada' : 'Solución'} multiline value={action} onChange={(e) => setAction(e.target.value)} error={tried ? errors.action : undefined} required />
      <div className="co-demo-form__row">
        <Input label="Minutos invertidos" suffix="min" inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} error={tried ? errors.minutes : undefined} required />
        <div className="co-demo-form__field">
          <span className="co-field__label">Momento del soporte</span>
          <SegmentedControl<SupportPhase> label="Momento del soporte" value={phase} onChange={setPhase} options={[{ value: 'preventa', label: 'Preventa' }, { value: 'postventa', label: 'Posventa' }]} />
        </div>
      </div>
      {target ? <Select label="Cola destino" options={[...QUEUES]} value={queue} onValueChange={(v) => setQueue(v as Queue)} /> : null}
    </form>
  );
}

function LinkForm({ id, sender, workspace, onLink }: { id: string; sender: NonNullable<CaseRecord['sender']>; workspace: Workspace; onLink: (company: string, contact: NewContact, category: TypedKind | null) => void }) {
  const [company, setCompany] = useState<string | null>(sender.suggested);
  const [typed, setTyped] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [category, setCategory] = useState('');
  const [tried, setTried] = useState(false);

  const creating = company === NEW;
  // El alta lleva el texto buscado: así sigue en la lista aunque no coincida ninguna empresa.
  const query = typed.startsWith(NEW) || COMPANIES.some((c) => same(c, typed)) ? '' : typed.trim();
  const items: ComboboxItem[] = [{ value: NEW, label: query ? `${NEW}: ${query}` : NEW }, ...COMPANIES.map((c) => ({ value: c, label: c }))];
  const companyError = company ? undefined : 'Elige una empresa o crea una nueva.';
  const newError = !creating ? undefined : !newCompany.trim() ? 'Escribe el nombre de la empresa.' : COMPANIES.some((c) => same(c, newCompany)) ? 'Ya existe: elígela en la lista.' : undefined;
  const plants = company && !creating ? workspace.account(company).plants.map((p) => p.name) : [];

  return (
    <ContactForm
      id={id}
      email={sender.email}
      plants={plants}
      ready={!companyError && !newError}
      onAttempt={() => setTried(true)}
      onSave={(contact) => onLink(creating ? newCompany.trim() : company!, contact, (category || null) as TypedKind | null)}
      before={
        <>
          <Combobox
            label="Empresa"
            fieldClassName="co-demo-link__wide"
            items={items}
            value={company}
            onValueChange={(v) => {
              setCompany(v);
              if (v === NEW) setNewCompany((n) => n || query);
            }}
            onInputValueChange={setTyped}
            icon="building-2"
            hint={!creating && company !== null && company === sender.suggested ? `Coincide con el dominio ${sender.email.split('@')[1]}` : undefined}
            error={tried ? companyError : undefined}
          />
          {creating ? <Input label="Nombre de la nueva empresa" fieldClassName="co-demo-link__wide" value={newCompany} onChange={(e) => setNewCompany(e.target.value)} error={tried ? newError : undefined} required /> : null}
        </>
      }
      after={<Select label="Tipo de caso" fieldClassName="co-demo-link__wide" placeholder="Decidir después" options={TYPED_KINDS.map((k) => ({ value: k, label: KINDS[k].label }))} value={category} onValueChange={setCategory} />}
    />
  );
}

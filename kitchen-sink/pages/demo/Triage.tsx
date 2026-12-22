import { useId, useState, type FormEvent } from 'react';
import { Alert, Badge, Button, Card, Combobox, Dialog, Icon, Input, KeyValueList, Select, Stepper, useToast, type ComboboxItem } from '@ds';
import { CASE_STEPS } from './caseData';
import { COMPANIES } from './directory';
import { RecordHead } from './RecordHead';
import { RecordLink } from './RecordLink';
import type { InboundCase, Workspace } from './useWorkspace';

const NEW = '+ Nueva empresa';
const CATEGORIES = ['Soporte técnico', 'RMA', 'Oferta', 'Reclamación / Garantía'];
const same = (a: string, b: string) => a.trim().localeCompare(b.trim(), 'es', { sensitivity: 'base' }) === 0;

/** Caso recién entrado por email: hay que identificar al remitente y clasificarlo antes de trabajar en él. */
export function InboundTab({ active, workspace, onBack }: { active: boolean; workspace: Workspace; onBack: () => void }) {
  const toast = useToast();
  const [linking, setLinking] = useState(false);
  const { inbound, openCustomer, linkInbound } = workspace;
  const { linked, suggested } = inbound;
  const company = linked?.company ?? suggested;

  return (
    <article className="co-demo-case" hidden={!active} aria-label={`Caso ${inbound.code}`}>
      <RecordHead eyebrow={inbound.queue} title={inbound.code} onBack={onBack}>
        <Badge variant="dot" tone={linked ? 'info' : 'warning'}>
          {linked ? 'En cola' : 'Pend. triaje'}
        </Badge>
        <Badge icon="tag" variant={linked ? 'soft' : 'outline'} className="co-demo-case__extra" data-testid="case-category">
          {linked?.category ?? 'Sin categoría'}
        </Badge>
      </RecordHead>
      <div className="co-demo-case__stepper">
        <Stepper steps={CASE_STEPS} current={0} status={linked ? 'active' : 'blocked'} label="Ciclo del caso" />
      </div>

      <div className="co-demo-triage">
        {linked ? null : (
          <Alert tone="warning" className="co-demo-triage__alert">
            <span>
              Contacto no registrado (<span className="co-mono">{inbound.from}</span>)
              {suggested ? (
                <>
                  {' '}
                  · Posible empresa detectada por dominio: <strong>{suggested}</strong>
                </>
              ) : null}
            </span>
            <Button size="sm" icon="users" onClick={() => setLinking(true)}>
              Vincular / Crear contacto
            </Button>
          </Alert>
        )}
        <div className="co-demo-triage__grid">
          <Card title={inbound.subject} icon="mail" className="co-demo-triage__mail">
            <div className="co-demo-prose">
              <KeyValueList
                labelWidth="72px"
                items={[
                  { label: 'De', value: linked ? `${linked.contact.name} <${inbound.from}>` : inbound.from },
                  { label: 'Para', value: inbound.queue },
                  { label: 'Recibido', value: inbound.when },
                ]}
              />
              <div className="co-demo-triage__body">
                {inbound.body.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
              <Badge icon="paperclip" variant="outline">
                {inbound.attachment}
              </Badge>
            </div>
          </Card>
          <Card title="Remitente" icon="id-card">
            <KeyValueList
              labelWidth="84px"
              items={[
                { label: 'Contacto', value: linked ? linked.contact.name : <Badge variant="dot" tone="warning">No registrado</Badge> },
                ...(linked ? [{ label: 'Cargo', value: [linked.contact.role, linked.contact.plant].filter(Boolean).join(' · ') || '—' }] : []),
                { label: 'Email', value: inbound.from },
                {
                  label: linked ? 'Empresa' : 'Posible',
                  value: company ? (
                    <RecordLink hint="Abrir ficha de cliente" onOpen={() => openCustomer(company)}>
                      {company}
                    </RecordLink>
                  ) : (
                    'Sin coincidencias'
                  ),
                },
                { label: 'Categoría', value: linked?.category ?? '—' },
              ]}
            />
          </Card>
        </div>
      </div>

      <LinkDialog
        open={linking}
        active={active}
        inbound={inbound}
        onClose={() => setLinking(false)}
        onLink={(link) => {
          linkInbound(link);
          setLinking(false);
          toast.add({
            title: `Contacto vinculado a ${link.company}`,
            description: `${link.contact.name} · ${inbound.code} queda como «${link.category}».`,
            tone: 'success',
            action: { label: 'Ver cliente', onClick: () => openCustomer(link.company) },
          });
        }}
      />
    </article>
  );
}

interface LinkDialogProps {
  open: boolean;
  active: boolean;
  inbound: InboundCase;
  onClose: () => void;
  onLink: (link: Parameters<Workspace['linkInbound']>[0]) => void;
}

function LinkDialog({ open, active, inbound, onClose, onLink }: LinkDialogProps) {
  const formId = useId();
  return (
    <Dialog
      open={open}
      active={active}
      onClose={onClose}
      dismissible={false}
      title="Vincular contacto"
      description={`Remitente de ${inbound.code}`}
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} icon="check">
            Vincular contacto
          </Button>
        </>
      }
    >
      <LinkForm id={formId} inbound={inbound} onLink={onLink} />
    </Dialog>
  );
}

function LinkForm({ id, inbound, onLink }: { id: string; inbound: InboundCase; onLink: LinkDialogProps['onLink'] }) {
  const [company, setCompany] = useState<string | null>(inbound.suggested);
  const [typed, setTyped] = useState('');
  const [form, setForm] = useState({ newCompany: '', name: '', email: inbound.from, role: '', plant: '', phone: '' });
  const [category, setCategory] = useState('');
  const [tried, setTried] = useState(false);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const creating = company === NEW;
  // El alta lleva el texto buscado: así sigue en la lista aunque no coincida ninguna empresa.
  const query = typed.startsWith(NEW) || COMPANIES.some((c) => same(c, typed)) ? '' : typed.trim();
  const items: ComboboxItem[] = [{ value: NEW, label: query ? `${NEW}: ${query}` : NEW }, ...COMPANIES.map((c) => ({ value: c, label: c }))];

  const errors = {
    company: company ? undefined : 'Elige una empresa o crea una nueva.',
    newCompany: !creating ? undefined : !form.newCompany.trim() ? 'Escribe el nombre de la empresa.' : COMPANIES.some((c) => same(c, form.newCompany)) ? 'Ya existe: elígela en la lista.' : undefined,
    name: form.name.trim() ? undefined : 'Escribe el nombre del contacto.',
    email: /^\S+@\S+\.\S+$/.test(form.email.trim()) ? undefined : 'Escribe un email completo, como nombre@empresa.com.',
    category: category ? undefined : 'Elige una categoría.',
  };
  const shown = tried ? errors : ({} as Partial<typeof errors>);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (Object.values(errors).some(Boolean)) {
      setTried(true);
      return;
    }
    const clean = (k: keyof typeof form) => form[k].trim();
    onLink({
      company: creating ? clean('newCompany') : company!,
      category,
      contact: { name: clean('name'), email: clean('email'), role: clean('role'), plant: clean('plant'), phone: clean('phone') },
    });
  };

  return (
    <form id={id} className="co-demo-link" noValidate onSubmit={submit}>
      <Combobox
        label="Empresa"
        fieldClassName="co-demo-link__wide"
        items={items}
        value={company}
        onValueChange={(v) => {
          setCompany(v);
          if (v === NEW) setForm((f) => ({ ...f, newCompany: f.newCompany || query }));
        }}
        onInputValueChange={setTyped}
        icon="building-2"
        hint={!creating && company !== null && company === inbound.suggested ? `Coincide con el dominio ${inbound.from.split('@')[1]}` : undefined}
        error={shown.company}
      />
      {creating ? <Input label="Nombre de la nueva empresa" fieldClassName="co-demo-link__wide" value={form.newCompany} onChange={set('newCompany')} error={shown.newCompany} required /> : null}
      <Input label="Nombre" value={form.name} onChange={set('name')} error={shown.name} autoComplete="off" required />
      <Input label="Email" type="email" value={form.email} onChange={set('email')} error={shown.email} autoComplete="off" required />
      <Input label="Cargo" placeholder="Jefatura de turno" value={form.role} onChange={set('role')} />
      <Input label="Planta" placeholder="Planta 1" value={form.plant} onChange={set('plant')} />
      <Input label="Teléfono" type="tel" value={form.phone} onChange={set('phone')} autoComplete="off" />
      <Select label="Categoría del caso" placeholder="Elige una categoría" options={CATEGORIES} value={category} onValueChange={setCategory} error={shown.category} required />
    </form>
  );
}

/** Aviso de la WorkspaceBar mientras queda un email por identificar. */
export function InboundNotice({ onOpen }: { onOpen: () => void }) {
  return (
    <Button variant="ghost" size="sm" className="co-demo-workspace__notice co-demo-iconize" onClick={onOpen} icon={<Icon name="mail" size="sm" />}>
      Email sin vincular
    </Button>
  );
}

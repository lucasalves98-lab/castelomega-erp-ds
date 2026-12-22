import { useState, type FormEvent, type ReactNode } from 'react';
import { Input, Select } from '@ds';
import { DECISION_ROLES, type DecisionRole } from './accounts';
import type { NewContact } from './useWorkspace';

export const isEmail = (text: string) => /^\S+@\S+\.\S+$/.test(text.trim());

interface ContactFormProps {
  id: string;
  email?: string;
  plants: readonly string[];
  /** Campos previos (la empresa, en el triaje). */
  before?: ReactNode;
  after?: ReactNode;
  /** `false` si algún campo ajeno a este formulario no es válido. */
  ready?: boolean;
  onAttempt?: () => void;
  onSave: (contact: NewContact) => void;
}

/** Alta de contacto: la misma en el triaje de un email y en la ficha del cliente. */
export function ContactForm({ id, email = '', plants, before, after, ready = true, onAttempt, onSave }: ContactFormProps) {
  const [form, setForm] = useState({ name: '', email, job: '', phone: '' });
  const [plant, setPlant] = useState('');
  const [role, setRole] = useState<DecisionRole>('Técnico');
  const [tried, setTried] = useState(false);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const errors = { name: form.name.trim() ? undefined : 'Escribe el nombre del contacto.', email: isEmail(form.email) ? undefined : 'Escribe un email completo, como nombre@empresa.com.' };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onAttempt?.();
    setTried(true);
    if (errors.name || errors.email || !ready) return;
    onSave({ name: form.name.trim(), email: form.email.trim(), job: form.job.trim(), phone: form.phone.trim(), plant: plants.includes(plant) ? plant : '', role });
  };

  return (
    <form id={id} className="co-demo-link" noValidate onSubmit={submit}>
      {before}
      <Input label="Nombre" value={form.name} onChange={set('name')} error={tried ? errors.name : undefined} autoComplete="off" required />
      <Input label="Email" type="email" value={form.email} onChange={set('email')} error={tried ? errors.email : undefined} autoComplete="off" required />
      <Input label="Cargo" placeholder="Jefatura de turno" value={form.job} onChange={set('job')} />
      <Select label="Planta / Centro" value={plant} onValueChange={setPlant} placeholder="Sin asignar" options={[...plants]} disabled={plants.length === 0} />
      <Input label="Teléfono" type="tel" value={form.phone} onChange={set('phone')} autoComplete="off" />
      <Select label="Rol de decisión" value={role} onValueChange={(v) => setRole(v as DecisionRole)} options={[...DECISION_ROLES]} />
      {after}
    </form>
  );
}

import { useCallback, useState } from 'react';
import { CASES, type CaseRecord } from './caseData';
import { caseFromCode, companyByEmail, type Contact } from './directory';

/** Email entrante en cola departamental, de un remitente que no está en el directorio. */
export interface InboundCase {
  code: string;
  queue: string;
  from: string;
  /** Empresa cuyo dominio coincide con el del remitente. */
  suggested: string | null;
  subject: string;
  body: readonly string[];
  attachment: string;
  when: string;
  /** Resultado del triaje; `null` mientras nadie lo vincula. */
  linked: { company: string; contact: Contact; category: string } | null;
}

export type WorkspaceTab =
  | { kind: 'case'; id: string; label: string; record: CaseRecord }
  | { kind: 'customer'; id: string; label: string; name: string; opener: string | null }
  | { kind: 'material'; id: string; label: string; reference: string; opener: string | null }
  | { kind: 'inbound'; id: string; label: string };

export interface Workspace {
  tabs: readonly WorkspaceTab[];
  activeId: string | null;
  inbound: InboundCase;
  /** Contactos dados de alta en esta sesión, por empresa. */
  added: Readonly<Record<string, readonly Contact[]>>;
  focus: (id: string) => void;
  /** Abre (o enfoca) un expediente; admite solo el código o datos parciales. */
  openCase: (patch: Partial<CaseRecord> & { code: string }) => void;
  openCustomer: (name: string) => void;
  openMaterial: (reference: string) => void;
  openInbound: () => void;
  close: (id: string) => void;
  linkInbound: (link: { company: string; category: string; contact: Omit<Contact, 'id' | 'isNew'> }) => void;
}

const FROM = 'j.garcia@cliente014.example';
const INBOUND: InboundCase = {
  code: 'CASO-2026-0192',
  queue: 'Cola SAT Electrónica',
  from: FROM,
  suggested: companyByEmail(FROM),
  subject: 'Fallo F29 en la línea 2, ¿podéis revisar la tarjeta?',
  body: [
    'Buenos días:',
    'Desde esta mañana el accionamiento de la línea 2 da fallo F29 al arrancar en carga. Hemos cambiado la tarjeta de regulación por la de repuesto y con esa funciona, así que os mandaríamos la averiada.',
    '¿Me confirmáis cómo enviarla y qué plazo tenéis? Adjunto foto de la placa.',
  ],
  attachment: 'placa-regulacion.jpg · 1,8 MB',
  when: '22/12/2026 · 08:47',
  linked: null,
};

interface State {
  tabs: WorkspaceTab[];
  activeId: string | null;
  inbound: InboundCase;
  added: Record<string, Contact[]>;
}

const caseTab = (record: CaseRecord): WorkspaceTab => ({ kind: 'case', id: record.code, label: record.code, record });

/** Pestañas de la WorkspaceBar y triaje. Vive en App para no perderse al cambiar de vista. */
export function useWorkspace(): Workspace {
  const [state, setState] = useState<State>(() => ({ tabs: CASES.map(caseTab), activeId: CASES[0]!.code, inbound: INBOUND, added: {} }));

  /** Enfoca la pestaña si ya existe; si no, la crea al final. */
  const show = useCallback((id: string, create: (opener: string | null) => WorkspaceTab) => {
    setState((s) => ({ ...s, activeId: id, tabs: s.tabs.some((t) => t.id === id) ? s.tabs : [...s.tabs, create(s.activeId)] }));
  }, []);
  const focus = useCallback((id: string) => setState((s) => ({ ...s, activeId: id })), []);
  const openCase = useCallback<Workspace['openCase']>((patch) => show(patch.code, () => caseTab({ ...caseFromCode(patch.code), ...patch })), [show]);
  const openCustomer = useCallback((name: string) => show(`CLI·${name}`, (opener) => ({ kind: 'customer', id: `CLI·${name}`, label: `CLI · ${name}`, name, opener })), [show]);
  const openMaterial = useCallback((reference: string) => show(`REF·${reference}`, (opener) => ({ kind: 'material', id: `REF·${reference}`, label: `REF · ${reference}`, reference, opener })), [show]);
  const openInbound = useCallback(() => show(INBOUND.code, () => ({ kind: 'inbound', id: INBOUND.code, label: INBOUND.code })), [show]);

  const close = useCallback((id: string) => {
    setState((s) => {
      const i = s.tabs.findIndex((t) => t.id === id);
      const closed = s.tabs[i];
      const tabs = s.tabs.filter((t) => t.id !== id);
      if (s.activeId !== id) return { ...s, tabs };
      // Una ficha vuelve a la pestaña desde la que se abrió; el resto, a su vecina.
      const opener = closed && 'opener' in closed ? tabs.find((t) => t.id === closed.opener) : undefined;
      return { ...s, tabs, activeId: (opener ?? tabs[i] ?? tabs[i - 1])?.id ?? null };
    });
  }, []);

  const linkInbound = useCallback<Workspace['linkInbound']>(({ company, category, contact }) => {
    setState((s) => {
      const saved: Contact = { ...contact, id: `new-${s.inbound.code}`, isNew: true };
      return { ...s, inbound: { ...s.inbound, linked: { company, category, contact: saved } }, added: { ...s.added, [company]: [...(s.added[company] ?? []), saved] } };
    });
  }, []);

  return { ...state, focus, openCase, openCustomer, openMaterial, openInbound, close, linkInbound };
}

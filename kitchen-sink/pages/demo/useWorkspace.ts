import { useCallback, useMemo, useState } from 'react';
import { seedAccount, type Account, type AccountNote, type Contact, type Plant } from './accounts';
import { CASES, type CaseRecord } from './caseData';
import { advanceSupport, categorizeCase, closeSupport, KINDS, NOW, transferCase, transformSupport, type CaseKind, type Queue, type SupportDraft, type SupportTarget, type TypedKind } from './caseFlow';
import { num, type CaseRow } from './history';
import { caseForContact, caseFromCode, INBOUND, INBOUND_ID, liveLedger, SUPPORT_CASE } from './records';
import type { Role } from './roles';

export type WorkspaceTab =
  | { kind: 'case'; id: string; label: string; record: CaseRecord }
  | { kind: 'customer'; id: string; label: string; name: string; opener: string | null }
  | { kind: 'material'; id: string; label: string; reference: string; opener: string | null };

type TabState = { kind: 'case'; id: string } | { kind: 'customer'; id: string; name: string; opener: string | null } | { kind: 'material'; id: string; reference: string; opener: string | null };

export interface NewContact {
  name: string;
  job: string;
  plant: string;
  role: Contact['role'];
  email: string;
  phone: string;
}

export interface Workspace {
  tabs: readonly WorkspaceTab[];
  activeId: string | null;
  role: Role;
  setRole: (role: Role) => void;
  /** Todos los casos, con los abiertos en su estado actual. */
  ledger: readonly CaseRow[];
  /** Queda un email entrante de un contacto sin registrar. */
  inboundPending: boolean;
  focus: (id: string) => void;
  close: (id: string) => void;
  /** Abre (o enfoca) un caso por su código actual o por uno anterior. */
  openCase: (code: string) => void;
  openCustomer: (name: string) => void;
  openMaterial: (reference: string) => void;
  openInbound: () => void;

  linkContact: (id: string, company: string, contact: NewContact, category: TypedKind | null) => void;
  categorize: (id: string, kind: TypedKind) => void;
  transfer: (id: string, queue: Queue, reason: string) => void;
  advance: (id: string) => void;
  resolveSupport: (id: string, draft: SupportDraft) => void;
  transform: (id: string, target: SupportTarget, queue: Queue, draft: SupportDraft) => void;
  newCase: (company: string, contact: Contact) => void;

  account: (name: string) => Account;
  addContact: (company: string, contact: NewContact) => void;
  saveNotes: (company: string, change: (notes: readonly AccountNote[]) => readonly AccountNote[]) => void;
  saveCompany: (company: string, data: Record<string, string>, plants: readonly Plant[]) => void;
}

interface State {
  cases: Readonly<Record<string, CaseRecord>>;
  tabs: TabState[];
  activeId: string | null;
  accounts: Readonly<Record<string, Account>>;
  role: Role;
  /** Siguiente número libre de cada serie. */
  next: Readonly<Record<string, number>>;
}

const START: CaseRecord[] = [...CASES, SUPPORT_CASE];
const INITIAL: State = {
  cases: Object.fromEntries([...START, INBOUND].map((c) => [c.id, c])),
  tabs: START.map((c) => ({ kind: 'case', id: c.id })),
  activeId: CASES[0]!.id,
  accounts: {},
  role: 'Dirección',
  next: { CASO: 193, SUP: 43, RMA: 187, COM: 141, INT: 59, REC: 7 },
};

const seeds = new Map<string, Account>();
const seeded = (name: string): Account => {
  if (!seeds.has(name)) seeds.set(name, seedAccount(name));
  return seeds.get(name)!;
};
const accountIn = (s: State, name: string): Account => s.accounts[name] ?? seeded(name);

/** Reserva el siguiente código de la serie de un tipo. */
function take(s: State, kind: CaseKind): [code: string, next: State['next']] {
  const { prefix } = KINDS[kind];
  const n = s.next[prefix]!;
  return [`${prefix}-2026-${num(n)}`, { ...s.next, [prefix]: n + 1 }];
}
const withCase = (s: State, c: CaseRecord): State => ({ ...s, cases: { ...s.cases, [c.id]: c } });
const withTab = (s: State, tab: TabState): State => ({ ...s, activeId: tab.id, tabs: s.tabs.some((t) => t.id === tab.id) ? s.tabs : [...s.tabs, tab] });
const withAccount = (s: State, name: string, patch: Partial<Account>): State => ({ ...s, accounts: { ...s.accounts, [name]: { ...accountIn(s, name), ...patch } } });
const typed = (s: State, id: string, kind: TypedKind): State => {
  const [code, next] = take(s, kind);
  return { ...withCase(s, categorizeCase(s.cases[id]!, kind, code)), next };
};

/** Estado vivo de la Consola: casos, clientes, rol y pestañas. Vive en App para no perderse al cambiar de vista. */
export function useWorkspace(): Workspace {
  const [state, setState] = useState<State>(INITIAL);
  const { cases, activeId, role } = state;

  const openCase = useCallback((code: string) => {
    setState((s) => {
      const open = Object.values(s.cases).find((c) => c.code === code || c.previousCodes.includes(code));
      const record = open ?? caseFromCode(code);
      return withTab(open ? s : withCase(s, record), { kind: 'case', id: record.id });
    });
  }, []);
  const openCustomer = useCallback((name: string) => setState((s) => withTab(s, { kind: 'customer', id: `CLI·${name}`, name, opener: s.activeId })), []);
  const openMaterial = useCallback((reference: string) => setState((s) => withTab(s, { kind: 'material', id: `REF·${reference}`, reference, opener: s.activeId })), []);

  const actions = useMemo(
    () => ({
      openCase,
      openCustomer,
      openMaterial,
      openInbound: () => openCase(INBOUND_ID),
      setRole: (next: Role) => setState((s) => ({ ...s, role: next })),
      focus: (id: string) => setState((s) => ({ ...s, activeId: id })),
      close: (id: string) =>
        setState((s) => {
          const i = s.tabs.findIndex((t) => t.id === id);
          const closed = s.tabs[i];
          const tabs = s.tabs.filter((t) => t.id !== id);
          if (s.activeId !== id) return { ...s, tabs };
          // Una ficha vuelve a la pestaña desde la que se abrió; el resto, a su vecina.
          const opener = closed && closed.kind !== 'case' ? tabs.find((t) => t.id === closed.opener) : undefined;
          return { ...s, tabs, activeId: (opener ?? tabs[i] ?? tabs[i - 1])?.id ?? null };
        }),

      linkContact: (id: string, company: string, contact: NewContact, category: TypedKind | null) =>
        setState((s) => {
          const account = accountIn(s, company);
          const saved: Contact = { ...contact, id: `new${account.contacts.length}`, active: true, isNew: true };
          const c = s.cases[id]!;
          const linked: CaseRecord = {
            ...c,
            sender: null,
            customer: { name: company, tier: account.data['tier']!, contact: saved.name, phone: saved.phone, email: saved.email },
            owners: { ...c.owners, commercial: account.data['owner']! },
            log: [{ id: `l${c.log.length + 1}`, when: NOW, icon: 'users', title: `Contacto vinculado: ${saved.name}`, actor: 'Tú', detail: company }, ...c.log],
          };
          const done = withAccount(withCase(s, linked), company, { contacts: [saved, ...account.contacts] });
          return category ? typed(done, id, category) : done;
        }),
      categorize: (id: string, kind: TypedKind) => setState((s) => typed(s, id, kind)),
      transfer: (id: string, queue: Queue, reason: string) => setState((s) => withCase(s, transferCase(s.cases[id]!, queue, reason))),
      advance: (id: string) => setState((s) => withCase(s, advanceSupport(s.cases[id]!))),
      resolveSupport: (id: string, draft: SupportDraft) => setState((s) => withCase(s, closeSupport(s.cases[id]!, draft))),
      transform: (id: string, target: SupportTarget, queue: Queue, draft: SupportDraft) =>
        setState((s) => {
          const [code, next] = take(s, target);
          return { ...withCase(s, transformSupport(s.cases[id]!, target, queue, draft, code)), next };
        }),
      newCase: (company: string, contact: Contact) =>
        setState((s) => {
          const [code, next] = take(s, 'sin_categorizar');
          const record = caseForContact(code, accountIn(s, company), contact);
          return { ...withTab(withCase(s, record), { kind: 'case', id: record.id }), next };
        }),

      addContact: (company: string, contact: NewContact) =>
        setState((s) => {
          const { contacts } = accountIn(s, company);
          return withAccount(s, company, { contacts: [{ ...contact, id: `new${contacts.length}`, active: true, isNew: true }, ...contacts] });
        }),
      saveNotes: (company: string, change: (notes: readonly AccountNote[]) => readonly AccountNote[]) => setState((s) => withAccount(s, company, { notes: change(accountIn(s, company).notes) })),
      saveCompany: (company: string, data: Record<string, string>, plants: readonly Plant[]) => setState((s) => withAccount(s, company, { data, plants })),
    }),
    [openCase, openCustomer, openMaterial],
  );

  const ledger = useMemo(() => liveLedger(Object.values(cases)), [cases]);
  const tabs = state.tabs.map((t): WorkspaceTab =>
    t.kind === 'case' ? { ...t, label: cases[t.id]!.code, record: cases[t.id]! } : t.kind === 'customer' ? { ...t, label: `CLI · ${t.name}` } : { ...t, label: `REF · ${t.reference}` },
  );
  return { ...actions, tabs, activeId, role, ledger, inboundPending: cases[INBOUND_ID]!.sender !== null, account: (name) => accountIn(state, name) };
}

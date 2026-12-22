import { useCallback, useState } from 'react';
import { CASES, makeCase, type CaseRecord } from './caseData';

export interface Workspace {
  tabs: readonly CaseRecord[];
  activeCode: string | null;
  /** Abre (o enfoca) un expediente; acepta datos parciales de una fila de Objetos. */
  open: (patch: Partial<CaseRecord> & { code: string }) => void;
  close: (code: string) => void;
}

/** Expedientes abiertos en la WorkspaceBar. Vive en App para no perderse al cambiar de vista. */
export function useWorkspace(): Workspace {
  const [state, setState] = useState<{ tabs: CaseRecord[]; activeCode: string | null }>({ tabs: CASES, activeCode: CASES[0]!.code });
  const open = useCallback<Workspace['open']>((patch) => {
    setState((s) =>
      s.tabs.some((t) => t.code === patch.code)
        ? { ...s, activeCode: patch.code }
        : { tabs: [...s.tabs, CASES.find((c) => c.code === patch.code) ?? makeCase(patch)], activeCode: patch.code },
    );
  }, []);
  const close = useCallback((code: string) => {
    setState((s) => {
      const i = s.tabs.findIndex((t) => t.code === code);
      const tabs = s.tabs.filter((t) => t.code !== code);
      return { tabs, activeCode: s.activeCode === code ? ((tabs[i] ?? tabs[i - 1])?.code ?? null) : s.activeCode };
    });
  }, []);
  return { ...state, open, close };
}

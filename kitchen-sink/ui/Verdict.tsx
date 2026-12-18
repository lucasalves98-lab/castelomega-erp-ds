import { CheckCircleIcon, XCircleIcon } from '@phosphor-icons/react';

/** Resultado de una comprobación: icono + verbo, nunca solo color (DESIGN.md §3.5). */
export function Verdict({ ok, children }: { ok: boolean; children?: string }) {
  return (
    <span className={`co-ks-verdict co-ks-verdict--${ok ? 'ok' : 'fail'}`}>
      {ok ? <CheckCircleIcon size={14} weight="fill" aria-hidden /> : <XCircleIcon size={14} weight="fill" aria-hidden />}
      {children ?? (ok ? 'Cumple' : 'No cumple')}
    </span>
  );
}

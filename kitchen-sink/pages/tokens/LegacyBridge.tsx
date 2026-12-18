import { BridgeIcon } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { LEGACY_TOKENS, type LegacyGroup, type LegacyToken } from '@ds';
import { useCssVars } from '../../lib/useCssVars';
import { Section } from '../../ui/Section';
import { Verdict } from '../../ui/Verdict';

const GROUPS = [...new Set(LEGACY_TOKENS.map((t) => t.group))] as LegacyGroup[];

function Preview({ token }: { token: LegacyToken }) {
  const v = `var(${token.v1})`;
  switch (token.kind) {
    case 'color':
      return <span className="co-ks-swatch" style={{ background: v }} aria-hidden />;
    case 'shadow':
      return <span className="co-ks-swatch co-ks-swatch--shadow" style={{ boxShadow: v }} aria-hidden />;
    case 'length':
      return <span className="co-ks-length" style={{ width: `min(${v}, 64px)` }} aria-hidden />;
    case 'font':
      return <span style={{ font: v }}>Aa 0123</span>;
    case 'font-family':
      return <span style={{ fontFamily: v }}>Aa 0123</span>;
  }
}

export function LegacyBridge({ revision }: { revision: string }) {
  const names = useMemo(() => LEGACY_TOKENS.flatMap((t) => [t.v1, t.v2]), []);
  const vars = useCssVars(names, revision);
  const [group, setGroup] = useState<LegacyGroup | 'todos'>('todos');

  const resolved = LEGACY_TOKENS.filter((t) => vars[t.v1] !== undefined && vars[t.v1] !== '' && vars[t.v1] === vars[t.v2]).length;
  const rows = group === 'todos' ? LEGACY_TOKENS : LEGACY_TOKENS.filter((t) => t.group === group);
  const ok = resolved === LEGACY_TOKENS.length;

  return (
    <Section
      id="legacy"
      title="Puente legacy v1 → v2"
      icon={<BridgeIcon size={15} />}
      aside={<Verdict ok={ok}>{`${resolved}/${LEGACY_TOKENS.length} resueltos`}</Verdict>}
      intro="03-legacy-bridge.css mapea las 80 variables de v1 a tokens v2. Cada fila compara el valor computado del alias v1 con el del token v2 en el tema activo; la muestra se pinta con la variable v1."
    >
      <div className="co-ks-chips" role="group" aria-label="Filtrar por grupo">
        {(['todos', ...GROUPS] as const).map((g) => (
          <button key={g} type="button" className="co-ks-chip" aria-pressed={group === g} onClick={() => setGroup(g)}>
            {g === 'todos' ? 'Todos' : g.charAt(0).toUpperCase() + g.slice(1)}
            <span className="co-ks-num co-ks-meta">{g === 'todos' ? LEGACY_TOKENS.length : LEGACY_TOKENS.filter((t) => t.group === g).length}</span>
          </button>
        ))}
      </div>

      <table className="co-ks-table co-ks-table--compact co-ks-legacy">
        <thead>
          <tr>
            <th scope="col">Variable v1</th>
            <th scope="col">Token v2</th>
            <th scope="col">Muestra</th>
            <th scope="col">Resolución</th>
            <th scope="col">Nota</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => {
            const match = vars[t.v1] !== undefined && vars[t.v1] !== '' && vars[t.v1] === vars[t.v2];
            return (
              <tr key={t.v1}>
                <td data-label="v1">
                  <code>{t.v1}</code>
                </td>
                <td data-label="v2">
                  <code>{t.v2}</code>
                </td>
                <td data-label="Muestra">
                  <Preview token={t} />
                </td>
                <td data-label="Resolución">
                  <Verdict ok={match}>{match ? 'Resuelve' : 'Sin resolver'}</Verdict>
                </td>
                <td data-label="Nota" className="co-ks-meta">
                  {t.note ?? ''}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Section>
  );
}

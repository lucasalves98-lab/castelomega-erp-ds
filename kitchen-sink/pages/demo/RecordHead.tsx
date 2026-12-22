import { useState, type ReactNode } from 'react';
import { Button, Tabs, type TabItem } from '@ds';
import { useMediaQuery } from './hooks';
import { RoleSelect } from './RoleControl';
import type { Workspace } from './useWorkspace';

interface RecordHeadProps {
  eyebrow: string;
  title: string;
  /** Badges de estado. */
  children?: ReactNode;
  /** Texto del botón de salida (por defecto «Volver»). */
  back?: string;
  onBack: () => void;
  /** Control propio junto al botón de salida. */
  aside?: ReactNode;
}

/** Cabecera de 42px y una línea, común a casos y fichas. */
export function RecordHead({ eyebrow, title, children, back = 'Volver', onBack, aside }: RecordHeadProps) {
  return (
    <header className="co-demo-case__head">
      <span className="co-eyebrow co-demo-case__series">{eyebrow}</span>
      <h1 className="co-demo-case__code">{title}</h1>
      {children}
      <span className="co-demo-case__end">
        {aside}
        <Button variant="secondary" size="sm" icon="arrow-left" className="co-demo-iconize" onClick={onBack}>
          {back}
        </Button>
      </span>
    </header>
  );
}

export interface FileProps {
  active: boolean;
  workspace: Workspace;
  /** Pestaña de origen, si sigue abierta. */
  opener: string | null;
  onList: () => void;
}

interface RecordFileProps extends FileProps {
  kind: 'Cliente' | 'Material';
  title: string;
  badges: ReactNode;
  tabs: TabItem[];
}

/** Armazón de las fichas 360°: cabecera con vista por rol y pestañas con scroll propio. */
export function RecordFile({ active, workspace, opener, onList, kind, title, badges, tabs }: RecordFileProps) {
  const [tab, setTab] = useState(tabs[0]!.value);
  const [visited, setVisited] = useState<readonly string[]>([tab]);
  if (!visited.includes(tab)) setVisited([...visited, tab]);
  const mobile = useMediaQuery('(max-width: 900px)');
  const target = workspace.tabs.find((t) => t.id === opener);
  const role = <RoleSelect role={workspace.role} onRole={workspace.setRole} />;
  // Un cambio de rol puede retirar la pestaña abierta.
  if (!tabs.some((t) => t.value === tab)) setTab(tabs[0]!.value);
  return (
    <article className="co-demo-case" hidden={!active} aria-label={`${kind} ${title}`}>
      <RecordHead eyebrow={kind} title={title} aside={mobile ? null : role} {...(target ? { back: `Volver a ${target.label}`, onBack: () => workspace.focus(target.id) } : { onBack: onList })}>
        {badges}
      </RecordHead>
      {mobile ? <div className="co-demo-case__shortcuts">{role}</div> : null}
      <section className="co-demo-center co-demo-file" aria-label={`Ficha de ${kind.toLowerCase()}`}>
        {/* Las visitadas siguen montadas: volver no pierde filtros ni ediciones a medias. */}
        <Tabs label={`Secciones de ${title}`} value={tab} onChange={setTab} items={tabs.map(({ content, ...t }) => (visited.includes(t.value) || t.value === tab ? { ...t, content } : t))} />
      </section>
    </article>
  );
}

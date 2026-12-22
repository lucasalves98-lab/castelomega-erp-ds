import type { ReactNode } from 'react';
import { Button } from '@ds';

interface RecordHeadProps {
  eyebrow: string;
  title: string;
  /** Badges de estado. */
  children?: ReactNode;
  /** Texto del botón de salida (por defecto «Volver»). */
  back?: string;
  onBack: () => void;
}

/** Cabecera de 42px y una línea, común a expedientes, casos y fichas. */
export function RecordHead({ eyebrow, title, children, back = 'Volver', onBack }: RecordHeadProps) {
  return (
    <header className="co-demo-case__head">
      <span className="co-eyebrow co-demo-case__series">{eyebrow}</span>
      <h1 className="co-demo-case__code">{title}</h1>
      {children}
      <Button variant="secondary" size="sm" icon="arrow-left" className="co-demo-case__back co-demo-iconize" onClick={onBack}>
        {back}
      </Button>
    </header>
  );
}

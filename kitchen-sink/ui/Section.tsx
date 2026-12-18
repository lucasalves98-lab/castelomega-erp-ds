import type { ReactNode } from 'react';

interface SectionProps {
  id: string;
  title: string;
  icon: ReactNode;
  /** Texto breve a la derecha de la cabecera (p. ej. un resultado). */
  aside?: ReactNode;
  intro?: ReactNode;
  children: ReactNode;
}

/** Tarjeta de sección con cabecera fina de 36–38px (CLAUDE.md §4.4). */
export function Section({ id, title, icon, aside, intro, children }: SectionProps) {
  return (
    <section className="co-ks-card" id={id} aria-labelledby={`${id}-title`}>
      <header className="co-ks-card__header">
        <span className="co-ks-card__icon" aria-hidden>
          {icon}
        </span>
        <h2 className="co-ks-card__title" id={`${id}-title`}>
          {title}
        </h2>
        {aside ? <div className="co-ks-card__aside">{aside}</div> : null}
      </header>
      <div className="co-ks-card__body">
        {intro ? <p className="co-ks-card__intro">{intro}</p> : null}
        {children}
      </div>
    </section>
  );
}

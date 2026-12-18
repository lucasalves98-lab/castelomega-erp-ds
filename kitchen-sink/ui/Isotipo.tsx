interface IsotipoProps {
  size?: number;
  title?: string;
}

/**
 * Fallback SVG del isotipo (CLAUDE.md §5): disco rojo #e51b24, trazo en «C»
 * inclinado y omega grafito #454344, ambos con contorno blanco. En Fase 3
 * el componente Logo conmuta a los PNG oficiales de assets/logos/.
 */
export function Isotipo({ size = 24, title = 'CastelOmega' }: IsotipoProps) {
  return (
    <svg
      className="co-ks-isotipo"
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={title}
      data-co-red="isotipo"
    >
      <circle cx="50" cy="50" r="50" fill="var(--co-logo-red)" />
      <g stroke="oklch(0.990 0 0)" strokeWidth="2.4" strokeLinejoin="round" paintOrder="stroke">
        <path d="M29.5 23.5 H40.5 L27.6 58.6 H40.2 L37.6 71.5 H19.5 Q12.4 71.5 14.6 64.8 Z" fill="var(--co-logo-red)" />
        <path
          d="M41.5 71.5 V64.4 H53.6 A21 21 0 1 1 74.4 64.4 H87 V71.5 H66.4 V55.2 A9.2 9.2 0 1 0 61.6 55.2 V71.5 Z"
          fill="var(--co-logo-graphite)"
        />
      </g>
    </svg>
  );
}

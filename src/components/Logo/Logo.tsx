import type { CSSProperties, ImgHTMLAttributes } from 'react';
import { cx } from '../_shared/utils';

export type LogoVariant = 'horizontal' | 'stacked' | 'isotipo';
/** `white` sobre fondos oscuros · `ink` sobre papel · `auto` sigue al tema (v2). */
export type LogoTone = 'white' | 'ink' | 'auto';

export interface LogoProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'height'> {
  variant?: LogoVariant | undefined;
  tone?: LogoTone | undefined;
  height?: number | undefined;
  /** URL de un PNG oficial. Si se omite y `LOGO_SOURCES` no tiene archivo, se pinta el fallback SVG. */
  src?: string | undefined;
}

/**
 * Archivos oficiales (Fase 3, `assets/logos/`). Vacíos en Fases 1–2: el
 * componente usa el fallback SVG. Rellenar estas rutas conmuta a los PNG sin
 * tocar a los consumidores (CLAUDE.md §5).
 */
export const LOGO_SOURCES: Record<'horizontal-white' | 'horizontal-ink' | 'stacked-white' | 'stacked-ink' | 'isotipo', string> = {
  'horizontal-white': '',
  'horizontal-ink': '',
  'stacked-white': '',
  'stacked-ink': '',
  isotipo: '',
};

/** Isotipo: disco #e51b24, trazo en «C» y omega grafito #454344, con contorno blanco. */
export function Isotipo({ size, title }: { size: number; title?: string | undefined }) {
  return (
    <svg
      className="co-logo__mark"
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      aria-label={title}
      data-co-red="isotipo"
      focusable="false"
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

/** Logo · isotipo + wordmark técnico. PNG oficial si hay `src`; si no, fallback SVG fiel. */
export function Logo({ variant = 'horizontal', tone = 'auto', height = 28, src, alt = 'CastelOmega', className, style, ...rest }: LogoProps) {
  const key = variant === 'isotipo' ? 'isotipo' : `${variant}-${tone === 'auto' ? 'ink' : tone}`;
  const file = src || LOGO_SOURCES[key as keyof typeof LOGO_SOURCES];
  if (file) {
    return (
      <img
        src={file}
        alt={alt}
        height={height}
        className={cx('co-logo', `co-logo--${variant}`, className)}
        style={{ height, ...style }}
        {...rest}
      />
    );
  }
  const mark = variant === 'stacked' ? height * 0.62 : height;
  return (
    <span
      role="img"
      aria-label={alt}
      className={cx('co-logo', `co-logo--${variant}`, `co-logo--${tone}`, className)}
      style={{ '--co-logo-h': `${height}px`, ...style } as CSSProperties}
      id={rest.id}
      title={rest.title}
    >
      <Isotipo size={mark} />
      {variant !== 'isotipo' && (
        <span className="co-logo__word" aria-hidden="true">
          Castel<b>Omega</b>
        </span>
      )}
    </span>
  );
}

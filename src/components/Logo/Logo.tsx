import { useState, type CSSProperties, type ImgHTMLAttributes, type ReactEventHandler } from 'react';
import isotipoPng from '../../../assets/logos/castelomega-isotipo.png';
import horizontalInk from '../../../assets/logos/castelomega-logo-horizontal-ink.png';
import horizontalWhite from '../../../assets/logos/castelomega-logo-horizontal-white.png';
import stackedInk from '../../../assets/logos/castelomega-logo-stacked-ink.png';
import stackedWhite from '../../../assets/logos/castelomega-logo-stacked-white.png';
import { cx } from '../_shared/utils';

export type LogoVariant = 'horizontal' | 'stacked' | 'isotipo';
/**
 * `white`: siempre el PNG de wordmark blanco (fondos oscuros).
 * `ink` · `auto`: siguen al tema del ancestro `[data-theme]` más cercano
 * (tinta sobre claro, blanco sobre oscuro): un wordmark en tinta sobre grafito
 * sería ilegible.
 */
export type LogoTone = 'white' | 'ink' | 'auto';

export interface LogoProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'height'> {
  variant?: LogoVariant | undefined;
  tone?: LogoTone | undefined;
  height?: number | undefined;
  /** URL propia: sustituye al PNG oficial. Si no carga, se pinta el respaldo SVG. */
  src?: string | undefined;
}

/** PNG oficiales de `assets/logos/` (Vite los sirve con hash). */
export const LOGO_SOURCES: Record<'horizontal-white' | 'horizontal-ink' | 'stacked-white' | 'stacked-ink' | 'isotipo', string> = {
  'horizontal-white': horizontalWhite,
  'horizontal-ink': horizontalInk,
  'stacked-white': stackedWhite,
  'stacked-ink': stackedInk,
  isotipo: isotipoPng,
};

/** Ancho / alto de los PNG oficiales: reserva el hueco antes de que carguen. */
const RATIO: Record<LogoVariant, number> = { horizontal: 3136 / 547, stacked: 1568 / 741, isotipo: 558 / 559 };

/** Respaldo SVG del isotipo: disco #e51b24, trazo en «C» y omega grafito #454344, con contorno blanco. */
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

/**
 * Logo · PNG oficial de CastelOmega (horizontal, apilado o isotipo). El SVG
 * solo aparece como respaldo de seguridad si el archivo no llega a cargar.
 */
export function Logo({ variant = 'horizontal', tone = 'auto', height = 28, src, alt = 'CastelOmega', className, style, onError, ...rest }: LogoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const followsTheme = !src && variant !== 'isotipo' && tone !== 'white';
  const key = variant === 'isotipo' ? variant : (`${variant}-${tone === 'white' ? 'white' : 'ink'}` as const);
  const file = src || LOGO_SOURCES[key];
  const classes = cx('co-logo', `co-logo--${variant}`, `co-logo--${tone}`, className);
  const handleError: ReactEventHandler<HTMLImageElement> = (e) => {
    setFailedSrc(file);
    onError?.(e);
  };

  if (failedSrc === file) {
    const mark = variant === 'stacked' ? height * 0.62 : height;
    return (
      <span
        role="img"
        aria-label={alt}
        className={cx(classes, 'co-logo--fallback')}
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

  // Con `src` propio no se conoce la proporción: el ancho lo da el archivo.
  const box = { height, width: src ? undefined : Math.round(height * RATIO[variant]) };
  if (!followsTheme) {
    return (
      <img
        src={file}
        alt={alt}
        className={classes}
        data-co-red={variant === 'isotipo' ? 'isotipo' : undefined}
        {...box}
        style={{ ...box, ...style }}
        onError={handleError}
        {...rest}
      />
    );
  }
  // Las dos versiones van en el DOM y el CSS muestra la del tema; `lazy` evita
  // descargar la oculta.
  return (
    <span {...rest} role="img" aria-label={alt} className={classes} style={{ ...box, ...style }}>
      {(['ink', 'white'] as const).map((t) => (
        <img
          key={t}
          src={LOGO_SOURCES[`${variant}-${t}`]}
          alt=""
          loading="lazy"
          decoding="async"
          className={`co-logo__img co-logo__img--${t}`}
          {...box}
          onError={handleError}
        />
      ))}
    </span>
  );
}

import type { CSSProperties, HTMLAttributes } from 'react';
import { cx } from '../_shared/utils';

export interface SkeletonProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'text' | 'rect' | 'circle' | undefined;
  width?: number | string | undefined;
  height?: number | string | undefined;
  /** Nº de líneas (solo `text`); la última, más corta. */
  lines?: number | undefined;
}

const px = (v: number | string | undefined) => (typeof v === 'number' ? `${v}px` : v);

/** Skeleton · marcador de carga con la forma del contenido (no spinners en mitad del contenido). */
export function Skeleton({ variant = 'text', width, height, lines = 1, className, style, ...rest }: SkeletonProps) {
  const base: CSSProperties = { width: px(width), height: px(height), ...style };
  if (variant === 'text' && lines > 1) {
    return (
      <span className={cx('co-skeleton-lines', className)} aria-hidden="true" {...rest}>
        {Array.from({ length: lines }, (_, i) => (
          <span key={i} className="co-skeleton co-skeleton--text" style={{ ...base, width: i === lines - 1 ? '62%' : px(width) }} />
        ))}
      </span>
    );
  }
  return <span className={cx('co-skeleton', `co-skeleton--${variant}`, className)} style={base} aria-hidden="true" {...rest} />;
}

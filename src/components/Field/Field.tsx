import type { ReactNode } from 'react';
import { cx } from '../_shared/utils';
import { Icon } from '../Icon/Icon';

export interface FieldProps {
  id: string;
  label?: ReactNode | undefined;
  hint?: ReactNode | undefined;
  /** Error de validación: borde rojo en el control + icono + mensaje. */
  error?: ReactNode | undefined;
  required?: boolean | undefined;
  className?: string | undefined;
  /** id del label (para controles que no son <input>, p. ej. el trigger de Select). */
  labelId?: string | undefined;
  children?: ReactNode;
}

export const hintId = (id: string) => `${id}-hint`;
export const errorId = (id: string) => `${id}-error`;

export function describedBy(id: string, hint: unknown, error: unknown, extra?: string): string | undefined {
  return cx(extra, Boolean(hint) && !error && hintId(id), Boolean(error) && errorId(id)) || undefined;
}

/** Envoltorio común label / hint / error de los controles de formulario. */
export function Field({ id, label, hint, error, required, className, labelId, children }: FieldProps) {
  return (
    <div className={cx('co-field', Boolean(error) && 'co-field--invalid', className)}>
      {label ? (
        <label className="co-field__label" htmlFor={id} id={labelId}>
          {label}
          {required ? (
            <span className="co-field__req" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      {children}
      {hint && !error ? (
        <span id={hintId(id)} className="co-field__hint">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={errorId(id)} className="co-field__error">
          <Icon name="circle-alert" size="sm" weight="fill" />
          <span>{error}</span>
        </span>
      ) : null}
    </div>
  );
}

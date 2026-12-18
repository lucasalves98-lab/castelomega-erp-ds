import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';
import { cx, type Size } from '../_shared/utils';
import { describedBy, Field } from '../Field/Field';
import { Icon, type IconName } from '../Icon/Icon';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'prefix'> {
  label?: ReactNode | undefined;
  hint?: ReactNode | undefined;
  error?: ReactNode | undefined;
  icon?: IconName | (string & {}) | undefined;
  /** Texto corto antes del valor (p. ej. `€`, `SN`). */
  prefix?: ReactNode | undefined;
  /** Unidad tras el valor (p. ej. `kW`, `h`, `€`). */
  suffix?: ReactNode | undefined;
  size?: Size | undefined;
  multiline?: boolean | undefined;
  /** Monoespaciada para series, referencias y expedientes. */
  mono?: boolean | undefined;
  fieldClassName?: string | undefined;
}

/**
 * Input · control nativo sin estado intermedio: cada pulsación llega tal cual
 * al DOM y a `onChange` (sin debounce), así que una ráfaga de escáner QR no
 * pierde caracteres (CLAUDE.md §4.5).
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, icon, prefix, suffix, size, multiline = false, mono = false, required, id, className, fieldClassName, disabled, ...rest },
  ref,
) {
  const auto = useId();
  const inputId = id ?? `co-input-${auto.replace(/:/g, '')}`;
  const common = {
    id: inputId,
    required,
    disabled,
    className: cx('co-input', mono && 'co-input--mono', className),
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy(inputId, hint, error, rest['aria-describedby']),
  };
  return (
    <Field id={inputId} label={label} hint={hint} error={error} required={required} className={fieldClassName}>
      <div
        className={cx(
          'co-control',
          size && `co-control--${size}`,
          multiline && 'co-control--multiline',
          Boolean(error) && 'co-control--invalid',
          disabled && 'co-control--disabled',
        )}
      >
        {icon && !multiline ? <Icon name={icon} size="sm" className="co-control__icon" /> : null}
        {prefix && !multiline ? <span className="co-control__affix">{prefix}</span> : null}
        {multiline ? (
          <textarea
            ref={ref as unknown as Ref<HTMLTextAreaElement>}
            {...(rest as unknown as InputHTMLAttributes<HTMLTextAreaElement>)}
            {...(common as object)}
          />
        ) : (
          <input ref={ref} {...rest} {...common} />
        )}
        {suffix && !multiline ? <span className="co-control__affix">{suffix}</span> : null}
      </div>
    </Field>
  );
});

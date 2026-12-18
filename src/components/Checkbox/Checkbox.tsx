import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cx, syntheticChange } from '../_shared/utils';
import { Icon } from '../Icon/Icon';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: ReactNode | undefined;
  hint?: ReactNode | undefined;
  indeterminate?: boolean | undefined;
  /** Firma v2: recibe el booleano directamente. */
  onCheckedChange?: ((checked: boolean) => void) | undefined;
}

/**
 * Checkbox · Base UI Checkbox. `onChange(e)` v1 recibe `e.target.checked`.
 * Marcado en grafito (no rojo): el rojo queda para foco e indicadores activos.
 */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  {
    label, hint, indeterminate = false, className, checked, defaultChecked, onChange, onCheckedChange, disabled, readOnly,
    required, name, value, id, title, 'aria-label': ariaLabel, 'aria-describedby': ariaDescribedBy,
  },
  ref,
) {
  const auto = useId().replace(/:/g, '');
  const labelId = `co-check-${auto}-label`;
  const hintId = `co-check-${auto}-hint`;
  return (
    <label className={cx('co-check', disabled && 'co-check--disabled', className)} title={title}>
      <BaseCheckbox.Root
        className="co-check__box"
        {...(checked !== undefined ? { checked: Boolean(checked) } : {})}
        {...(defaultChecked !== undefined ? { defaultChecked: Boolean(defaultChecked) } : {})}
        indeterminate={indeterminate}
        onCheckedChange={(next, details) => {
          onCheckedChange?.(next);
          onChange?.(syntheticChange<HTMLInputElement>({ checked: next, value: value === undefined ? 'on' : String(value), name, id }, details.event));
        }}
        disabled={Boolean(disabled)}
        readOnly={Boolean(readOnly)}
        required={Boolean(required)}
        {...(name !== undefined ? { name } : {})}
        {...(value !== undefined ? { value: String(value) } : {})}
        {...(id !== undefined ? { id } : {})}
        inputRef={ref}
        aria-label={ariaLabel}
        aria-labelledby={label && !ariaLabel ? labelId : undefined}
        aria-describedby={cx(ariaDescribedBy, Boolean(hint) && hintId) || undefined}
      >
        <BaseCheckbox.Indicator className="co-check__indicator" keepMounted>
          <Icon name={indeterminate ? 'minus' : 'check'} size={12} weight="bold" />
        </BaseCheckbox.Indicator>
      </BaseCheckbox.Root>
      {label || hint ? (
        <span className="co-check__text">
          {label ? <span id={labelId}>{label}</span> : null}
          {hint ? (
            <span className="co-check__hint" id={hintId}>
              {hint}
            </span>
          ) : null}
        </span>
      ) : null}
    </label>
  );
});

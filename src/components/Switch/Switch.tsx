import { Switch as BaseSwitch } from '@base-ui/react/switch';
import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cx, syntheticChange } from '../_shared/utils';

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: ReactNode | undefined;
  onCheckedChange?: ((checked: boolean) => void) | undefined;
}

/** Switch · ajuste que se aplica al instante (role="switch"). `onChange(e)` v1 con `e.target.checked`. */
export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  { label, className, checked, defaultChecked, onChange, onCheckedChange, disabled, readOnly, required, name, value, id, title, 'aria-label': ariaLabel },
  ref,
) {
  const auto = useId().replace(/:/g, '');
  const labelId = `co-switch-${auto}-label`;
  return (
    <label className={cx('co-switch', disabled && 'co-check--disabled', className)} title={title}>
      <BaseSwitch.Root
        className="co-switch__track"
        {...(checked !== undefined ? { checked: Boolean(checked) } : {})}
        {...(defaultChecked !== undefined ? { defaultChecked: Boolean(defaultChecked) } : {})}
        onCheckedChange={(next, details) => {
          onCheckedChange?.(next);
          onChange?.(syntheticChange<HTMLInputElement>({ checked: next, value: value === undefined ? 'on' : String(value), name, id }, details.event));
        }}
        disabled={Boolean(disabled)}
        readOnly={Boolean(readOnly)}
        required={Boolean(required)}
        {...(name !== undefined ? { name } : {})}
        {...(id !== undefined ? { id } : {})}
        inputRef={ref}
        aria-label={ariaLabel}
        aria-labelledby={label && !ariaLabel ? labelId : undefined}
      >
        <BaseSwitch.Thumb className="co-switch__thumb" />
      </BaseSwitch.Root>
      {label ? (
        <span className="co-switch__label" id={labelId}>
          {label}
        </span>
      ) : null}
    </label>
  );
});

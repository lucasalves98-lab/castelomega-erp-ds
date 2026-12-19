import { Radio as BaseRadio } from '@base-ui/react/radio';
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import { createContext, forwardRef, useContext, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cx } from '../_shared/utils';

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: ReactNode | undefined;
  hint?: ReactNode | undefined;
}

const InGroup = createContext(false);

/**
 * Radio · dentro de `RadioGroup` es un `Radio.Root` de Base UI (navegación
 * por flechas, roving tabindex). Suelto (uso v1: varios `<Radio name>`
 * hermanos) conserva un `<input type="radio">` nativo con el mismo aspecto,
 * porque Base UI exige grupo y el ERP los agrupa solo por `name`.
 */
export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio({ label, hint, className, ...rest }, ref) {
  const grouped = useContext(InGroup);
  const auto = useId().replace(/:/g, '');
  const labelId = `co-radio-${auto}-label`;
  const text =
    label || hint ? (
      <span className="co-check__text">
        {label ? <span id={labelId}>{label}</span> : null}
        {hint ? <span className="co-check__hint">{hint}</span> : null}
      </span>
    ) : null;

  if (grouped) {
    return (
      <label className={cx('co-check', 'co-radio', rest.disabled && 'co-check--disabled', className)}>
        <BaseRadio.Root
          className="co-check__box co-radio__box"
          value={String(rest.value ?? '')}
          disabled={Boolean(rest.disabled)}
          inputRef={ref}
          aria-labelledby={label ? labelId : undefined}
        >
          <BaseRadio.Indicator className="co-radio__dot" keepMounted />
        </BaseRadio.Root>
        {text}
      </label>
    );
  }
  return (
    <label className={cx('co-check', 'co-radio', rest.disabled && 'co-check--disabled', className)}>
      <input ref={ref} type="radio" className="co-check__box co-radio__box co-radio__native" {...rest} />
      {text}
    </label>
  );
});

export interface RadioGroupOption {
  value: string;
  label: ReactNode;
  hint?: ReactNode | undefined;
  disabled?: boolean | undefined;
}

export interface RadioGroupProps {
  legend?: ReactNode | undefined;
  name: string;
  options: RadioGroupOption[];
  value?: string | undefined;
  defaultValue?: string | undefined;
  onChange?: ((value: string) => void) | undefined;
  inline?: boolean | undefined;
  disabled?: boolean | undefined;
  className?: string | undefined;
}

/** RadioGroup · Base UI RadioGroup con leyenda (API v1). */
export function RadioGroup({ legend, name, options, value, defaultValue, onChange, inline = false, disabled, className }: RadioGroupProps) {
  const auto = useId().replace(/:/g, '');
  const legendId = `co-radiogroup-${auto}`;
  return (
    <div className={cx('co-choice-group', inline && 'co-choice-group--inline', className)}>
      {legend ? (
        <span className="co-field__label" id={legendId}>
          {legend}
        </span>
      ) : null}
      <BaseRadioGroup
        name={name}
        className="co-choice-group__items"
        aria-labelledby={legend ? legendId : undefined}
        {...(value !== undefined ? { value } : {})}
        {...(defaultValue !== undefined ? { defaultValue } : {})}
        onValueChange={(v) => onChange?.(String(v))}
        disabled={Boolean(disabled)}
      >
        <InGroup.Provider value>
          {options.map((o) => (
            <Radio key={o.value} value={o.value} label={o.label} hint={o.hint} disabled={o.disabled} />
          ))}
        </InGroup.Provider>
      </BaseRadioGroup>
    </div>
  );
}

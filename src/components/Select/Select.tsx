import { Select as BaseSelect } from '@base-ui/react/select';
import {
  Children,
  forwardRef,
  isValidElement,
  useId,
  type ChangeEventHandler,
  type ReactElement,
  type ReactNode,
  type Ref,
  type SelectHTMLAttributes,
} from 'react';
import { cx, syntheticChange, type Size } from '../_shared/utils';
import { describedBy, Field } from '../Field/Field';
import { Icon } from '../Icon/Icon';

export interface SelectOption {
  value: string;
  label: ReactNode;
  disabled?: boolean | undefined;
}

type NativeValue = string | number | readonly string[];

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size' | 'value' | 'defaultValue' | 'onChange'> {
  label?: ReactNode | undefined;
  hint?: ReactNode | undefined;
  error?: ReactNode | undefined;
  options?: Array<string | SelectOption> | undefined;
  placeholder?: string | undefined;
  size?: Size | undefined;
  fieldClassName?: string | undefined;
  value?: NativeValue | undefined;
  defaultValue?: NativeValue | undefined;
  /** Firma v1: recibe un evento con `target.value` (adaptador sobre Base UI). */
  onChange?: ChangeEventHandler<HTMLSelectElement> | undefined;
  /** Firma v2: recibe el valor directamente. */
  onValueChange?: ((value: string) => void) | undefined;
}

/** Lee `<option>` / `<optgroup>` hijos (compatibilidad con el uso v1 sin `options`). */
function optionsFromChildren(children: ReactNode): SelectOption[] {
  const out: SelectOption[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    const el = child as ReactElement<{ value?: unknown; children?: ReactNode; disabled?: boolean }>;
    if (el.type === 'option') {
      const label = el.props.children;
      out.push({ value: String(el.props.value ?? label ?? ''), label, disabled: el.props.disabled });
    } else if (el.type === 'optgroup') {
      out.push(...optionsFromChildren(el.props.children));
    }
  });
  return out;
}

const toStr = (v: NativeValue | undefined): string | undefined => (v === undefined ? undefined : Array.isArray(v) ? String(v[0] ?? '') : String(v));

/**
 * Select · Base UI Select con popup en Portal a `document.body`
 * (`--co-z-popover`). API v1 intacta: `options`, `placeholder`,
 * `fieldClassName` y `onChange(e)` con `e.target.value`.
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  {
    label, hint, error, options, placeholder, size, required, id, className, fieldClassName, children,
    value, defaultValue, onChange, onValueChange, disabled, name, onBlur, onFocus, title, autoFocus, form,
    'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, 'aria-describedby': ariaDescribedBy,
  },
  ref,
) {
  const auto = useId().replace(/:/g, '');
  const selectId = id ?? `co-select-${auto}`;
  const labelId = `${selectId}-label`;
  const opts: SelectOption[] = options
    ? options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o))
    : optionsFromChildren(children);
  const has = (v: string) => opts.some((o) => o.value === v);
  const norm = (v: string | undefined) => (v === undefined ? undefined : has(v) ? v : null);
  const controlled = norm(toStr(value));
  const initial = norm(toStr(defaultValue));

  return (
    <Field id={selectId} labelId={labelId} label={label} hint={hint} error={error} required={required} className={fieldClassName}>
      <BaseSelect.Root<string>
        items={opts.map((o) => ({ value: o.value, label: o.label }))}
        {...(controlled !== undefined ? { value: controlled } : {})}
        {...(initial !== undefined ? { defaultValue: initial } : {})}
        onValueChange={(next, details) => {
          const v = next === null || next === undefined ? '' : String(next);
          onValueChange?.(v);
          onChange?.(syntheticChange<HTMLSelectElement>({ value: v, name, id: selectId }, details.event));
        }}
        {...(name !== undefined ? { name } : {})}
        disabled={Boolean(disabled)}
        required={Boolean(required)}
        inputRef={ref as unknown as Ref<HTMLInputElement>}
      >
        <BaseSelect.Trigger
          id={selectId}
          className={cx(
            'co-control',
            'co-select',
            size && `co-control--${size}`,
            Boolean(error) && 'co-control--invalid',
            disabled && 'co-control--disabled',
            className,
          )}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy ?? (label ? labelId : undefined)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(selectId, hint, error, ariaDescribedBy)}
          title={title}
          autoFocus={autoFocus}
          form={form}
          onBlur={onBlur as never}
          onFocus={onFocus as never}
        >
          <BaseSelect.Value className="co-select__value" placeholder={placeholder ?? 'Selecciona…'} />
          <BaseSelect.Icon className="co-control__chevron">
            <Icon name="chevron-down" size="sm" />
          </BaseSelect.Icon>
        </BaseSelect.Trigger>
        <BaseSelect.Portal>
          <BaseSelect.Positioner className="co-positioner" sideOffset={4} align="start" alignItemWithTrigger={false}>
            <BaseSelect.Popup className="co-popup co-select__popup">
              <BaseSelect.List>
                {opts.map((o) => (
                  <BaseSelect.Item
                    key={o.value}
                    value={o.value}
                    disabled={Boolean(o.disabled)}
                    className="co-option"
                    {...(typeof o.label === 'string' ? { label: o.label } : {})}
                  >
                    <BaseSelect.ItemText className="co-option__text">{o.label}</BaseSelect.ItemText>
                    <BaseSelect.ItemIndicator className="co-option__check">
                      <Icon name="check" size="sm" />
                    </BaseSelect.ItemIndicator>
                  </BaseSelect.Item>
                ))}
              </BaseSelect.List>
            </BaseSelect.Popup>
          </BaseSelect.Positioner>
        </BaseSelect.Portal>
      </BaseSelect.Root>
    </Field>
  );
});

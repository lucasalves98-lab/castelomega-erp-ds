import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import { useId, useMemo, useRef, type KeyboardEventHandler, type ReactNode, type Ref } from 'react';
import { cx, type Size } from '../_shared/utils';
import { describedBy, Field } from '../Field/Field';
import { Icon, type IconName } from '../Icon/Icon';

export interface ComboboxItem {
  value: string;
  label: string;
  description?: ReactNode | undefined;
  disabled?: boolean | undefined;
}

export interface ComboboxProps {
  items: ReadonlyArray<string | ComboboxItem>;
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  onValueChange?: ((value: string | null, item: ComboboxItem | null) => void) | undefined;
  /** Texto del campo (controlado). Normalmente se deja sin controlar. */
  inputValue?: string | undefined;
  defaultInputValue?: string | undefined;
  onInputValueChange?: ((text: string) => void) | undefined;
  label?: ReactNode | undefined;
  hint?: ReactNode | undefined;
  error?: ReactNode | undefined;
  placeholder?: string | undefined;
  size?: Size | undefined;
  mono?: boolean | undefined;
  icon?: IconName | (string & {}) | undefined;
  /** Mensaje cuando el filtro no encuentra nada. */
  emptyMessage?: ReactNode | undefined;
  disabled?: boolean | undefined;
  required?: boolean | undefined;
  name?: string | undefined;
  id?: string | undefined;
  className?: string | undefined;
  fieldClassName?: string | undefined;
  inputRef?: Ref<HTMLInputElement> | undefined;
  onKeyDown?: KeyboardEventHandler<HTMLInputElement> | undefined;
  'aria-label'?: string | undefined;
}

const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/**
 * Combobox · Base UI Combobox buscable con popup en Portal. El texto del
 * campo vive en el propio `<input>` de Base UI (estado síncrono, sin
 * debounce): una ráfaga de escáner QR llega completa.
 */
export function Combobox({
  items, value, defaultValue, onValueChange, inputValue, defaultInputValue, onInputValueChange,
  label, hint, error, placeholder, size, mono = false, icon = 'search', emptyMessage = 'Sin coincidencias',
  disabled = false, required = false, name, id, className, fieldClassName, inputRef, onKeyDown, 'aria-label': ariaLabel,
}: ComboboxProps) {
  const auto = useId().replace(/:/g, '');
  const inputId = id ?? `co-combobox-${auto}`;
  const list = useMemo<ComboboxItem[]>(() => items.map((i) => (typeof i === 'string' ? { value: i, label: i } : i)), [items]);
  const find = (v: string | null | undefined) => (v === undefined ? undefined : v === null ? null : (list.find((i) => i.value === v) ?? null));
  // Base UI repone el texto del campo cuando cambia el objeto seleccionado. Si el
  // padre recrea `items` en cada render, se conserva el mismo objeto: si no, un
  // render a media escritura borraría lo tecleado.
  const selected = useRef<ComboboxItem | null | undefined>(undefined);
  const next = find(value);
  if (!(next && selected.current && next.value === selected.current.value && next.label === selected.current.label)) selected.current = next;
  const controlled = selected.current;
  const initial = find(defaultValue);

  return (
    <Field id={inputId} label={label} hint={hint} error={error} required={required} className={fieldClassName}>
      <BaseCombobox.Root<ComboboxItem>
        items={list}
        {...(controlled !== undefined ? { value: controlled } : {})}
        {...(initial !== undefined ? { defaultValue: initial } : {})}
        {...(inputValue !== undefined ? { inputValue } : {})}
        {...(defaultInputValue !== undefined ? { defaultInputValue } : {})}
        onValueChange={(item) => onValueChange?.(item ? item.value : null, item ?? null)}
        {...(onInputValueChange ? { onInputValueChange: (t: string) => onInputValueChange(t) } : {})}
        itemToStringLabel={(item) => item.label}
        itemToStringValue={(item) => item.value}
        isItemEqualToValue={(a, b) => a.value === b.value}
        filter={(item, query) => fold(`${item.label} ${item.value}`).includes(fold(query))}
        autoHighlight
        disabled={disabled}
        required={required}
        {...(name !== undefined ? { name } : {})}
        {...(inputRef !== undefined ? { inputRef } : {})}
      >
        <BaseCombobox.InputGroup
          className={cx(
            'co-control',
            'co-combobox',
            size && `co-control--${size}`,
            Boolean(error) && 'co-control--invalid',
            disabled && 'co-control--disabled',
            className,
          )}
        >
          {icon ? <Icon name={icon} size="sm" className="co-control__icon" /> : null}
          <BaseCombobox.Input
            id={inputId}
            className={cx('co-input', mono && 'co-input--mono')}
            placeholder={placeholder}
            aria-label={ariaLabel}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy(inputId, hint, error)}
            autoComplete="off"
            spellCheck={false}
            onKeyDown={onKeyDown}
          />
          <BaseCombobox.Clear className="co-combobox__btn" aria-label="Borrar selección">
            <Icon name="x" size="sm" />
          </BaseCombobox.Clear>
          <BaseCombobox.Trigger className="co-combobox__btn" aria-label="Abrir opciones">
            <Icon name="chevron-down" size="sm" />
          </BaseCombobox.Trigger>
        </BaseCombobox.InputGroup>
        <BaseCombobox.Portal>
          <BaseCombobox.Positioner className="co-positioner" sideOffset={4} align="start">
            <BaseCombobox.Popup className="co-popup co-combobox__popup">
              <BaseCombobox.Empty className="co-combobox__empty">{emptyMessage}</BaseCombobox.Empty>
              <BaseCombobox.List>
                {(item: ComboboxItem) => (
                  <BaseCombobox.Item key={item.value} value={item} disabled={Boolean(item.disabled)} className="co-option">
                    <span className="co-option__text">
                      <span className={cx(mono && 'co-mono')}>{item.label}</span>
                      {item.description ? <span className="co-option__desc">{item.description}</span> : null}
                    </span>
                    <BaseCombobox.ItemIndicator className="co-option__check">
                      <Icon name="check" size="sm" />
                    </BaseCombobox.ItemIndicator>
                  </BaseCombobox.Item>
                )}
              </BaseCombobox.List>
            </BaseCombobox.Popup>
          </BaseCombobox.Positioner>
        </BaseCombobox.Portal>
      </BaseCombobox.Root>
    </Field>
  );
}

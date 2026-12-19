import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import type { ReactNode } from 'react';
import { cx, type Size } from '../_shared/utils';
import { Icon, type IconName } from '../Icon/Icon';

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: string;
  icon?: IconName | (string & {}) | ReactNode | undefined;
  disabled?: boolean | undefined;
}

export interface SegmentedControlProps<T extends string = string> {
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  /** Nombre accesible del grupo. */
  label: string;
  size?: Size | undefined;
  /** Oculta el texto (queda como nombre accesible y title). */
  iconOnly?: boolean | undefined;
  /** Oculta el texto solo en viewports estrechos. */
  collapseLabels?: boolean | undefined;
  className?: string | undefined;
}

/**
 * SegmentedControl · selección única entre 2–5 opciones (Base UI ToggleGroup,
 * botones `aria-pressed`, flechas para moverse). Nunca queda sin selección.
 */
export function SegmentedControl<T extends string = string>({
  options, value, onChange, label, size, iconOnly = false, collapseLabels = false, className,
}: SegmentedControlProps<T>) {
  return (
    <ToggleGroup
      aria-label={label}
      value={[value]}
      onValueChange={(next) => {
        const v = next[0];
        if (v !== undefined && v !== value) onChange(v as T);
      }}
      className={cx('co-segmented', size && `co-segmented--${size}`, collapseLabels && 'co-segmented--collapse', className)}
    >
      {options.map((o) => (
        <Toggle
          key={o.value}
          value={o.value}
          disabled={Boolean(o.disabled)}
          className="co-segmented__item"
          aria-label={iconOnly || collapseLabels ? o.label : undefined}
          title={iconOnly || collapseLabels ? o.label : undefined}
        >
          {typeof o.icon === 'string' ? <Icon name={o.icon} size="sm" /> : o.icon}
          {iconOnly ? null : <span className="co-segmented__text">{o.label}</span>}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

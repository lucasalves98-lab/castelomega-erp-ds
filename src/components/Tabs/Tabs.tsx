import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { useState, type ReactNode } from 'react';
import { cx } from '../_shared/utils';
import { Icon, type IconName } from '../Icon/Icon';

export interface TabItem {
  value: string;
  label: ReactNode;
  count?: number | undefined;
  disabled?: boolean | undefined;
  content?: ReactNode | undefined;
  /** Icono lineal (v2); en la pestaña activa pasa a `fill`. */
  icon?: IconName | (string & {}) | undefined;
}

export interface TabsProps {
  items: TabItem[];
  value?: string | undefined;
  defaultValue?: string | undefined;
  onChange?: ((value: string) => void) | undefined;
  /** `underline` (indicador rojo de 2px) · `segmented` (control segmentado). */
  variant?: 'underline' | 'segmented' | undefined;
  /** Nombre accesible de la lista de pestañas. */
  label?: string | undefined;
  id?: string | undefined;
  className?: string | undefined;
}

/**
 * Tabs · Base UI Tabs de 34px con indicador rojo de 2px. Las etiquetas nunca
 * parten en dos líneas: en viewports estrechos la lista hace scroll
 * horizontal limpio (ajuste de auditoría Fase 1). Activación al enfocar con
 * flechas, como en v1. Los paneles quedan montados (conservan estado).
 */
export function Tabs({ items, value, defaultValue, onChange, variant = 'underline', label, id, className }: TabsProps) {
  const [inner, setInner] = useState<string | undefined>(defaultValue ?? items[0]?.value);
  const current = value !== undefined ? value : inner;
  const select = (v: string) => {
    if (value === undefined) setInner(v);
    onChange?.(v);
  };
  return (
    <BaseTabs.Root value={current} onValueChange={(v) => select(String(v))} className={cx('co-tabs', `co-tabs--${variant}`, className)} id={id}>
      <div className="co-tabs__scroller">
        <BaseTabs.List className="co-tabs__list" aria-label={label} activateOnFocus>
          {items.map((t) => (
            <BaseTabs.Tab key={t.value} value={t.value} disabled={Boolean(t.disabled)} className="co-tabs__tab">
              {t.icon ? <Icon name={t.icon} size="sm" weight={t.value === current ? 'fill' : 'regular'} /> : null}
              <span className="co-tabs__label">{t.label}</span>
              {t.count !== undefined ? <span className="co-tabs__count">{t.count}</span> : null}
            </BaseTabs.Tab>
          ))}
        </BaseTabs.List>
      </div>
      {items.map((t) =>
        t.content !== undefined ? (
          <BaseTabs.Panel key={t.value} value={t.value} keepMounted className="co-tabs__panel">
            {t.content}
          </BaseTabs.Panel>
        ) : null,
      )}
    </BaseTabs.Root>
  );
}

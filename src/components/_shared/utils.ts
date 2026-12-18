import type { ChangeEvent } from 'react';

/** Une nombres de clase descartando valores falsy. */
export function cx(...parts: Array<string | false | null | undefined | 0>): string {
  return parts.filter(Boolean).join(' ');
}

/**
 * Evento de cambio sintético para adaptar primitivas de Base UI (que
 * notifican `(value, details)`) a la firma v1 `onChange(event)` que el ERP
 * consume como `e.target.value` / `e.target.checked`.
 */
export function syntheticChange<E extends HTMLElement>(
  target: { value?: string; checked?: boolean; name?: string | undefined; id?: string | undefined },
  native?: Event,
): ChangeEvent<E> {
  const t = { value: '', checked: false, ...target } as unknown as E;
  const nativeEvent = native ?? new Event('change');
  let defaultPrevented = false;
  return {
    target: t,
    currentTarget: t,
    nativeEvent,
    type: 'change',
    bubbles: true,
    cancelable: false,
    defaultPrevented,
    eventPhase: 2,
    isTrusted: true,
    timeStamp: Date.now(),
    preventDefault: () => {
      defaultPrevented = true;
    },
    isDefaultPrevented: () => defaultPrevented,
    stopPropagation: () => undefined,
    isPropagationStopped: () => false,
    persist: () => undefined,
  } as unknown as ChangeEvent<E>;
}

/** Tamaños de control (DESIGN.md §8.2). */
export type Size = 'sm' | 'md' | 'lg';

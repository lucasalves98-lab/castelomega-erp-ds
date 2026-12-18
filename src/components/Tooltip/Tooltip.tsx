import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { Children, isValidElement, useId, type ReactElement, type ReactNode } from 'react';
import { cx } from '../_shared/utils';

export interface TooltipProps {
  content: ReactNode;
  placement?: 'top' | 'bottom' | 'left' | 'right' | undefined;
  /** id del texto descriptivo (v1). */
  id?: string | undefined;
  className?: string | undefined;
  /** Retardo de apertura en ms (por defecto el del TooltipProvider, 400). */
  delay?: number | undefined;
  /** Un único elemento enfocable. */
  children: ReactElement;
}

/**
 * Tooltip · pista breve en hover y foco, en Portal a `document.body` con
 * `--co-z-tooltip`. Mantiene la semántica v1: el disparador queda descrito
 * (`aria-describedby`) por un texto siempre presente para lectores de pantalla.
 * Nunca enlaces ni acciones dentro.
 */
export function Tooltip({ content, placement = 'top', id, className, delay, children }: TooltipProps) {
  const auto = useId();
  const descId = id ?? `co-tip-${auto.replace(/:/g, '')}`;
  const child = Children.only(children);
  const prev = isValidElement<{ 'aria-describedby'?: string }>(child) ? child.props['aria-describedby'] : undefined;
  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger render={child} aria-describedby={cx(prev, descId)} {...(delay !== undefined ? { delay } : {})} />
      <span id={descId} className="co-sr-only">
        {content}
      </span>
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner side={placement} sideOffset={6} className="co-tooltip-positioner">
          <BaseTooltip.Popup className={cx('co-tooltip', className)} aria-hidden="true">
            {content}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}

export interface TooltipProviderProps {
  /** Retardo de apertura compartido (ms). */
  delay?: number | undefined;
  children?: ReactNode;
}

/** Comparte el retardo entre tooltips: tras el primero, los vecinos abren al instante. */
export function TooltipProvider({ delay = 400, children }: TooltipProviderProps) {
  return <BaseTooltip.Provider delay={delay}>{children}</BaseTooltip.Provider>;
}

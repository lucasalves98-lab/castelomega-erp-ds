import type { ReactNode } from 'react';
import { cx } from '../_shared/utils';
import { Icon } from '../Icon/Icon';

export interface StepperStep {
  label: string;
  meta?: ReactNode | undefined;
}

export interface StepperProps {
  steps: StepperStep[];
  /** Índice del paso activo. */
  current?: number | undefined;
  /** Estado del paso activo: `active` · `blocked` (espera cliente/proveedor) · `error`. */
  status?: 'active' | 'blocked' | 'error' | undefined;
  orientation?: 'horizontal' | 'vertical' | undefined;
  /** `compact`: solo el paso actual muestra etiqueta. */
  size?: 'default' | 'compact' | undefined;
  label?: string | undefined;
  className?: string | undefined;
}

const SR: Record<string, string> = { done: ' (completado)', blocked: ' (en espera)', error: ' (incidencia)', active: ' (en curso)', todo: '' };

/**
 * Stepper · progreso de un expediente por etapas fijas: 26px, nodos de 18px, paso actual con anillo
 * rojo de 2px. En contenedores ≤ 640px el horizontal se resume en «Paso 3/8 · Presupuesto».
 */
export function Stepper({ steps, current = 0, status = 'active', orientation = 'horizontal', size = 'default', label = 'Progreso', className }: StepperProps) {
  const now = steps[current];
  return (
    <div className={cx('co-stepper-wrap', className)}>
      {orientation === 'horizontal' && now ? (
        // Resumen para contenedores estrechos; la lista completa queda para lectores de pantalla.
        <div className={cx('co-stepper__summary', `co-stepper__summary--${status}`)} aria-hidden="true">
          <span className="co-stepper__count">{`Paso ${current + 1}/${steps.length}`}</span>
          <span className="co-stepper__now">{now.label}</span>
          <span className="co-stepper__track">
            {steps.map((s, i) => (
              <i key={`${s.label}-${i}`} data-state={i < current ? 'done' : i === current ? 'current' : 'todo'} />
            ))}
          </span>
        </div>
      ) : null}
      <ol className={cx('co-stepper', `co-stepper--${orientation}`, size === 'compact' && 'co-stepper--compact')} aria-label={label}>
        {steps.map((s, i) => {
          const state = i < current ? 'done' : i === current ? status : 'todo';
          return (
            <li key={`${s.label}-${i}`} className={cx('co-stepper__step', `co-stepper__step--${state}`)} aria-current={i === current ? 'step' : undefined}>
              <span className="co-stepper__node" aria-hidden="true">
                {state === 'done' ? (
                  <Icon name="check" size={11} weight="bold" />
                ) : state === 'blocked' ? (
                  <Icon name="clock" size={11} weight="bold" />
                ) : state === 'error' ? (
                  <Icon name="x" size={11} weight="bold" />
                ) : (
                  i + 1
                )}
              </span>
              <span className="co-stepper__text">
                <span className="co-stepper__label">{s.label}</span>
                {s.meta ? <span className="co-stepper__meta">{s.meta}</span> : null}
                <span className="co-sr-only">{SR[state]}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

import type { ReactNode } from 'react';
import { cx } from '../_shared/utils';
import { Icon, type IconName } from '../Icon/Icon';

export interface StepperStep {
  label: string;
  meta?: ReactNode | undefined;
  /** Icono de la etapa (v2). Sin él se pinta una marca geométrica neutra. */
  icon?: IconName | (string & {}) | undefined;
}

type StepperStatus = 'active' | 'blocked' | 'error';

export interface StepperProps {
  steps: StepperStep[];
  /** Índice del paso activo. */
  current?: number | undefined;
  /** Estado del paso activo: `active` · `blocked` (espera cliente/proveedor) · `error`. */
  status?: StepperStatus | undefined;
  orientation?: 'horizontal' | 'vertical' | undefined;
  /** `compact`: solo el paso actual muestra etiqueta. */
  size?: 'default' | 'compact' | undefined;
  label?: string | undefined;
  className?: string | undefined;
}

type StepState = StepperStatus | 'done' | 'todo';

const SR: Record<StepState, string> = { done: ' (completado)', blocked: ' (en espera)', error: ' (incidencia)', active: ' (en curso)', todo: '' };
/** El estado nunca depende solo del color: espera e incidencia llevan su propio icono. */
const FLAG: Partial<Record<StepState, IconName>> = { blocked: 'clock', error: 'circle-alert' };

function StepMark({ icon, state }: { icon: StepperStep['icon']; state: StepState }) {
  if (state === 'done') return <Icon name="circle-check" size={14} weight="fill" className="co-stepper__icon" />;
  if (icon) return <Icon name={icon} size={14} weight={state === 'todo' ? 'regular' : 'duotone'} className="co-stepper__icon" />;
  return <i className="co-stepper__mark" aria-hidden="true" />;
}

/**
 * Stepper · path segmentado de un expediente por etapas fijas: barra de 32px
 * con segmentos iguales, icono de 14px e indicador de 2px bajo el paso actual.
 * En contenedores ≤ 640px el horizontal se resume en «Paso 3/8 · Presupuesto».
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
          const state: StepState = i < current ? 'done' : i === current ? status : 'todo';
          const flag = FLAG[state];
          return (
            <li key={`${s.label}-${i}`} className={cx('co-stepper__step', `co-stepper__step--${state}`)} aria-current={i === current ? 'step' : undefined} title={s.label}>
              <StepMark icon={s.icon} state={state} />
              <span className="co-stepper__text">
                <span className="co-stepper__label">{s.label}</span>
                {s.meta ? <span className="co-stepper__meta">{s.meta}</span> : null}
                <span className="co-sr-only">{SR[state]}</span>
              </span>
              {flag ? <Icon name={flag} size={12} weight="bold" className="co-stepper__flag" /> : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

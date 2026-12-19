import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { useRef, type ReactNode } from 'react';
import { layerStack, useLayer } from '../_shared/layers';
import { cx } from '../_shared/utils';
import { Icon } from '../Icon/Icon';

export interface ModalLayerProps {
  open: boolean;
  onClose?: (() => void) | undefined;
  title: ReactNode;
  eyebrow?: ReactNode | undefined;
  description?: ReactNode | undefined;
  /** Botones del pie (v1). */
  actions?: ReactNode | undefined;
  /** Alias v2 de `actions`. */
  footer?: ReactNode | undefined;
  /**
   * `false` en pestañas ocultas (keep-alive): la capa se oculta sin
   * desmontarse (conserva el estado), no atrapa foco y no responde a
   * `Escape`. Por defecto `true`.
   */
  active?: boolean | undefined;
  /** Cerrar al pulsar fuera. Por defecto `true`. */
  dismissible?: boolean | undefined;
  closeLabel?: string | undefined;
  id?: string | undefined;
  className?: string | undefined;
  children?: ReactNode;
}

const TABBABLE =
  'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [href], [tabindex]:not([tabindex="-1"]), [role="combobox"]';

/**
 * Capa modal común de Dialog y Drawer sobre `@base-ui/react/dialog`:
 * Portal a `document.body`, foco atrapado, scroll bloqueado y pila real de
 * `Escape` compartida (solo cierra la capa superior activa).
 */
export function ModalLayer({
  open, onClose, title, eyebrow, description, actions, footer, active = true, dismissible = true, closeLabel = 'Cerrar',
  id, className, children, kind, popupClassName,
}: ModalLayerProps & { kind: 'dialog' | 'drawer'; popupClassName: string }) {
  const visible = open && active;
  const layer = useLayer(visible);
  const popupRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const foot = actions ?? footer;
  // ¿Hay otra capa modal abierta debajo? (la pila se actualiza en el render de apertura)
  const stacked = visible && layerStack().indexOf(layer.id) > 0;

  return (
    <BaseDialog.Root
      open={visible}
      onOpenChange={(next, details) => {
        if (next) return;
        const blocked =
          !onClose ||
          (details.reason === 'escape-key' && !layer.isTop()) ||
          (details.reason === 'outside-press' && (!dismissible || !layer.isTop()));
        if (blocked) {
          details.cancel();
          return;
        }
        onClose();
      }}
      disablePointerDismissal={!dismissible}
    >
      <BaseDialog.Portal keepMounted={open && !active} className="co-layer-portal" data-co-layer={kind}>
        <BaseDialog.Backdrop className={cx(`co-${kind}-backdrop`, stacked && `co-${kind}-backdrop--stacked`)} data-stacked={stacked || undefined} forceRender />
        <BaseDialog.Viewport className={`co-${kind}-viewport`}>
          <BaseDialog.Popup
            ref={popupRef}
            id={id}
            data-layer-id={layer.id}
            className={cx(popupClassName, className)}
            initialFocus={() => bodyRef.current?.querySelector<HTMLElement>(TABBABLE) ?? popupRef.current}
          >
            <header className={`co-${kind}__head`}>
              <div className={`co-${kind}__titles`}>
                {eyebrow ? <span className="co-eyebrow">{eyebrow}</span> : null}
                <BaseDialog.Title className={`co-${kind}__title`}>{title}</BaseDialog.Title>
                {description ? <BaseDialog.Description className={`co-${kind}__desc`}>{description}</BaseDialog.Description> : null}
              </div>
              {onClose ? (
                <BaseDialog.Close className="co-btn co-btn--ghost co-btn--sm co-btn--icon-only co-icon-btn" aria-label={closeLabel}>
                  <Icon name="x" size="md" />
                </BaseDialog.Close>
              ) : null}
            </header>
            <div ref={bodyRef} className={`co-${kind}__body`}>
              {children}
            </div>
            {foot ? <footer className={`co-${kind}__actions`}>{foot}</footer> : null}
          </BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

import type { ReactNode } from 'react';
import { cx } from '../_shared/utils';
import { IconButton } from '../IconButton/IconButton';
import { ModalLayer, type ModalLayerProps } from './ModalLayer';

export interface DialogProps extends Omit<ModalLayerProps, 'title'> {
  title: ReactNode;
  /** `sm` 400 · `md` 560 · `lg` 760 px. */
  size?: 'sm' | 'md' | 'lg' | undefined;
  /** Renderiza el panel en flujo, sin velo ni portal (solo documentación). */
  inline?: boolean | undefined;
}

/**
 * Dialog · modal controlado (`open` + `onClose`) en Portal a `document.body`
 * con `--co-z-dialog`. Pila real de `Escape` con Drawer y CommandPalette;
 * `active={false}` lo aparca en pestañas ocultas.
 */
export function Dialog({ size = 'md', inline = false, ...props }: DialogProps) {
  if (inline) {
    if (!props.open) return null;
    const foot = props.actions ?? props.footer;
    return (
      <div role="dialog" aria-label={typeof props.title === 'string' ? props.title : undefined} id={props.id} className={cx('co-dialog', `co-dialog--${size}`, 'co-dialog--inline', props.className)}>
        <header className="co-dialog__head">
          <div className="co-dialog__titles">
            {props.eyebrow ? <span className="co-eyebrow">{props.eyebrow}</span> : null}
            <h2 className="co-dialog__title">{props.title}</h2>
            {props.description ? <p className="co-dialog__desc">{props.description}</p> : null}
          </div>
          {props.onClose ? <IconButton icon="x" label={props.closeLabel ?? 'Cerrar'} variant="ghost" size="sm" onClick={props.onClose} /> : null}
        </header>
        <div className="co-dialog__body">{props.children}</div>
        {foot ? <footer className="co-dialog__actions">{foot}</footer> : null}
      </div>
    );
  }
  return <ModalLayer {...props} kind="dialog" popupClassName={cx('co-dialog', `co-dialog--${size}`)} />;
}

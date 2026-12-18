import { cx } from '../_shared/utils';
import { ModalLayer, type ModalLayerProps } from '../Dialog/ModalLayer';

export interface DrawerProps extends ModalLayerProps {
  /** Lado desde el que entra. Por defecto `right`. */
  side?: 'right' | 'left' | undefined;
  /** `sm` 360 · `md` 480 · `lg` 640 · `xl` 880 px (máx. 100vw). */
  size?: 'sm' | 'md' | 'lg' | 'xl' | undefined;
}

/**
 * Drawer · panel lateral deslizable para utilidades que no deben sacar al
 * usuario del expediente (Pricing AI, Sourcing, Compositor, OCR). Comparte
 * primitiva, Portal y pila de `Escape` con Dialog: un Dialog abierto desde un
 * Drawer queda encima y `Escape` cierra primero el Dialog.
 */
export function Drawer({ side = 'right', size = 'md', ...props }: DrawerProps) {
  return <ModalLayer {...props} kind="drawer" popupClassName={cx('co-drawer', `co-drawer--${side}`, `co-drawer--${size}`)} />;
}

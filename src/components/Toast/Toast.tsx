import { Toast as BaseToast } from '@base-ui/react/toast';
import { useMemo, type ReactNode } from 'react';
import { cx } from '../_shared/utils';
import { Icon, type IconName } from '../Icon/Icon';

export type ToastTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

const TONE_ICON: Record<ToastTone, IconName> = {
  neutral: 'info',
  info: 'info',
  success: 'circle-check',
  warning: 'triangle-alert',
  danger: 'circle-alert',
};

export interface ToastOptions {
  title: string;
  description?: string | undefined;
  tone?: ToastTone | undefined;
  /** ms hasta cerrarse. 0 = persistente. Por defecto 5000 (danger: persistente). */
  timeout?: number | undefined;
  action?: { label: string; onClick: () => void } | undefined;
}

export interface ToastProviderProps {
  children?: ReactNode;
  /** Máximo de avisos visibles a la vez. */
  limit?: number | undefined;
}

/** Proveedor + región de avisos abajo a la derecha (Portal, `--co-z-toast`). */
export function ToastProvider({ children, limit = 4 }: ToastProviderProps) {
  return (
    <BaseToast.Provider limit={limit}>
      {children}
      <BaseToast.Portal>
        <BaseToast.Viewport className="co-toast-viewport">
          <ToastList />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  );
}

function ToastList() {
  const { toasts } = BaseToast.useToastManager();
  return toasts.map((t) => {
    const tone = ((t.type as ToastTone | undefined) ?? 'neutral') satisfies ToastTone;
    return (
      <BaseToast.Root key={t.id} toast={t} className={cx('co-toast', `co-toast--${tone}`)}>
        <BaseToast.Content className="co-toast__content">
          <Icon name={TONE_ICON[tone] ?? 'info'} size="md" weight="fill" className="co-toast__icon" />
          <div className="co-toast__text">
            <BaseToast.Title className="co-toast__title" />
            <BaseToast.Description className="co-toast__desc" />
          </div>
          <BaseToast.Action className="co-btn co-btn--secondary co-btn--sm co-toast__action" />
          <BaseToast.Close className="co-btn co-btn--ghost co-btn--sm co-btn--icon-only co-icon-btn" aria-label="Cerrar aviso">
            <Icon name="x" size="sm" />
          </BaseToast.Close>
        </BaseToast.Content>
      </BaseToast.Root>
    );
  });
}

export interface ToastApi {
  add: (options: ToastOptions) => string;
  close: (id: string) => void;
}

/** Publica avisos: `const toast = useToast(); toast.add({ title, tone })`. */
export function useToast(): ToastApi {
  const manager = BaseToast.useToastManager();
  return useMemo(
    () => ({
      add: ({ title, description, tone = 'neutral', timeout, action }: ToastOptions) =>
        manager.add({
          title,
          ...(description !== undefined ? { description } : {}),
          type: tone,
          timeout: timeout ?? (tone === 'danger' ? 0 : 5000),
          priority: tone === 'danger' || tone === 'warning' ? 'high' : 'low',
          ...(action ? { actionProps: { children: action.label, onClick: action.onClick } } : {}),
        }),
      close: (id: string) => manager.close(id),
    }),
    [manager],
  );
}

/** Espacio de nombres del componente nuevo ERP v2 `Toast`. */
export const Toast = { Provider: ToastProvider, useToast } as const;

// Toasts and confirm dialogs in the app's own style; the system Alert cannot be styled.

export type ToastType = 'success' | 'error' | 'info';
export type Toast = { id: number; type: ToastType; title: string; message?: string };
export type ConfirmRequest = {
  title: string;
  message?: string;
  confirmText?: string;
  isDestructive?: boolean;
  resolve: (isConfirmed: boolean) => void;
};

type FeedbackHostListener = {
  onToast: (toast: Toast) => void;
  onConfirm: (request: ConfirmRequest) => void;
};

let host: FeedbackHostListener | null = null;
let nextToastId = 1;

/** Returns the function that disconnects the host. */
export function connectFeedback(listener: FeedbackHostListener) {
  host = listener;
  return () => {
    if (host === listener) host = null;
  };
}

export function toast(type: ToastType, title: string, message?: string) {
  host?.onToast({ id: nextToastId++, type, title, message });
}

/** Without a host it answers "no", so nothing gets deleted by accident. */
export function confirm(options: Omit<ConfirmRequest, 'resolve'>): Promise<boolean> {
  return new Promise((resolve) => {
    if (!host) return resolve(false);
    host.onConfirm({ ...options, resolve });
  });
}

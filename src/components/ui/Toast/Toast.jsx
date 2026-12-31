import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { TOUCH_SQUARE } from '@/components/ui/controlSize';

const TOAST_MS = 5000;
const ToastContext = createContext(null);

// The alerts' soft look on a raised card: a tinted border, the tone's edge and text.
const TONES = {
  success: {
    icon: CircleCheck,
    classes: 'border-success-line border-l-success-solid',
    iconClasses: 'text-success-solid',
    textClasses: 'text-success-ink',
  },
  error: {
    icon: CircleAlert,
    classes: 'border-danger-line border-l-danger-solid',
    iconClasses: 'text-danger-solid',
    textClasses: 'text-danger-ink',
  },
};

/**
 * Short confirmations ("Saved") in a polite live region, each gone after 5 s
 * or when dismissed. Nurvimo's look: a raised card with a coloured left edge,
 * under the header on the right.
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((toast) => toast.id !== id));
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
  }, []);

  const show = useCallback(
    (tone, message) => {
      const id = nextId.current++;
      setToasts((list) => [...list, { id, tone, message }]);
      timers.current.set(id, setTimeout(() => dismiss(id), TOAST_MS));
    },
    [dismiss],
  );

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => clearTimeout(timer));
  }, []);

  const api = useMemo(
    () => ({ success: (message) => show('success', message), error: (message) => show('error', message) }),
    [show],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 top-[calc(4.5rem+env(safe-area-inset-top))] z-50 flex flex-col items-center gap-2 sm:inset-x-auto sm:top-24 sm:right-6 sm:items-end"
      >
        {toasts.map((toast) => {
          const { icon: Icon, classes, iconClasses, textClasses } = TONES[toast.tone];
          return (
            <div
              key={toast.id}
              data-tone={toast.tone}
              className={cn(
                'pointer-events-auto flex w-full max-w-sm animate-toast-in items-start gap-2.5 rounded-control border border-l-4 bg-surface-raised px-3.5 py-2.5 shadow-md',
                classes,
              )}
            >
              <Icon className={cn('mt-0.5 size-4 shrink-0', iconClasses)} strokeWidth={2} aria-hidden="true" />
              <p className={cn('min-w-0 flex-1 text-ui font-medium', textClasses)}>{toast.message}</p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label={`Dismiss: ${toast.message}`}
                className={`-mr-1 grid size-6 shrink-0 place-items-center rounded-control text-ink-subtle transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-focus pointer-coarse:-my-2 ${TOUCH_SQUARE}`}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

/** @returns {{ success: (message: string) => void, error: (message: string) => void }} */
export const useToast = () => {
  const toast = useContext(ToastContext);
  if (!toast) throw new Error('useToast must be used inside ToastProvider.');
  return toast;
};

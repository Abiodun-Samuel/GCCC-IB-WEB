import { X } from 'lucide-react';
import { Dialog, Heading, Modal as AriaModal, ModalOverlay } from 'react-aria-components';
import { cn } from '@/lib/cn';
import { CONTROL_SQUARE } from '@/components/ui/controlSize';

/**
 * A dialog over the page (react-aria): traps focus, closes on Escape or the
 * close button, and returns focus where it came from. Nurvimo's look: a
 * blurred backdrop, a raised panel with a header strip. `full` (phase R) is
 * for looking at something large, like a photo: the whole screen on a phone,
 * and above that all of it but the backdrop's edge, with its body filling the
 * panel.
 * @param {{ title: string, isOpen: boolean, onOpenChange: (open: boolean) => void, children: React.ReactNode, role?: 'dialog' | 'alertdialog', size?: 'default' | 'full', className?: string }} props
 */
export function Modal({
  title,
  isOpen,
  onOpenChange,
  children,
  role = 'dialog',
  size = 'default',
  className,
}) {
  const full = size === 'full';
  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable
      className="fixed inset-0 z-50 flex items-end justify-center bg-overlay p-0 backdrop-blur-md data-[entering]:animate-fade-in sm:items-center sm:p-4"
    >
      <AriaModal
        className={cn(
          'flex w-full flex-col overflow-hidden bg-surface-raised text-ink shadow-2xl sm:rounded-control',
          full
            ? 'h-dvh sm:h-[calc(100dvh-2rem)] sm:max-w-5xl'
            : 'max-h-[92dvh] rounded-t-control sm:max-w-lg',
          'data-[entering]:animate-dialog-in',
          className,
        )}
      >
        <Dialog role={role} className={cn('flex min-h-0 flex-col outline-none', full && 'flex-1')}>
          {({ close }) => (
            <>
              <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line bg-surface-muted px-6 py-5">
                <Heading slot="title" className="text-section font-semibold text-ink">
                  {title}
                </Heading>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close"
                  className={`-mt-1 -mr-2 grid place-items-center rounded-control text-ink-muted transition-colors hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-focus ${CONTROL_SQUARE}`}
                >
                  <X className="size-5" aria-hidden="true" />
                </button>
              </div>
              <div
                className={cn(
                  'overflow-y-auto px-6 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]',
                  full && 'flex min-h-0 flex-1 flex-col',
                )}
              >
                {children}
              </div>
            </>
          )}
        </Dialog>
      </AriaModal>
    </ModalOverlay>
  );
}

import { type ReactNode, useEffect, useRef } from 'react';
import { Glass } from './Glass';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  maxWidth?: string;
}

export function Modal({ open, onClose, title, children, maxWidth = '28rem' }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    // Leva o foco para dentro do diálogo (leitores de tela e teclado).
    panelRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="scrim" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="relative w-full outline-none"
        style={{ maxWidth }}
      >
        <Glass variant="strong" className="w-full animate-rise p-6">
          {title && (
            <h2 className="mb-4 text-lg font-semibold tracking-tight text-ink-50">{title}</h2>
          )}
          {children}
        </Glass>
      </div>
    </div>
  );
}

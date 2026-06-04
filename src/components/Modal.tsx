import { type ReactNode, useEffect } from 'react';
import { Glass } from './Glass';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  maxWidth?: string;
}

export function Modal({ open, onClose, title, children, maxWidth = '28rem' }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="scrim" onClick={onClose} />
      <Glass variant="strong" className="relative w-full animate-rise p-6" style={{ maxWidth }}>
        {title && (
          <h2 className="mb-4 text-lg font-semibold tracking-tight text-ink-50">{title}</h2>
        )}
        {children}
      </Glass>
    </div>
  );
}

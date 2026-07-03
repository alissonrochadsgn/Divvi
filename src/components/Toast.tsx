import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { Glass } from './Glass';

type Toast = { id: number; text: string; kind: 'ok' | 'err' };
type Ctx = { push: (text: string, kind?: 'ok' | 'err') => void };

const ToastCtx = createContext<Ctx>({ push: () => {} });
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((text: string, kind: 'ok' | 'err' = 'ok') => {
    const id = Date.now() + Math.random();
    setItems(prev => [...prev, { id, text, kind }]);
    setTimeout(() => setItems(prev => prev.filter(t => t.id !== id)), 3200);
  }, []);
  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div
        className="pointer-events-none fixed bottom-6 left-1/2 z-[100] -translate-x-1/2 flex flex-col gap-2"
        role="status"
        aria-live="polite"
      >
        {items.map(t => (
          <Glass key={t.id} variant="strong" className="pointer-events-auto animate-rise px-4 py-2.5 text-sm">
            <span className="flex items-center gap-2">
              <span className={`dot ${t.kind === 'ok' ? 'dot-paid' : 'dot-overdue'}`} aria-hidden="true" />
              {t.text}
            </span>
          </Glass>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

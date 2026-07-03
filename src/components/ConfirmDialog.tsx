import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Modal } from './Modal';

// Substituto do window.confirm(): mesma ergonomia (await confirm({...})),
// mas com visual do app, botão destrutivo destacado e texto de ação claro.

export interface ConfirmOptions {
  title: string;
  message: ReactNode;
  confirmLabel?: string;   // ex: "Excluir serviço"
  cancelLabel?: string;
  danger?: boolean;        // pinta o botão de confirmação em tom destrutivo
}

type ConfirmFn = (opts: ConfirmOptions) => Promise<boolean>;

const Ctx = createContext<ConfirmFn>(async () => false);
export const useConfirm = () => useContext(Ctx);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<(v: boolean) => void>();

  const confirm = useCallback<ConfirmFn>((o) => {
    setOpts(o);
    return new Promise<boolean>(resolve => { resolver.current = resolve; });
  }, []);

  const close = (result: boolean) => {
    resolver.current?.(result);
    resolver.current = undefined;
    setOpts(null);
  };

  return (
    <Ctx.Provider value={confirm}>
      {children}
      <Modal open={!!opts} onClose={() => close(false)} title={opts?.title} maxWidth="24rem">
        <div className="text-sm leading-relaxed text-ink-300">{opts?.message}</div>
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn btn-ghost" onClick={() => close(false)} autoFocus={opts?.danger}>
            {opts?.cancelLabel ?? 'Cancelar'}
          </button>
          <button
            className={`btn sheen ${opts?.danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={() => close(true)}
          >
            {opts?.confirmLabel ?? 'Confirmar'}
          </button>
        </div>
      </Modal>
    </Ctx.Provider>
  );
}

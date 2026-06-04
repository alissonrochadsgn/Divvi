import { useEffect, useMemo, useState } from 'react';
import { Modal } from './Modal';
import { useToast } from './Toast';
import { buildChargeMessage, whatsappLink, type ChargeInput } from '../lib/charge';
import { buildPixPayload } from '../lib/pix';
import { qrToDataURL } from '../lib/qr';
import { fmtBRL } from '../lib/supabase';

interface Props {
  open: boolean;
  onClose: () => void;
  input: ChargeInput | null;
}

export function ChargeDialog({ open, onClose, input }: Props) {
  const { push } = useToast();
  const [text, setText] = useState('');

  useEffect(() => {
    if (open && input) setText(buildChargeMessage(input));
  }, [open, input]);

  const [showQr, setShowQr] = useState(false);
  const [qrUrl, setQrUrl] = useState('');

  // Pix Copia e Cola com o valor da pessoa já embutido.
  const pixCode = useMemo(() => {
    if (!input?.ownerPix || !(input.total > 0)) return null;
    return buildPixPayload({
      key: input.ownerPix,
      amount: input.total,
      merchantName: input.ownerName,
    });
  }, [input]);

  // Esconde o QR ao reabrir o diálogo para outra pessoa.
  useEffect(() => { if (open) setShowQr(false); }, [open, input]);

  // Gera a imagem do QR sob demanda (só quando o usuário pede).
  useEffect(() => {
    if (!showQr || !pixCode) { setQrUrl(''); return; }
    try {
      setQrUrl(qrToDataURL(pixCode, 220));
    } catch {
      push('Não foi possível gerar o QR', 'err');
    }
  }, [showQr, pixCode]); // eslint-disable-line

  if (!input) return null;

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      push(`${label} copiado`);
    } catch {
      push('Não foi possível copiar', 'err');
    }
  };

  const copy = () => copyText(text, 'Cobrança');

  const openWhats = () => {
    window.open(whatsappLink(text, input.phone), '_blank', 'noopener');
  };

  return (
    <Modal open={open} onClose={onClose} title={`Cobrar ${input.personName.split(' ')[0]}`} maxWidth="30rem">
      <div className="flex flex-col gap-3">
        {!input.ownerPix && (
          <div className="rounded-lg border border-amber-300/20 bg-amber-300/[0.08] px-3 py-2 text-xs text-amber-100">
            Você ainda não cadastrou sua chave Pix. Adicione em <span className="font-medium">Meu perfil</span> para incluí-la na cobrança.
          </div>
        )}
        <textarea
          className="field min-h-[180px] font-mono text-[13px] leading-relaxed"
          value={text}
          onChange={e => setText(e.target.value)}
        />

        {pixCode && (
          <div className="rounded-lg border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[10px] uppercase tracking-[0.16em] text-ink-300">
                Pix copia e cola · {fmtBRL(input.total)}
              </div>
              <div className="flex items-center gap-1">
                <button className="btn btn-ghost px-2.5 py-1 text-xs" onClick={() => setShowQr(v => !v)}>
                  {showQr ? 'Ocultar QR' : 'Ver QR'}
                </button>
                <button className="btn btn-ghost px-2.5 py-1 text-xs" onClick={() => copyText(pixCode, 'Código Pix')}>
                  Copiar código
                </button>
              </div>
            </div>
            <div className="mt-1.5 truncate font-mono text-[11px] text-ink-300" title={pixCode}>
              {pixCode}
            </div>
            {showQr && (
              <div className="mt-3 flex justify-center">
                {qrUrl ? (
                  <img
                    src={qrUrl}
                    alt="QR Code Pix"
                    width={200}
                    height={200}
                    className="rounded-xl p-2"
                    style={{ background: '#fff' }}
                  />
                ) : (
                  <div className="skeleton h-[200px] w-[200px] rounded-xl" />
                )}
              </div>
            )}
            <div className="mt-1 text-[10px] text-ink-400">
              O valor já vem embutido — a pessoa cola no app do banco (ou escaneia o QR) e confirma.
            </div>
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <button className="btn btn-ghost" onClick={onClose}>Fechar</button>
          <button className="btn btn-ghost" onClick={copy}>Copiar</button>
          <button className="btn btn-primary sheen" onClick={openWhats}>
            <WhatsIcon /> Abrir WhatsApp
          </button>
        </div>
      </div>
    </Modal>
  );
}

function WhatsIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15l-1.3 4.7 4.8-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.6-1.2.1-.2 0-.3 0-.5l-.7-1.7c-.2-.5-.4-.4-.5-.4h-.5a1 1 0 0 0-.7.3c-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1-.1-.1-.2-.2-.4-.3z"/>
    </svg>
  );
}

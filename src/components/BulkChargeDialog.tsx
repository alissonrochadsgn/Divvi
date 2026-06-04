import { Modal } from './Modal';
import { Avatar } from './Avatar';
import { useToast } from './Toast';
import { fmtBRL } from '../lib/supabase';
import { buildChargeMessage, whatsappLink } from '../lib/charge';
import type { Participant } from '../types';

export interface Debtor {
  participant: Participant;
  lines: { name: string; amount: number }[];
  total: number;
}

interface Props {
  open: boolean;
  onClose: () => void;
  debtors: Debtor[];
  monthLabel: string;
  ownerName: string;
  ownerPix: string | null;
}

export function BulkChargeDialog({ open, onClose, debtors, monthLabel, ownerName, ownerPix }: Props) {
  const { push } = useToast();
  const totalPending = debtors.reduce((a, d) => a + d.total, 0);

  const messageFor = (d: Debtor) =>
    buildChargeMessage({
      personName: d.participant.name,
      monthLabel,
      lines: d.lines,
      total: d.total,
      ownerName,
      ownerPix,
    });

  const openWhats = (d: Debtor) => {
    window.open(whatsappLink(messageFor(d), d.participant.phone), '_blank', 'noopener');
  };
  const copyOne = async (d: Debtor) => {
    try { await navigator.clipboard.writeText(messageFor(d)); push(`Cobrança de ${d.participant.name.split(' ')[0]} copiada`); }
    catch { push('Não foi possível copiar', 'err'); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Cobrar todos os devedores" maxWidth="34rem">
      {debtors.length === 0 ? (
        <div className="text-sm text-ink-300">Ninguém com cota em aberto neste mês. 🎉</div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between rounded-xl border border-[var(--accent-soft)] bg-[var(--accent-soft)] px-3 py-2">
            <span className="text-xs text-ink-200">{debtors.length} {debtors.length === 1 ? 'pessoa' : 'pessoas'} · {monthLabel}</span>
            <span className="text-sm font-semibold tnum text-[var(--accent)]">{fmtBRL(totalPending)}</span>
          </div>

          <div className="grid max-h-[50vh] gap-2 overflow-auto pr-1">
            {debtors.map(d => (
              <div key={d.participant.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={d.participant.name} emoji={d.participant.avatar_emoji} size={32} />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{d.participant.name}</div>
                    <div className="text-[11px] text-ink-400 tnum">
                      {d.lines.length} {d.lines.length === 1 ? 'cota' : 'cotas'} · {fmtBRL(d.total)}
                      {!d.participant.phone && <span className="text-amber-200/80"> · sem WhatsApp</span>}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button className="btn btn-ghost px-2.5 py-1 text-xs" onClick={() => copyOne(d)}>Copiar</button>
                  <button className="btn btn-primary sheen px-3 py-1.5 text-xs" onClick={() => openWhats(d)}>WhatsApp</button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button className="btn btn-ghost" onClick={onClose}>Fechar</button>
          </div>
        </div>
      )}
    </Modal>
  );
}

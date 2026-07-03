import { fmtBRL } from '../lib/supabase';
import { Avatar } from './Avatar';
import { XIcon } from './Icons';
import type { Share, Participant } from '../types';

interface Props {
  share: Share;
  participant: Participant;
  onTogglePaid: () => void;
  onRemove: () => void;
}

export function ShareRow({ share, participant, onTogglePaid, onRemove }: Props) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 transition hover:bg-white/[0.04]">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={participant.name} emoji={participant.avatar_emoji} size={28} />
        <div className="truncate text-sm">{participant.name}</div>
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <div className={`text-sm font-medium tnum ${share.paid ? 'text-ink-300 line-through' : 'text-ink-50'}`}>
          {fmtBRL(Number(share.amount))}
        </div>
        <button
          className="toggle"
          data-on={share.paid ? 'true' : 'false'}
          onClick={onTogglePaid}
          aria-label={share.paid ? 'Marcar como nao pago' : 'Marcar como pago'}
        />
        <button
          className="btn btn-ghost btn-icon h-8 w-8"
          onClick={onRemove}
          aria-label="Remover cota"
          title="Remover"
        >
          <XIcon />
        </button>
      </div>
    </div>
  );
}

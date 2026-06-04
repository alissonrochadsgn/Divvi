import { useMemo } from 'react';
import { Glass } from './Glass';
import { Avatar } from './Avatar';
import { fmtBRL } from '../lib/supabase';
import type { Share, Participant, UUID } from '../types';

interface Props {
  shares: Share[];
  participants: Participant[];
  monthlyTotal: number;
  onOpenPerson: (id: UUID) => void;
  onCharge: (p: Participant) => void;
}

export function Dashboard({ shares, participants, monthlyTotal, onOpenPerson, onCharge }: Props) {
  const partMap = useMemo(() => new Map(participants.map(p => [p.id, p])), [participants]);

  const totals = useMemo(() => {
    const byParticipant = new Map<string, { total: number; pending: number; paid: number; count: number; paidCount: number }>();
    for (const s of shares) {
      const cur = byParticipant.get(s.participant_id) ?? { total: 0, pending: 0, paid: 0, count: 0, paidCount: 0 };
      const amt = Number(s.amount);
      cur.total += amt;
      cur.count += 1;
      if (s.paid) { cur.paid += amt; cur.paidCount += 1; }
      else cur.pending += amt;
      byParticipant.set(s.participant_id, cur);
    }
    return participants
      .map(p => ({ p, ...(byParticipant.get(p.id) ?? { total: 0, pending: 0, paid: 0, count: 0, paidCount: 0 }) }))
      .filter(r => r.count > 0)
      .sort((a, b) => b.pending - a.pending);
  }, [shares, participants]);

  const totalAll = totals.reduce((a, r) => a + r.total, 0);
  const pendingAll = totals.reduce((a, r) => a + r.pending, 0);
  const paidAll = totalAll - pendingAll;
  const pct = totalAll > 0 ? Math.round((paidAll / totalAll) * 100) : 0;
  // Saldo: quanto as cotas cobrem do custo real dos serviços. Negativo = você banca a diferença.
  const balance = totalAll - monthlyTotal;

  return (
    <div className="grid gap-4">
      {/* KPIs */}
      <Glass variant="strong" className="p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-medium uppercase tracking-[0.18em] text-ink-300">Resumo do mês</h2>
          <div className="text-xs text-ink-400 tnum">{pct}% liquidado</div>
        </div>

        <div className="mt-3 flex flex-wrap items-end gap-x-8 gap-y-3">
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-ink-500">A receber</div>
            <div className="mt-0.5 text-4xl font-semibold tracking-tight tnum text-[var(--accent)]">{fmtBRL(pendingAll)}</div>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Kpi label="Total no mês" value={fmtBRL(totalAll)} />
            <Kpi label="Já pago" value={fmtBRL(paidAll)} />
            <Kpi label="Custo total" value={fmtBRL(monthlyTotal)} />
            <Kpi
              label={balance < 0 ? 'Falta cobrir' : 'Sobra'}
              value={fmtBRL(Math.abs(balance))}
              tone={balance < -0.005 ? 'bad' : balance > 0.005 ? 'good' : undefined}
            />
          </div>
        </div>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
          <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: 'var(--accent)' }} />
        </div>
      </Glass>

      {/* Por pessoa */}
      <Glass className="p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-medium uppercase tracking-[0.18em] text-ink-300">Quem deve</h3>
          <div className="text-xs text-ink-500">{totals.length} {totals.length === 1 ? 'pessoa' : 'pessoas'}</div>
        </div>
        {totals.length === 0 ? (
          <div className="rounded-lg border border-white/[0.05] bg-white/[0.02] py-6 text-center text-sm text-ink-400">
            Sem cotas neste ciclo. Crie serviços, atribua acessos e use “Popular cotas”.
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {totals.map(({ p, total, pending, paid, count, paidCount }) => {
              const settled = pending === 0;
              return (
                <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-2.5 transition hover:bg-white/[0.04]">
                  <button className="flex min-w-0 items-center gap-3 text-left" onClick={() => onOpenPerson(p.id)}>
                    <Avatar name={p.name} emoji={p.avatar_emoji} size={34} />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{p.name}</div>
                      <div className="text-[11px] text-ink-400 tnum">{paidCount}/{count} pago · {fmtBRL(paid)} de {fmtBRL(total)}</div>
                    </div>
                  </button>
                  <div className="flex shrink-0 items-center gap-2">
                    <div className="text-right">
                      <div className={`text-sm font-semibold tnum ${settled ? 'text-ink-400' : 'text-ink-50'}`}>{fmtBRL(pending)}</div>
                      <div className="flex items-center justify-end gap-1 text-[10px] text-ink-500">
                        <span className={`dot ${settled ? 'dot-paid' : 'dot-pending'}`} />{settled ? 'quitado' : 'em aberto'}
                      </div>
                    </div>
                    {!settled && (
                      <button className="btn btn-ghost px-2 py-1 text-xs" onClick={() => onCharge(p)} title="Cobrar">Cobrar</button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Glass>
    </div>
  );
}

function Kpi({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'bad' }) {
  const color = tone === 'good' ? 'text-[var(--accent)]' : tone === 'bad' ? 'text-rose-300' : 'text-ink-100';
  return (
    <div>
      <div className="text-[11px] uppercase tracking-[0.16em] text-ink-500">{label}</div>
      <div className={`mt-0.5 text-lg font-semibold tnum ${color}`}>{value}</div>
    </div>
  );
}

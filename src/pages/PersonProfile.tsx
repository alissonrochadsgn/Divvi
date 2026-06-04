import { useEffect, useMemo, useState } from 'react';
import { Glass } from '../components/Glass';
import { Avatar } from '../components/Avatar';
import { StreamingLogo } from '../components/StreamingLogo';
import { ChargeDialog } from '../components/ChargeDialog';
import { supabase, fmtBRL, monthNamesPT } from '../lib/supabase';
import { personBreakdown } from '../lib/compute';
import type { ChargeInput } from '../lib/charge';
import type { Service, Participant, AccessGrant, Share } from '../types';

interface Props {
  participant: Participant;
  services: Service[];
  grants: AccessGrant[];
  shares: Share[];
  year: number;
  month: number;
  ownerName: string;
  ownerPix: string | null;
  onBack: () => void;
  onEdit: (p: Participant) => void;
  onManageAccess: (p: Participant) => void;
  onCopy: (label: string, text: string) => void;
}

interface HistoryEntry {
  key: string;
  year: number;
  month: number;
  total: number;
  paid: number;
  count: number;
  paidCount: number;
}

export function PersonProfile({
  participant, services, grants, shares, year, month, ownerName, ownerPix,
  onBack, onEdit, onManageAccess, onCopy,
}: Props) {
  const bd = useMemo(
    () => personBreakdown(participant, services, grants, year, month, shares),
    [participant, services, grants, shares, year, month],
  );

  const [charge, setCharge] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[] | null>(null);

  const now = new Date();
  const curKey = now.getFullYear() * 12 + now.getMonth(); // mês atual em índice absoluto
  const isOverdue = (h: HistoryEntry) =>
    h.paid < h.total && (h.year * 12 + (h.month - 1)) < curKey;

  const lifetime = useMemo(() => {
    const hs = history ?? [];
    const paid = hs.reduce((a, h) => a + h.paid, 0);
    const pending = hs.reduce((a, h) => a + (h.total - h.paid), 0);
    const overdueMonths = hs.filter(isOverdue).length;
    return { paid, pending, months: hs.length, overdueMonths };
  }, [history]); // eslint-disable-line

  useEffect(() => {
    let alive = true;
    (async () => {
      setHistory(null);
      const { data, error } = await supabase
        .from('shares')
        .select('amount, paid, cycles(year, month)')
        .eq('participant_id', participant.id);
      if (!alive) return;
      if (error) { setHistory([]); return; }
      const m = new Map<string, HistoryEntry>();
      for (const row of (data ?? []) as any[]) {
        const c = Array.isArray(row.cycles) ? row.cycles[0] : row.cycles;
        if (!c) continue;
        const key = `${c.year}-${String(c.month).padStart(2, '0')}`;
        const e = m.get(key) ?? { key, year: c.year, month: c.month, total: 0, paid: 0, count: 0, paidCount: 0 };
        const amt = Number(row.amount);
        e.total += amt;
        e.count += 1;
        if (row.paid) { e.paid += amt; e.paidCount += 1; }
        m.set(key, e);
      }
      const arr = [...m.values()].sort((a, b) => (b.year - a.year) || (b.month - a.month));
      setHistory(arr);
    })();
    return () => { alive = false; };
  }, [participant.id]);

  const chargeInput: ChargeInput = {
    personName: participant.name,
    monthLabel: `${monthNamesPT[month - 1]} ${year}`,
    lines: bd.lines.map(l => ({ name: l.service.name, amount: l.amount })),
    total: bd.total,
    ownerName,
    ownerPix,
    phone: participant.phone,
  };

  return (
    <div className="animate-rise">
      <button className="btn btn-ghost mb-4 px-3 py-1.5 text-xs" onClick={onBack}>‹ Voltar</button>

      <Glass variant="strong" className="p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar name={participant.name} emoji={participant.avatar_emoji} size={64} />
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-semibold tracking-tight">{participant.name}</h1>
              <div className="mt-1 text-sm text-ink-300">
                {bd.servicesCount} {bd.servicesCount === 1 ? 'streaming ativo' : 'streamings ativos'} · {monthNamesPT[month - 1]} {year}
              </div>
              {participant.pix_key && (
                <button
                  className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-ink-400 hover:text-ink-100"
                  onClick={() => onCopy('Pix', participant.pix_key!)}
                  title="Copiar chave Pix"
                >
                  <span className="rounded bg-white/[0.06] px-1.5 py-0.5">Pix</span>
                  <span className="truncate max-w-[14rem]">{participant.pix_key}</span>
                  <span className="text-ink-500">copiar</span>
                </button>
              )}
            </div>
          </div>
          <div className="shrink-0 text-right">
            <div className="text-[11px] uppercase tracking-[0.18em] text-ink-400">Total / mês</div>
            <div className="mt-1 text-3xl font-semibold tracking-tight tnum text-[var(--accent)]">{fmtBRL(bd.total)}</div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button className="btn btn-primary sheen" disabled={bd.total <= 0} onClick={() => setCharge(true)}>Cobrar</button>
          <button className="btn btn-ghost" onClick={() => onManageAccess(participant)}>Gerenciar acessos</button>
          <button className="btn btn-ghost" onClick={() => onEdit(participant)}>Editar pessoa</button>
        </div>
      </Glass>

      <div className="mt-5">
        <h2 className="text-sm font-medium uppercase tracking-[0.18em] text-ink-300">Streamings de {participant.name.split(' ')[0]}</h2>
        {bd.lines.length === 0 ? (
          <Glass className="mt-3 p-6 text-center text-sm text-ink-300">
            Sem acessos ativos neste mês. Use “Gerenciar acessos” para incluir esta pessoa em streamings.
          </Glass>
        ) : (
          <div className="mt-3 grid gap-2">
            {bd.lines.map(l => (
              <Glass key={l.service.id} className="flex items-center justify-between gap-3 p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <StreamingLogo icon={l.service.icon} name={l.service.name} size={40} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium">{l.service.name}</span>
                      {l.paid === true && (
                        <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] text-[var(--accent)]">pago</span>
                      )}
                    </div>
                    <div className="text-[11px] text-ink-400 tnum">
                      dividido entre {l.people} {l.people === 1 ? 'pessoa' : 'pessoas'}
                      {l.endsAt
                        ? ` · até ${l.endsAt.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' })}`
                        : l.source === 'share' ? '' : ' · indefinido'}
                    </div>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-base font-semibold tnum">{fmtBRL(l.amount)}</div>
                  <div className="text-[10px] text-ink-500">por mês</div>
                </div>
              </Glass>
            ))}
          </div>
        )}
      </div>

      {/* Histórico de pagamentos */}
      <div className="mt-6">
        <h2 className="text-sm font-medium uppercase tracking-[0.18em] text-ink-300">Histórico de pagamentos</h2>
        {history === null ? (
          <div className="mt-3 grid gap-2">
            {[1, 2, 3].map(i => <div key={i} className="skeleton h-14" />)}
          </div>
        ) : history.length === 0 ? (
          <Glass className="mt-3 p-6 text-center text-sm text-ink-300">
            Ainda não há cotas registradas para esta pessoa. Gere as cotas em “Popular cotas”.
          </Glass>
        ) : (
          <div className="mt-3 grid gap-2">
            {/* Resumo vitalício */}
            <Glass variant="strong" className="grid grid-cols-3 gap-2 p-4">
              <div>
                <div className="text-[10px] uppercase tracking-[0.16em] text-ink-400">Já pago</div>
                <div className="mt-0.5 text-lg font-semibold tnum text-[var(--accent)]">{fmtBRL(lifetime.paid)}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.16em] text-ink-400">Em aberto</div>
                <div className={`mt-0.5 text-lg font-semibold tnum ${lifetime.pending > 0 ? 'text-ink-50' : 'text-ink-400'}`}>{fmtBRL(lifetime.pending)}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.16em] text-ink-400">Meses</div>
                <div className="mt-0.5 text-lg font-semibold tnum">
                  {lifetime.months}
                  {lifetime.overdueMonths > 0 && (
                    <span className="ml-1 align-middle text-[11px] font-medium text-rose-300">· {lifetime.overdueMonths} em atraso</span>
                  )}
                </div>
              </div>
            </Glass>

            {history.map(h => {
              const pct = h.total > 0 ? Math.round((h.paid / h.total) * 100) : 0;
              const settled = h.paid >= h.total && h.total > 0;
              const overdue = isOverdue(h);
              return (
                <Glass key={h.key} className={`p-3 ${overdue ? 'ring-1 ring-rose-400/20' : ''}`}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className={`dot ${settled ? 'dot-paid' : overdue ? 'dot-overdue' : 'dot-pending'}`} />
                      <div className="text-sm font-medium">{monthNamesPT[h.month - 1]} {h.year}</div>
                      <div className="text-[11px] text-ink-500 tnum">{h.paidCount}/{h.count} cotas</div>
                      {overdue && <span className="rounded-full bg-rose-400/15 px-2 py-0.5 text-[10px] text-rose-200">em atraso</span>}
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold tnum">{fmtBRL(h.paid)} <span className="text-ink-500">/ {fmtBRL(h.total)}</span></div>
                      <div className="text-[10px] text-ink-500">{settled ? 'quitado' : `${pct}% pago`}</div>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.05]">
                    <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: 'var(--accent)' }} />
                  </div>
                </Glass>
              );
            })}
          </div>
        )}
      </div>

      <ChargeDialog open={charge} onClose={() => setCharge(false)} input={chargeInput} />
    </div>
  );
}

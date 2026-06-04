import { useEffect, useState } from 'react';
import { Glass } from '../components/Glass';
import { supabase, fmtBRL, monthNamesPT } from '../lib/supabase';
import type { UUID } from '../types';

interface MonthAgg {
  month: number;
  total: number;
  paid: number;
  pending: number;
  count: number;
}

interface Props {
  householdId: UUID;
  year: number;
  projectedMonthly: number;   // custo total previsto (soma dos serviços)
  onChangeYear: (year: number) => void;
  onOpenMonth: (year: number, month: number) => void;
}

export function YearOverview({ householdId, year, projectedMonthly, onChangeYear, onOpenMonth }: Props) {
  const [data, setData] = useState<MonthAgg[] | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      setData(null);
      const { data: rows, error } = await supabase
        .from('cycles')
        .select('month, shares(amount, paid)')
        .eq('household_id', householdId)
        .eq('year', year);
      if (!alive) return;
      const map = new Map<number, MonthAgg>();
      if (!error) {
        for (const c of (rows ?? []) as any[]) {
          const agg: MonthAgg = { month: c.month, total: 0, paid: 0, pending: 0, count: 0 };
          for (const s of (c.shares ?? [])) {
            const amt = Number(s.amount);
            agg.total += amt;
            agg.count += 1;
            if (s.paid) agg.paid += amt; else agg.pending += amt;
          }
          map.set(c.month, agg);
        }
      }
      const arr: MonthAgg[] = [];
      for (let m = 1; m <= 12; m++) arr.push(map.get(m) ?? { month: m, total: 0, paid: 0, pending: 0, count: 0 });
      setData(arr);
    })();
    return () => { alive = false; };
  }, [householdId, year]);

  const yearTotal = (data ?? []).reduce((a, m) => a + m.total, 0);
  const yearPaid = (data ?? []).reduce((a, m) => a + m.paid, 0);
  const yearPending = (data ?? []).reduce((a, m) => a + m.pending, 0);

  return (
    <div className="animate-rise">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Visão anual</h1>
          <p className="mt-1 text-sm text-ink-300">Os 12 meses de {year} · toque num mês para abrir</p>
        </div>
        <div className="flex items-center gap-1">
          <button className="btn btn-icon btn-ghost" onClick={() => onChangeYear(year - 1)} aria-label="Ano anterior">‹</button>
          <div className="px-2 text-sm font-semibold tnum">{year}</div>
          <button className="btn btn-icon btn-ghost" onClick={() => onChangeYear(year + 1)} aria-label="Próximo ano">›</button>
        </div>
      </div>

      <Glass variant="strong" className="mt-4 grid grid-cols-3 gap-2 p-4">
        <Kpi label="Total no ano" value={fmtBRL(yearTotal)} />
        <Kpi label="Recebido" value={fmtBRL(yearPaid)} />
        <Kpi label="A receber" value={fmtBRL(yearPending)} accent />
      </Glass>

      {data === null ? (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {Array.from({ length: 12 }).map((_, i) => <div key={i} className="skeleton h-24" />)}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {data.map(m => {
            const has = m.count > 0;
            const pct = m.total > 0 ? Math.round((m.paid / m.total) * 100) : 0;
            const settled = has && m.pending === 0;
            return (
              <button
                key={m.month}
                onClick={() => onOpenMonth(year, m.month)}
                className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3 text-left transition hover:bg-white/[0.05]"
              >
                <div className="flex items-center justify-between">
                  <div className="text-sm font-medium">{monthNamesPT[m.month - 1]}</div>
                  {has && <span className={`dot ${settled ? 'dot-paid' : 'dot-pending'}`} />}
                </div>
                {has ? (
                  <>
                    <div className="mt-2 text-base font-semibold tnum">
                      {settled ? fmtBRL(m.total) : fmtBRL(m.pending)}
                    </div>
                    <div className="text-[10px] text-ink-500">{settled ? 'tudo pago' : 'a receber'} · {m.count} cotas</div>
                    <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: 'var(--accent)' }} />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="mt-2 text-sm text-ink-500">sem cotas</div>
                    {projectedMonthly > 0 && (
                      <div className="text-[10px] text-ink-600">previsto {fmtBRL(projectedMonthly)}</div>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Kpi({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="text-center">
      <div className="text-[10px] uppercase tracking-[0.16em] text-ink-500">{label}</div>
      <div className={`mt-1 text-lg font-semibold tnum ${accent ? 'text-[var(--accent)]' : ''}`}>{value}</div>
    </div>
  );
}

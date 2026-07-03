import { useState } from 'react';
import { monthNamesPT } from '../lib/supabase';
import { Glass } from './Glass';

interface Props {
  year: number;
  month: number;
  onChange: (year: number, month: number) => void;
}

const SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export function CycleSwitcher({ year, month, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(year);

  const now = new Date();
  const curY = now.getFullYear();
  const curM = now.getMonth() + 1;

  const go = (delta: number) => {
    let m = month + delta;
    let y = year;
    if (m < 1) { m = 12; y--; }
    if (m > 12) { m = 1; y++; }
    onChange(y, m);
  };

  const openGrid = () => { setViewYear(year); setOpen(true); };

  const pick = (m: number) => { onChange(viewYear, m); setOpen(false); };

  return (
    <div className="relative">
      <Glass variant="pill" className="flex items-center gap-1 px-1.5 py-1">
        <button className="btn btn-icon hover:bg-white/5" onClick={() => go(-1)} aria-label="Mês anterior">‹</button>
        <button className="px-3 text-sm font-medium tracking-tight tnum hover:text-white" onClick={openGrid} title="Escolher mês">
          {monthNamesPT[month - 1]} <span className="text-ink-300">{year}</span>
        </button>
        <button className="btn btn-icon hover:bg-white/5" onClick={() => go(1)} aria-label="Próximo mês">›</button>
      </Glass>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            className="absolute left-1/2 top-12 z-50 w-72 -translate-x-1/2 rounded-2xl border border-white/[0.1] p-3 shadow-2xl animate-rise"
            style={{ background: 'var(--menu-bg)' }}
          >
            <div className="mb-2 flex items-center justify-between">
              <button className="btn btn-icon hover:bg-white/5" onClick={() => setViewYear(y => y - 1)} aria-label="Ano anterior">‹</button>
              <div className="text-sm font-semibold tnum">{viewYear}</div>
              <button className="btn btn-icon hover:bg-white/5" onClick={() => setViewYear(y => y + 1)} aria-label="Próximo ano">›</button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {SHORT.map((label, i) => {
                const m = i + 1;
                const isSel = viewYear === year && m === month;
                const isNow = viewYear === curY && m === curM;
                return (
                  <button
                    key={m}
                    onClick={() => pick(m)}
                    className={`relative rounded-lg px-2 py-2.5 text-xs font-medium transition ${
                      isSel ? 'bg-ink-50 text-ink-950' : 'bg-white/[0.04] text-ink-100 hover:bg-white/[0.1]'
                    }`}
                  >
                    {label}
                    {isNow && !isSel && (
                      <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full" style={{ background: 'var(--accent)' }} />
                    )}
                  </button>
                );
              })}
            </div>
            <button
              className="mt-2.5 w-full rounded-lg bg-white/[0.04] py-2 text-xs text-ink-300 hover:bg-white/[0.08]"
              onClick={() => { onChange(curY, curM); setOpen(false); }}
            >
              Ir para o mês atual
            </button>
          </div>
        </>
      )}
    </div>
  );
}

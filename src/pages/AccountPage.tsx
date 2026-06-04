import { useState } from 'react';
import { Glass } from '../components/Glass';
import { Avatar } from '../components/Avatar';
import { supabase, fmtBRL } from '../lib/supabase';
import { useToast } from '../components/Toast';
import type { User } from '@supabase/supabase-js';

interface Stats {
  services: number;
  people: number;
  monthlyTotal: number;
}

interface Props {
  user: User;
  stats: Stats;
  onBack: () => void;
  onSignOut: () => void;
}

export function AccountPage({ user, stats, onBack, onSignOut }: Props) {
  const { push } = useToast();
  const meta = (user.user_metadata ?? {}) as Record<string, any>;
  const [fullName, setFullName] = useState<string>(meta.full_name ?? '');
  const [pix, setPix] = useState<string>(meta.pix_key ?? '');
  const [phone, setPhone] = useState<string>(meta.phone ?? '');
  const [busy, setBusy] = useState(false);

  const displayName = fullName || user.email?.split('@')[0] || 'Você';
  const created = user.created_at ? new Date(user.created_at) : null;

  const save = async () => {
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({
        data: { full_name: fullName || null, pix_key: pix || null, phone: phone || null },
      });
      if (error) throw error;
      push('Perfil atualizado');
    } catch (e: any) {
      push(e?.message ?? 'Erro ao salvar', 'err');
    } finally { setBusy(false); }
  };

  const resetPassword = async () => {
    if (!user.email) return;
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo: window.location.origin,
      });
      if (error) throw error;
      push('Email de redefinição de senha enviado');
    } catch (e: any) {
      push(e?.message ?? 'Erro', 'err');
    }
  };

  return (
    <div className="animate-rise">
      <button className="btn btn-ghost mb-4 px-3 py-1.5 text-xs" onClick={onBack}>‹ Voltar</button>

      <Glass variant="strong" className="p-6">
        <div className="flex items-center gap-4">
          <Avatar name={displayName} size={64} />
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight">{displayName}</h1>
            <div className="truncate text-sm text-ink-300">{user.email}</div>
            {created && (
              <div className="mt-1 text-xs text-ink-500">
                Membro desde {created.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2">
          <Stat label="Streamings" value={String(stats.services)} />
          <Stat label="Pessoas" value={String(stats.people)} />
          <Stat label="Total / mês" value={fmtBRL(stats.monthlyTotal)} />
        </div>
      </Glass>

      <Glass className="mt-5 p-5">
        <h2 className="text-sm font-medium uppercase tracking-[0.18em] text-ink-300">Dados do perfil</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Nome de exibição">
            <input className="field mt-1" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Seu nome" />
          </Field>
          <Field label="Telefone (opcional)">
            <input className="field mt-1" value={phone} onChange={e => setPhone(e.target.value)} placeholder="(00) 00000-0000" />
          </Field>
          <Field label="Sua chave Pix (opcional)">
            <input className="field mt-1" value={pix} onChange={e => setPix(e.target.value)} placeholder="Para receber dos amigos" />
          </Field>
          <Field label="Email">
            <input className="field mt-1 opacity-60" value={user.email ?? ''} disabled />
          </Field>
        </div>
        <div className="mt-4 flex justify-end">
          <button className="btn btn-primary sheen" disabled={busy} onClick={save}>
            {busy ? 'Salvando…' : 'Salvar perfil'}
          </button>
        </div>
      </Glass>

      <Glass className="mt-5 p-5">
        <h2 className="text-sm font-medium uppercase tracking-[0.18em] text-ink-300">Segurança</h2>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-ink-300">Redefinir senha por email</div>
          <button className="btn btn-ghost" onClick={resetPassword}>Enviar email</button>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
          <div className="text-sm text-ink-300">Encerrar a sessão neste dispositivo</div>
          <button className="btn btn-ghost text-rose-200" onClick={onSignOut}>Sair</button>
        </div>
      </Glass>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-3 text-center">
      <div className="text-[10px] uppercase tracking-[0.16em] text-ink-500">{label}</div>
      <div className="mt-1 truncate text-lg font-semibold tnum">{value}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[11px] uppercase tracking-[0.18em] text-ink-400">{label}</span>
      {children}
    </label>
  );
}

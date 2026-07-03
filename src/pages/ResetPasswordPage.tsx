import { useState } from 'react';
import { Glass } from '../components/Glass';
import { Brand } from '../components/Brand';
import { supabase } from '../lib/supabase';
import { useToast } from '../components/Toast';

// Mostrada quando o usuário chega pelo link de recuperação de senha
// (evento PASSWORD_RECOVERY do Supabase). A sessão já existe; falta trocar a senha.
export function ResetPasswordPage({ onDone }: { onDone: () => void }) {
  const { push } = useToast();
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (p1.length < 6) return push('Use ao menos 6 caracteres', 'err');
    if (p1 !== p2) return push('As senhas não conferem', 'err');
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: p1 });
      if (error) throw error;
      push('Senha atualizada — você já está conectado');
      onDone();
    } catch (e: any) {
      push(e?.message ?? 'Erro ao atualizar a senha', 'err');
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <Glass variant="strong" className="w-full max-w-sm p-7 animate-rise">
        <div className="mb-5 flex items-center gap-3">
          <Brand size={28} />
        </div>
        <h1 className="text-xl font-semibold tracking-tight">Criar nova senha</h1>
        <p className="mt-1 text-sm text-ink-300">
          Escolha a senha que você vai usar para entrar no Divvi.
        </p>
        <div className="mt-5 flex flex-col gap-3">
          <input
            className="field" type="password" autoComplete="new-password"
            placeholder="nova senha (mínimo 6 caracteres)"
            value={p1} onChange={e => setP1(e.target.value)}
          />
          <input
            className="field" type="password" autoComplete="new-password"
            placeholder="confirmar nova senha"
            value={p2} onChange={e => setP2(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && save()}
          />
          <button className="btn btn-primary sheen mt-1" disabled={busy} onClick={save}>
            {busy ? 'Salvando…' : 'Salvar nova senha'}
          </button>
          <button className="btn btn-ghost text-xs" onClick={onDone}>
            Continuar sem trocar a senha
          </button>
        </div>
      </Glass>
    </div>
  );
}

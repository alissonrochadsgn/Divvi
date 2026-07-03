import { useState } from 'react';
import { Glass } from '../components/Glass';
import { usePrefs, ACCENTS } from '../lib/prefs';
import { useVault } from '../lib/vault';
import { useToast } from '../components/Toast';
import { useConfirm } from '../components/ConfirmDialog';

interface Props {
  onBack: () => void;
  onImportSeed: () => void;
  onExport: () => void;
}

export function SettingsPage({ onBack, onImportSeed, onExport }: Props) {
  const { prefs, set, reset } = usePrefs();

  return (
    <div className="animate-rise">
      <button className="btn btn-ghost mb-4 px-3 py-1.5 text-xs" onClick={onBack}>‹ Voltar</button>

      <h1 className="text-2xl font-semibold tracking-tight">Configurações</h1>
      <p className="mt-1 text-sm text-ink-300">Personalize a aparência e o comportamento do Divvi.</p>

      <Glass className="mt-5 p-5">
        <h2 className="text-sm font-medium uppercase tracking-[0.18em] text-ink-300">Aparência</h2>

        <div className="mt-4">
          <div className="text-[11px] uppercase tracking-[0.18em] text-ink-400">Tema</div>
          <div className="mt-2 inline-flex rounded-full border border-white/[0.08] p-1">
            {([['dark', '🌙 Escuro'], ['light', '☀️ Claro']] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => set('theme', key)}
                className={`rounded-full px-4 py-1.5 text-xs transition ${prefs.theme === key ? 'bg-white/[0.1] text-ink-50' : 'text-ink-400 hover:text-ink-100'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <div className="text-[11px] uppercase tracking-[0.18em] text-ink-400">Cor de destaque</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {ACCENTS.map(a => (
              <button
                key={a.key}
                onClick={() => set('accent', a.key)}
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition ${prefs.accent === a.key ? 'border-white/60 bg-white/[0.08]' : 'border-white/[0.08] hover:border-white/30'}`}
              >
                <span className="h-3.5 w-3.5 rounded-full" style={{ background: a.solid }} />
                {a.label}
              </button>
            ))}
          </div>
        </div>

        <Row
          title="Densidade compacta"
          desc="Reduz espaçamentos para caber mais conteúdo na tela."
          on={prefs.density === 'compact'}
          onToggle={() => set('density', prefs.density === 'compact' ? 'cozy' : 'compact')}
        />
        <Row
          title="Reduzir animações"
          desc="Minimiza transições e efeitos de movimento."
          on={prefs.reduceMotion}
          onToggle={() => set('reduceMotion', !prefs.reduceMotion)}
        />
      </Glass>

      <Glass className="mt-5 p-5">
        <h2 className="text-sm font-medium uppercase tracking-[0.18em] text-ink-300">Comportamento</h2>
        <Row
          title="Gerar cotas automaticamente"
          desc="Ao abrir o mês atual, cria as cotas a partir dos acessos ativos sem precisar clicar."
          on={prefs.autoPopulate}
          onToggle={() => set('autoPopulate', !prefs.autoPopulate)}
        />
        <Row
          title="Revelar credenciais por padrão"
          desc="Mostra senhas dos serviços sem precisar clicar em “mostrar”."
          on={prefs.revealCredentials}
          onToggle={() => set('revealCredentials', !prefs.revealCredentials)}
        />
      </Glass>

      <VaultSection />

      <Glass className="mt-5 p-5">
        <h2 className="text-sm font-medium uppercase tracking-[0.18em] text-ink-300">Dados</h2>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm">Exportar dados</div>
            <div className="text-xs text-ink-400">Baixe um arquivo JSON com serviços, pessoas e acessos.</div>
          </div>
          <button className="btn btn-ghost" onClick={onExport}>Exportar JSON</button>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
          <div className="min-w-0">
            <div className="text-sm">Importar planilha “Devedores”</div>
            <div className="text-xs text-ink-400">Recria serviços, pessoas e cotas de Jan–Abr (todas pagas). Substitui os dados atuais.</div>
          </div>
          <button className="btn btn-ghost" onClick={onImportSeed}>Importar</button>
        </div>
      </Glass>

      <Glass className="mt-5 p-5">
        <h2 className="text-sm font-medium uppercase tracking-[0.18em] text-ink-300">Sobre</h2>
        <div className="mt-3 text-sm text-ink-300">
          <div className="flex justify-between"><span>Aplicativo</span><span className="text-ink-100">Divvi</span></div>
          <div className="mt-1.5 flex justify-between"><span>Versão</span><span className="tnum text-ink-100">0.3.0</span></div>
          <div className="mt-1.5 flex justify-between"><span>Stack</span><span className="text-ink-100">React · Supabase · Cloudflare</span></div>
        </div>
        <div className="mt-4 flex justify-end">
          <button className="btn btn-ghost text-xs" onClick={reset}>Restaurar padrões</button>
        </div>
      </Glass>
    </div>
  );
}

function VaultSection() {
  const vault = useVault();
  const { push } = useToast();
  const confirm = useConfirm();
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [busy, setBusy] = useState(false);

  const activate = async () => {
    if (p1.length < 6) return push('Use ao menos 6 caracteres', 'err');
    if (p1 !== p2) return push('As senhas não conferem', 'err');
    setBusy(true);
    try { await vault.setup(p1); push('Cofre ativado'); setP1(''); setP2(''); }
    catch { push('Não foi possível ativar o cofre', 'err'); }
    finally { setBusy(false); }
  };

  const unlock = async () => {
    if (!p1) return;
    setBusy(true);
    try {
      const ok = await vault.unlock(p1);
      push(ok ? 'Cofre desbloqueado' : 'Senha mestra incorreta', ok ? 'ok' : 'err');
      if (ok) setP1('');
    } finally { setBusy(false); }
  };

  const disable = async () => {
    const ok = await confirm({
      title: 'Desativar o cofre',
      message: 'As senhas já criptografadas ficarão ilegíveis em todos os dispositivos até você reativar o cofre com a mesma senha mestra.',
      confirmLabel: 'Desativar cofre',
      danger: true,
    });
    if (!ok) return;
    vault.disable();
    push('Cofre desativado');
  };

  return (
    <Glass className="mt-5 p-5">
      <h2 className="text-sm font-medium uppercase tracking-[0.18em] text-ink-300">Cofre de senhas</h2>
      <p className="mt-2 text-xs text-ink-400">
        Criptografa as senhas dos serviços no servidor (AES-256). Só você, com a senha mestra, consegue lê-las.
        Não há recuperação: se esquecer a senha mestra, as senhas criptografadas se perdem.
      </p>

      {vault.status === 'disabled' && (
        <div className="mt-4 grid gap-2 sm:max-w-sm">
          <input className="field" type="password" autoComplete="new-password" placeholder="senha mestra (mín. 6)" value={p1} onChange={e => setP1(e.target.value)} />
          <input className="field" type="password" autoComplete="new-password" placeholder="confirmar senha mestra" value={p2} onChange={e => setP2(e.target.value)} />
          <button className="btn btn-primary sheen mt-1" disabled={busy} onClick={activate}>Ativar cofre</button>
        </div>
      )}

      {vault.status === 'locked' && (
        <div className="mt-4 grid gap-2 sm:max-w-sm">
          <div className="text-xs text-amber-200">🔒 Cofre bloqueado neste dispositivo.</div>
          <input className="field" type="password" autoComplete="off" placeholder="senha mestra" value={p1}
            onChange={e => setP1(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') unlock(); }} />
          <div className="flex gap-2">
            <button className="btn btn-primary sheen flex-1" disabled={busy} onClick={unlock}>Desbloquear</button>
            <button className="btn btn-ghost" onClick={disable}>Desativar</button>
          </div>
        </div>
      )}

      {vault.status === 'unlocked' && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-[var(--accent)]">🔓 Cofre desbloqueado</div>
          <div className="flex gap-2">
            <button className="btn btn-ghost" onClick={() => { vault.lock(); push('Cofre bloqueado'); }}>Bloquear</button>
            <button className="btn btn-ghost" onClick={disable}>Desativar</button>
          </div>
        </div>
      )}
    </Glass>
  );
}

function Row({ title, desc, on, onToggle }: { title: string; desc: string; on: boolean; onToggle: () => void }) {
  return (
    <div className="mt-4 flex items-center justify-between gap-4 border-t border-white/[0.06] pt-4">
      <div className="min-w-0">
        <div className="text-sm">{title}</div>
        <div className="text-xs text-ink-400">{desc}</div>
      </div>
      <button className="toggle shrink-0" data-on={on ? 'true' : 'false'} onClick={onToggle} aria-label={title} />
    </div>
  );
}

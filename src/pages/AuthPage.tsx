import { useState } from 'react';
import { Glass } from '../components/Glass';
import { Brand } from '../components/Brand';
import { StreamingLogo } from '../components/StreamingLogo';
import { Avatar } from '../components/Avatar';
import { supabase, fmtBRL } from '../lib/supabase';
import { useToast } from '../components/Toast';

export function AuthPage() {
  const { push } = useToast();
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const submit = async () => {
    if (mode === 'forgot') {
      if (!email) return push('Informe o email da sua conta', 'err');
      setLoading(true);
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
        });
        if (error) throw error;
        setResetSent(true);
      } catch (e: any) {
        push(e?.message ?? 'Erro ao enviar o email', 'err');
      } finally { setLoading(false); }
      return;
    }
    if (!email || !password) return push('Preencha email e senha', 'err');
    setLoading(true);
    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        push('Conta criada — verifique seu email se necessário');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (e: any) {
      push(e?.message ?? 'Erro', 'err');
    } finally { setLoading(false); }
  };

  const signInWithGoogle = async () => {
    setOauthLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
          queryParams: { access_type: 'offline', prompt: 'select_account' },
        },
      });
      if (error) throw error;
    } catch (e: any) {
      push(e?.message ?? 'Erro ao entrar com Google', 'err');
      setOauthLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full">
      <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-5 py-10 lg:grid-cols-[1.1fr_minmax(0,420px)] lg:gap-14 lg:py-0">
        {/* ---------------- HERO ---------------- */}
        <section className="order-2 lg:order-1">
          <div className="mb-7 flex items-center gap-3">
            <Brand size={34} />
            <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-ink-300">
              rateio de streamings
            </span>
          </div>

          <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
            Divida as assinaturas.
            <br />
            <span className="text-ink-300">Sem planilha. Sem cobrança chata.</span>
          </h1>

          <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-300">
            O Divvi calcula sozinho quanto cada amigo paga em cada streaming, guarda os logins com segurança
            e mostra quem já acertou o mês. Você só informa o valor total — a gente divide.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-ink-300">
            <Feature>Divisão automática por pessoa</Feature>
            <Feature>Cofre de logins</Feature>
            <Feature>Controle de pagamentos</Feature>
          </div>

          <div className="mt-8 flex items-center gap-3">
            <div className="flex -space-x-2">
              {['Ari', 'Lívia', 'Vitor', 'Nayra'].map(n => (
                <Avatar key={n} name={n} size={30} className="ring-2 ring-black" />
              ))}
            </div>
            <p className="text-xs text-ink-400">
              Feito pra grupos de amigos, repúblicas e famílias que dividem o streaming.
            </p>
          </div>

          <div className="mt-9 hidden lg:block">
            <ProductPreview />
          </div>
        </section>

        {/* ---------------- AUTH CARD ---------------- */}
        <section className="order-1 w-full lg:order-2">
          <Glass variant="strong" className="p-7 animate-rise">
            <h2 className="text-2xl font-semibold tracking-tight">
              {mode === 'signin' ? 'Entrar no Divvi' : mode === 'signup' ? 'Criar sua conta' : 'Recuperar acesso'}
            </h2>
            <p className="mt-1 text-sm text-ink-300">
              {mode === 'signin' ? 'Bem-vindo de volta 👋'
                : mode === 'signup' ? 'Comece a dividir em segundos.'
                : 'Informe o email da conta e enviaremos um link para criar uma senha nova.'}
            </p>

            {mode !== 'forgot' && (
              <>
                <button className="btn btn-ghost mt-6 w-full" disabled={oauthLoading} onClick={signInWithGoogle}>
                  <GoogleMark />
                  {oauthLoading ? 'Conectando…' : 'Continuar com Google'}
                </button>

                <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-ink-500">
                  <div className="h-px flex-1 bg-white/[0.08]" />
                  ou com email
                  <div className="h-px flex-1 bg-white/[0.08]" />
                </div>
              </>
            )}

            {mode === 'forgot' && resetSent ? (
              <div className="mt-6 rounded-xl border border-[var(--accent-soft)] bg-[var(--accent-soft)] px-4 py-3 text-sm text-ink-100">
                Se existir uma conta para <span className="font-medium">{email}</span>, o link de
                redefinição já está a caminho. Confira também a caixa de spam.
              </div>
            ) : (
              <div className={`flex flex-col gap-3 ${mode === 'forgot' ? 'mt-6' : ''}`}>
                <input
                  className="field" type="email" placeholder="email" autoComplete="email"
                  value={email} onChange={e => setEmail(e.target.value)}
                  onKeyDown={e => mode === 'forgot' && e.key === 'Enter' && submit()}
                />
                {mode !== 'forgot' && (
                  <input
                    className="field" type="password" placeholder="senha (mínimo 6 caracteres)"
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password} onChange={e => setPassword(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && submit()}
                  />
                )}
                <button className="btn btn-primary mt-2 sheen" disabled={loading} onClick={submit}>
                  {loading ? '...'
                    : mode === 'signin' ? 'Entrar'
                    : mode === 'signup' ? 'Criar conta grátis'
                    : 'Enviar link de redefinição'}
                </button>
              </div>
            )}

            {mode === 'signin' && (
              <div className="mt-3 text-center">
                <button
                  className="text-xs text-ink-400 underline-offset-4 hover:text-ink-100 hover:underline"
                  onClick={() => { setResetSent(false); setMode('forgot'); }}
                >
                  Esqueci minha senha
                </button>
              </div>
            )}

            <div className="mt-5 text-center text-sm text-ink-400">
              {mode === 'signin' ? 'Ainda não tem conta? '
                : mode === 'signup' ? 'Já tem conta? '
                : 'Lembrou a senha? '}
              <button
                className="text-ink-50 underline-offset-4 hover:underline"
                onClick={() => { setResetSent(false); setMode(mode === 'signin' ? 'signup' : 'signin'); }}
              >
                {mode === 'signin' ? 'Cadastre-se' : 'Entrar'}
              </button>
            </div>
          </Glass>

          <p className="mt-4 text-center text-xs text-ink-500">
            Ao continuar, você concorda em dividir as contas de forma justa. 😄
          </p>
        </section>

        {/* Preview no mobile (abaixo) */}
        <section className="order-3 lg:hidden">
          <ProductPreview />
        </section>
      </div>
    </div>
  );
}

function Feature({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="grid h-5 w-5 place-items-center rounded-full" style={{ background: 'var(--accent-soft)' }}>
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 13l4 4L19 7" />
        </svg>
      </span>
      {children}
    </span>
  );
}

// Mockup do produto (faz as vezes de "screenshot").
function ProductPreview() {
  const rows = [
    { key: 'netflix', name: 'Netflix', total: 55.9, people: 4 },
    { key: 'spotify', name: 'Spotify', total: 34.9, people: 6 },
    { key: 'max', name: 'Max', total: 29.9, people: 5 },
  ];
  return (
    <Glass variant="strong" className="overflow-hidden p-4 shadow-2xl">
      <div className="flex items-center justify-between">
        <div className="text-[11px] uppercase tracking-[0.18em] text-ink-400">Resumo do mês</div>
        <div className="flex items-center gap-1.5 text-[11px] text-ink-400">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--accent)' }} /> 68% liquidado
        </div>
      </div>
      <div className="mt-2 flex items-end gap-2">
        <div className="text-3xl font-semibold tracking-tight tnum">{fmtBRL(184.2)}</div>
        <div className="pb-1 text-xs text-ink-400">a receber</div>
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
        <div className="h-full rounded-full" style={{ width: '68%', background: 'var(--accent)' }} />
      </div>

      <div className="mt-4 grid gap-2">
        {rows.map(r => (
          <div key={r.key} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-2.5">
            <div className="flex items-center gap-3">
              <StreamingLogo icon={`logo:${r.key}`} name={r.name} size={36} />
              <div>
                <div className="text-sm font-medium">{r.name}</div>
                <div className="text-[11px] text-ink-400 tnum">
                  {r.people} pessoas · <span style={{ color: 'var(--accent)' }}>{fmtBRL(r.total / r.people)}/pessoa</span>
                </div>
              </div>
            </div>
            <div className="text-sm font-semibold tnum text-ink-300">{fmtBRL(r.total)}</div>
          </div>
        ))}
      </div>
    </Glass>
  );
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"/>
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.71H.96v2.33A9 9 0 0 0 9 18z"/>
      <path fill="#FBBC05" d="M3.97 10.71A5.4 5.4 0 0 1 3.68 9c0-.59.1-1.17.29-1.71V4.96H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.04l3.01-2.33z"/>
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A8.99 8.99 0 0 0 9 0 9 9 0 0 0 .96 4.96l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"/>
    </svg>
  );
}

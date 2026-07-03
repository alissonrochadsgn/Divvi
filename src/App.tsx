import { useEffect, useRef, useState } from 'react';
import { supabase } from './lib/supabase';
import { AuthPage } from './pages/AuthPage';
import { HomePage } from './pages/HomePage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ConfirmProvider } from './components/ConfirmDialog';
import { ToastProvider, useToast } from './components/Toast';
import { PrefsProvider } from './lib/prefs';
import { VaultProvider } from './lib/vault';
import { Brand } from './components/Brand';
import type { Session } from '@supabase/supabase-js';

function Inner() {
  const { push } = useToast();
  const [session, setSession] = useState<Session | null>(null);
  const [householdId, setHouseholdId] = useState<string | null>(null);
  const [bootDone, setBootDone] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const booted = useRef(false);

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;

    // Captura erro de OAuth retornado em query OU hash (Supabase usa ambos).
    const url = new URL(window.location.href);
    const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
    const errCode = url.searchParams.get('error') ?? hash.get('error');
    const errDesc = url.searchParams.get('error_description') ?? hash.get('error_description');
    if (errCode || errDesc) {
      const msg = [errCode, errDesc].filter(Boolean).map(s => decodeURIComponent(s!).replace(/\+/g, ' ')).join(' — ');
      push(`OAuth: ${msg}`, 'err');
      // eslint-disable-next-line no-console
      console.error('[divvi/oauth]', { errCode, errDesc, href: window.location.href });
      // Limpa params de erro pra não persistir entre refreshes
      window.history.replaceState({}, '', url.pathname);
    }

    // Listener primeiro, depois getSession — assim pegamos o evento SIGNED_IN
    // que o SDK dispara quando processa o ?code=... automaticamente.
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      // Link de "esqueci minha senha": abre a tela de nova senha.
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      // Após o exchange completar, limpamos o ?code= da URL (o SDK já o consumiu).
      const u = new URL(window.location.href);
      if (u.searchParams.has('code')) {
        u.searchParams.delete('code');
        window.history.replaceState({}, '', u.pathname + (u.search || ''));
      }
    });

    supabase.auth.getSession().then(({ data }) => setSession(data.session));

    return () => sub.subscription.unsubscribe();
  }, []); // eslint-disable-line

  useEffect(() => {
    if (!session) {
      setHouseholdId(null);
      setBootDone(true);
      return;
    }
    (async () => {
      try {
        const { data, error } = await supabase.rpc('ensure_default_household');
        if (error) throw error;
        setHouseholdId(data as string);
      } catch (e: any) {
        push(e?.message ?? 'Erro ao criar household', 'err');
      } finally {
        setBootDone(true);
      }
    })();
  }, [session]); // eslint-disable-line

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  if (!bootDone) {
    return (
      <>
        <div className="ambient-bg" />
        <div className="ambient-grain" />
        <div className="min-h-screen flex items-center justify-center">
          <div className="flex flex-col items-center gap-4 animate-rise">
            <Brand size={32} />
            <div className="text-xs text-ink-400 animate-glow">carregando…</div>
          </div>
        </div>
      </>
    );
  }

  if (!session) {
    return (
      <>
        <div className="ambient-bg" />
        <div className="ambient-grain" />
        <AuthPage />
      </>
    );
  }

  if (recovery) {
    return (
      <>
        <div className="ambient-bg" />
        <div className="ambient-grain" />
        <ResetPasswordPage onDone={() => setRecovery(false)} />
      </>
    );
  }

  if (!householdId) {
    return (
      <>
        <div className="ambient-bg" />
        <div className="ambient-grain" />
        <div className="min-h-screen flex items-center justify-center text-sm text-ink-300">
          Inicializando seu espaço…
        </div>
      </>
    );
  }

  return (
    <HomePage
      user={session.user}
      householdId={householdId}
      onSignOut={signOut}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PrefsProvider>
        <VaultProvider>
          <ToastProvider>
            <ConfirmProvider>
              <Inner />
            </ConfirmProvider>
          </ToastProvider>
        </VaultProvider>
      </PrefsProvider>
    </ErrorBoundary>
  );
}

import { Component, type ReactNode } from 'react';

interface State { error: Error | null }

// Última linha de defesa: sem isto, qualquer exceção de render derruba o app
// inteiro para uma tela branca sem saída.
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    // eslint-disable-next-line no-console
    console.error('[divvi/error-boundary]', error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ background: 'var(--bg-0, #000)' }}>
        <div className="w-full max-w-sm rounded-2xl border border-white/[0.1] bg-white/[0.04] p-6 text-center">
          <div className="text-2xl">😵</div>
          <h1 className="mt-2 text-lg font-semibold tracking-tight text-ink-50">Algo quebrou por aqui</h1>
          <p className="mt-1 text-sm text-ink-300">
            Seus dados estão seguros no servidor. Recarregue a página para continuar.
          </p>
          <button className="btn btn-primary sheen mt-5 w-full" onClick={() => window.location.reload()}>
            Recarregar
          </button>
          <details className="mt-4 text-left text-[11px] text-ink-500">
            <summary className="cursor-pointer">Detalhes técnicos</summary>
            <pre className="mt-2 overflow-auto whitespace-pre-wrap break-words font-mono">
              {String(this.state.error?.stack ?? this.state.error)}
            </pre>
          </details>
        </div>
      </div>
    );
  }
}

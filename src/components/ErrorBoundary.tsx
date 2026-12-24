import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('Erro inesperado na aplicação:', error.message);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-screen w-screen flex items-center justify-center bg-[#0F172A] text-white px-6">
          <div className="max-w-md w-full bg-white text-neutral-900 rounded-lg p-6 shadow-xl text-center">
            <h1 className="font-display text-lg font-semibold text-neutral-950">
              Ocorreu um erro inesperado
            </h1>
            <p className="text-xs text-neutral-600 mt-2 leading-relaxed">
              Não foi possível concluir a operação. Recarregue a página para tentar novamente.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-4 py-2 text-xs font-semibold rounded-md bg-amber-600 text-white hover:bg-amber-700 transition-colors"
            >
              Recarregar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

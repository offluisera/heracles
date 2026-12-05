// Se uma tela quebra, mostra um aviso com "Recarregar" em vez de tela branca, e manda o erro para o log.
import { Component } from 'react';
import { reportError } from '../lib/errorReport';

// depois de publicar, abas abertas pedem arquivos que não existem mais: recarregar resolve
const isStaleChunk = (err) =>
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(
    String(err?.message || '')
  );

export default class AppErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(err, info) {
    if (isStaleChunk(err)) {
      // recarrega uma vez só, para não entrar em laço
      try {
        if (!sessionStorage.getItem('heracles_chunk_reload')) {
          sessionStorage.setItem('heracles_chunk_reload', '1');
          window.location.reload();
          return;
        }
      } catch {
        /* sem sessionStorage: mostra o aviso */
      }
    }
    reportError(err, { kind: 'react' });
    if (info?.componentStack) console.error(info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="min-h-screen bg-[#101010] text-white flex items-center justify-center p-6">
        <div className="max-w-sm text-center space-y-4">
          <h1 className="text-xl font-semibold">Algo deu errado nesta tela.</h1>
          <p className="text-white/70 text-sm">O erro já foi avisado. Recarregue para continuar.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2 rounded-lg bg-white text-black font-medium"
          >
            Recarregar
          </button>
        </div>
      </div>
    );
  }
}

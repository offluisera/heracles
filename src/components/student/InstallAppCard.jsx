// Convite para instalar o app na tela do celular (Android: botão; iPhone: passo a passo)
import React, { useEffect, useState } from 'react';
import { Smartphone, Share, X } from 'lucide-react';
import { canPromptInstall, isIOS, isStandalone, promptInstall, subscribeInstall } from '../../lib/pwa';

const DISMISS_KEY = 'heracles_install_dismissed';

export default function InstallAppCard({ dismissible = false }) {
  const [canInstall, setCanInstall] = useState(canPromptInstall());
  const [dismissed, setDismissed] = useState(() => {
    try {
      return dismissible && localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => subscribeInstall(() => setCanInstall(canPromptInstall())), []);

  if (isStandalone() || dismissed) return null;
  const ios = isIOS();
  if (!canInstall && !ios) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* sem armazenamento: some só nesta visita */
    }
  };

  return (
    <section className="rounded-[20px] border border-[#CCFF00]/30 bg-[#CCFF00]/[0.05] p-4 flex items-start gap-3" aria-labelledby="install-title">
      <div className="w-10 h-10 rounded-xl bg-[#CCFF00] text-[#101010] flex items-center justify-center shrink-0">
        <Smartphone className="w-5 h-5" />
      </div>
      <div className="min-w-0 flex-1 space-y-1.5">
        <h2 id="install-title" className="text-sm font-extrabold text-white">Instale o app no celular</h2>
        {ios ? (
          <p className="text-[11px] text-[var(--g-mut)] leading-relaxed">
            No Safari, toque em <Share className="inline w-3.5 h-3.5 -mt-0.5 text-white" aria-label="Compartilhar" /> e depois em{' '}
            <strong className="text-white">Adicionar à Tela de Início</strong>. O ícone fica na tela e a ficha abre mesmo sem internet.
          </p>
        ) : (
          <>
            <p className="text-[11px] text-[var(--g-mut)] leading-relaxed">Ícone na tela inicial, abre em tela cheia e a ficha funciona sem internet.</p>
            <button
              type="button"
              onClick={() => promptInstall()}
              className="mt-1 px-3.5 py-2 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold active:scale-95 transition-transform"
            >
              Instalar app
            </button>
          </>
        )}
      </div>
      {dismissible && (
        <button type="button" onClick={dismiss} aria-label="Dispensar" className="p-1 rounded-lg text-[var(--g-mut)] hover:text-white hover:bg-white/10 shrink-0">
          <X className="w-4 h-4" />
        </button>
      )}
    </section>
  );
}

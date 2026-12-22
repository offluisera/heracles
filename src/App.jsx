// Escolhe o shell: a landing abre leve (sem Firebase); qualquer outra página carrega o app completo.
import { Suspense, lazy, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { PublicProvider } from './context/PublicProvider';
import { SIGNED_IN_HINT } from './context/heraclesStore';
import { SESSION_KEY } from './context/shared';
import { IS_DEMO } from './lib/env';
import { applyPageMeta } from './lib/pageMeta';
import TopCommandBar from './components/layout/TopCommandBar';
import SystemStatusBanner from './components/layout/SystemStatusBanner';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const PrivateApp = lazy(() => import('./PrivateApp'));

// quem está logado vê a landing com a barra do painel: precisa do app completo
function hasSession() {
  try {
    return Boolean(localStorage.getItem(IS_DEMO ? SESSION_KEY : SIGNED_IN_HINT));
  } catch {
    return false;
  }
}

function PublicLanding() {
  return (
    <PublicProvider>
      <div className="min-h-screen bg-[#101010] text-white flex flex-col">
        <SystemStatusBanner />
        <TopCommandBar />
        <div className="flex-1">
          <Suspense fallback={null}>
            <LandingPage />
          </Suspense>
        </div>
      </div>
    </PublicProvider>
  );
}

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => applyPageMeta(pathname), [pathname]);
  // depois de abrir o app completo, fica nele (voltar para a landing não desmonta a sessão)
  const full = useRef(false);
  if (pathname !== '/' || hasSession()) full.current = true;
  if (!full.current) return <PublicLanding />;
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#101010]" />}>
      <PrivateApp />
    </Suspense>
  );
}

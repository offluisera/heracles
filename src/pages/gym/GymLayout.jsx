// src/pages/gym/GymLayout.jsx
import { useLayoutEffect, useRef } from 'react';
import { Outlet, useLocation, Navigate, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { useHeracles } from '../../context/HeraclesContext';
import { useGymMetrics } from '../../hooks/useGymMetrics';
import Sidebar from '../../components/gym/Sidebar';
import AnnouncementsBar from '../../components/gym/AnnouncementsBar';

export default function GymLayout() {
  const { store, session, toast, logout, firebaseConnected, selectActiveAcademy } = useHeracles();
  const navigate = useNavigate();
  const metrics = useGymMetrics();
  const location = useLocation();

  const frameRef = useRef(null);
  const toastRef = useRef(null);
  const mainWrapperRef = useRef(null);

  // Abertura com revelação em círculo crescente (do canto superior esquerdo)
  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      if (frameRef.current) {
        gsap.fromTo(
          frameRef.current,
          { clipPath: 'circle(0% at 14% 10%)' },
          {
            clipPath: 'circle(150% at 14% 10%)',
            duration: 1.1,
            ease: 'power3.inOut',
            clearProps: 'clipPath',
          }
        );
      }
    });
    return () => mm.revert();
  }, []);

  // Animação de Toast flutuante com leve inclinação física
  useLayoutEffect(() => {
    if (!toast || !toastRef.current) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(
        toastRef.current,
        { opacity: 0, y: 20, rotate: -2 },
        { opacity: 1, y: 0, rotate: 0, duration: 0.45, ease: 'back.out(1.6)' }
      );
    });
    return () => mm.revert();
    // anima só quando chega um aviso novo (id muda)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast?.id]);

  // Defesa em profundidade: restringe painel a gym_admin, instructor e super_admin
  if (!['gym_admin', 'instructor', 'super_admin'].includes(session?.role)) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="gym-theme min-h-screen bg-[var(--g-page)] p-2 sm:p-3 selection:bg-[#CCFF00] selection:text-[#101010]">
      {/* Frame Externo Neon com bordas arredondadas e sombra suave */}
      <div
        ref={frameRef}
        className="gym-frame flex flex-col md:grid md:grid-cols-[232px_1fr] min-h-[calc(100vh-24px)] p-2 sm:p-2.5 md:pl-0 shadow-2xl overflow-hidden"
      >
        {/* Barra Lateral Neon com Texto Obsidiana */}
        <Sidebar
          metrics={metrics}
          session={session}
          firebaseConnected={firebaseConnected}
          onLogout={logout}
          onBackToMaster={() => {
            selectActiveAcademy(null);
            navigate('/master/academias');
          }}
          units={(session?.academyIds || []).map((id) => (store?.academies || []).find((x) => x.id === id) || { id, name: id })}
          onSwitchUnit={(id) => {
            selectActiveAcademy(id);
            navigate('/gym/painel');
          }}
        />

        {/* Painel Principal Escuro em Obsidiana */}
        <main
          ref={mainWrapperRef}
          className="gym-panel p-4 sm:p-6 lg:p-7 overflow-y-auto no-scrollbar relative min-h-[500px]"
        >
          {/* Toast Notifier Flutuante Centralizado */}
          {toast && (
            <div
              ref={toastRef}
              role={toast.type === 'error' ? 'alert' : 'status'}
              aria-live="polite"
              className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 text-xs font-bold border backdrop-blur-md ${
                toast.type === 'error'
                  ? 'bg-[#EF4444]/90 text-white border-[#EF4444]'
                  : 'bg-[#101010]/95 text-white border-white/20'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  toast.type === 'error' ? 'bg-white' : 'bg-[#CCFF00]'
                }`}
              />
              <span>{toast.message}</span>
            </div>
          )}

          {/* Troca de rota com key para re-trigger das animações e transições */}
          <div key={location.pathname} className="h-full">
            <div className="mb-4 empty:hidden">
              <AnnouncementsBar academyId={metrics.academy?.id} />
            </div>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

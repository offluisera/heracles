import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Dumbbell,
  Crown,
  Smartphone,
  LogIn,
  CheckCircle2,
  LogOut,
  ArrowUpRight,
  Cloud,
  ChevronRight,
  ShieldCheck,
  Building2,
  ArrowLeft,
  Menu,
  X,
} from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { KineticSlotLabel } from '../ui/KineticComponents';
import { homeForRole } from '../../utils/access';

// Seções da landing no menu (ordem da página)
const LANDING_LINKS = [
  { id: 'calculadora', label: 'Calculadora' },
  { id: 'como-funciona', label: 'Como funciona' },
  { id: 'aluno-app', label: 'App do aluno' },
  { id: 'planos', label: 'Planos' },
  { id: 'faq', label: 'Dúvidas' },
];

// Header da landing: some ao rolar para baixo (não cobre as cenas fixas do notebook/celular),
// volta ao rolar para cima, e marca a seção que está na tela.
function useLandingHeader(enabled) {
  const [hidden, setHidden] = useState(false);
  const [active, setActive] = useState('');

  useEffect(() => {
    if (!enabled) return undefined;
    let lastY = window.scrollY;
    let raf = 0;
    // seção ativa = a do menu que contém o meio da tela (nenhuma, se o meio cai em outra)
    const pickActive = () => {
      const mid = window.innerHeight * 0.5;
      let found = '';
      for (const l of LANDING_LINKS) {
        const el = document.getElementById(l.id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.top <= mid && r.bottom > mid) {
          found = l.id;
          break;
        }
      }
      setActive(found);
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        const dy = y - lastY;
        if (y < 120) setHidden(false);
        else if (dy > 6) setHidden(true);
        else if (dy < -6) setHidden(false);
        lastY = y;
        pickActive();
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    pickActive();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, [enabled]);

  return { hidden, active };
}

export default function TopCommandBar() {
  const { toast, store, session, logout, firebaseConnected, selectActiveAcademy } =
    useHeracles();
  const location = useLocation();
  const navigate = useNavigate();

  const isLanding = location.pathname === '/';
  const isLogin = location.pathname === '/login';
  const isMaster = location.pathname.startsWith('/master');
  const isSuperAdmin = session?.role === 'super_admin';

  // Verifica se o Super Admin está no modo de impersonation de uma unidade específica
  const operatingAcademy =
    session?.academyId && isSuperAdmin && !isMaster
      ? (store?.academies || []).find((a) => a.id === session.academyId)
      : null;

  // Contador de fichas solicitadas (só relevante dentro da operação da academia, não no SaaS Master)
  const workoutRequestsCount = isMaster
    ? 0
    : (store?.students || []).filter((s) => s?.workout_request && s.active !== false).length;

  const { hidden, active } = useLandingHeader(isLanding);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuBtnRef = useRef(null);

  // Menu do celular: fecha com Esc e ao trocar de página
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);
  useEffect(() => setMenuOpen(false), [location.pathname]);

  const handleReturnToMaster = () => {
    selectActiveAcademy(null);
    navigate('/master/academias');
  };

  return (
    <>
      {/* Faixa Âmbar Fixa de Impersonation (Contexto de Operação de Unidade) */}
      {operatingAcademy && (
        <aside
          role="status"
          aria-label="Aviso de Impersonação Ativa"
          className="bg-[#F59E0B] text-[#101010] px-4 py-2 text-xs font-bold flex flex-wrap items-center justify-between gap-3 border-b border-black/20 z-[60]"
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#101010] animate-pulse" />
            <span>
              Você está operando:{' '}
              <span className="font-extrabold underline">{operatingAcademy.name}</span>{' '}
              ({operatingAcademy.city_state})
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Link
              to="/gym"
              className="px-2.5 py-1 bg-[#101010] text-[#CCFF00] hover:bg-black font-extrabold uppercase tracking-wider text-[11px] transition-colors"
            >
              Painel da Academia
            </Link>
            <Link
              to="/app"
              className="px-2.5 py-1 bg-[#101010] text-white hover:bg-black font-extrabold uppercase tracking-wider text-[11px] transition-colors"
            >
              App do Aluno
            </Link>
            <button
              type="button"
              onClick={handleReturnToMaster}
              className="px-2.5 py-1 bg-white text-[#101010] hover:bg-white/90 font-extrabold uppercase tracking-wider text-[11px] transition-colors"
            >
              Voltar ao Master ✕
            </button>
          </div>
        </aside>
      )}

      {isLanding && (
        <a href="#conteudo" className="skip-link">
          Pular para o conteúdo
        </a>
      )}

      <header
        className={`sticky top-0 z-50 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          isLanding || isLogin
            ? 'px-3 sm:px-6 py-3'
            : 'bg-[#101010]/90 backdrop-blur-md border-b border-white/[0.08]'
        } ${isLanding && hidden && !menuOpen ? '-translate-y-[calc(100%+12px)]' : 'translate-y-0'}`}
      >
        <div
          className={`flex items-center justify-between gap-4 ${
            isLanding || isLogin
              ? 'max-w-[1240px] mx-auto h-14 pl-5 pr-2 rounded-full bg-[#151515]/75 backdrop-blur-xl backdrop-saturate-150 border border-white/[0.09] shadow-[0_20px_50px_-24px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.06)]'
              : 'max-w-[1440px] mx-auto px-4 sm:px-8 h-16'
          }`}
        >
          {/* Assinatura Tipográfica HERACLES. */}
          <div className="flex items-center gap-6 min-w-0">
            <Link
              to="/"
              className="font-display-heracles text-2xl tracking-tight text-white flex items-center min-h-[44px] select-none group shrink-0"
            >
              <span>HERACLES</span>
              <span className="text-[#CCFF00] transition-transform duration-300 group-hover:translate-x-0.5">
                .
              </span>
            </Link>

            {isLogin ? null : isLanding ? (
              <nav
                aria-label="Seções do site"
                className="hidden lg:flex items-center gap-1 text-xs font-semibold text-[#8E8E93]"
              >
                {LANDING_LINKS.map((l) => {
                  const on = active === l.id;
                  return (
                    <a
                      key={l.id}
                      href={`#${l.id}`}
                      aria-current={on ? 'true' : undefined}
                      className={`relative px-3.5 py-2 rounded-full transition-colors hover:text-white hover:bg-white/[0.05] ${on ? 'text-white bg-white/[0.07]' : ''}`}
                    >
                      {l.label}
                      <span
                        aria-hidden="true"
                        className={`absolute left-1/2 -translate-x-1/2 bottom-1 w-1 h-1 rounded-full bg-[#CCFF00] transition-transform duration-300 ${
                          on ? 'scale-100' : 'scale-0'
                        }`}
                      />
                    </a>
                  );
                })}
              </nav>
            ) : isMaster && !operatingAcademy ? (
              // Modo Master limpo: sem misturar atalhos da academia e sem selo de alunos
              <nav
                aria-label="Ambiente Master"
                className="flex items-center gap-2"
              >
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#161616] border border-white/[0.08] text-xs font-medium text-white/90">
                  <Crown className="w-3.5 h-3.5 text-[#CCFF00]" />
                  <span>Painel master</span>
                </div>
              </nav>
            ) : (
              <nav
                aria-label="Ambientes do Sistema"
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0"
              >
                <NavLink
                  to="/gym"
                  className={({ isActive }) =>
                    `btn-tactile px-3.5 py-2 text-xs font-bold uppercase tracking-wider border flex items-center gap-2 whitespace-nowrap ${
                      isActive
                        ? 'bg-[#CCFF00] text-[#101010] border-[#CCFF00] font-extrabold'
                        : 'bg-[#161616] text-white/80 border-white/[0.08] hover:bg-[#1F1F1F] hover:text-white'
                    }`
                  }
                >
                  <Dumbbell className="w-3.5 h-3.5" />
                  <span>Painel da Academia</span>
                  {workoutRequestsCount > 0 && (
                    <span className="num-tabular px-1.5 py-0.2 text-[10px] font-extrabold bg-[#101010] text-[#CCFF00]">
                      {workoutRequestsCount}
                    </span>
                  )}
                </NavLink>

                <NavLink
                  to="/app"
                  className={({ isActive }) =>
                    `btn-tactile px-3.5 py-2 text-xs font-bold uppercase tracking-wider border flex items-center gap-2 whitespace-nowrap ${
                      isActive
                        ? 'bg-[#CCFF00] text-[#101010] border-[#CCFF00] font-extrabold'
                        : 'bg-[#161616] text-white/80 border-white/[0.08] hover:bg-[#1F1F1F] hover:text-white'
                    }`
                  }
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Web App do Aluno</span>
                </NavLink>

                {isSuperAdmin && (
                  <NavLink
                    to="/master"
                    className={({ isActive }) =>
                      `btn-tactile px-3.5 py-2 text-xs font-bold uppercase tracking-wider border flex items-center gap-2 whitespace-nowrap ${
                        isActive
                          ? 'bg-[#CCFF00] text-[#101010] border-[#CCFF00] font-extrabold'
                          : 'bg-[#161616] text-white/80 border-white/[0.08] hover:bg-[#1F1F1F] hover:text-white'
                      }`
                    }
                  >
                    <Crown className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Painel master</span>
                    <span className="sm:hidden">Master</span>
                  </NavLink>
                )}
              </nav>
            )}
          </div>

          {/* Ações Direita */}
          <div className="flex items-center gap-2.5 shrink-0">
            {isLogin ? (
              <Link
                to="/"
                className="group btn-tactile inline-flex items-center gap-2 h-10 px-4 rounded-full text-xs font-semibold text-[#B8B8BE] hover:text-white hover:bg-white/[0.06]"
                title="Voltar ao site institucional"
              >
                <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" />
                <span>Site Público</span>
              </Link>
            ) : isLanding ? (
              <>
                {session ? (
                  <NavLink
                    to={homeForRole(session.role)}
                    className="btn-tactile px-3 py-1.5 text-xs font-bold text-[#CCFF00] hover:text-white border border-[#CCFF00]/30 bg-[#CCFF00]/10 hover:bg-[#CCFF00]/20"
                    title="Acessar painel"
                  >
                    Ir para meu painel
                  </NavLink>
                ) : (
                  <NavLink
                    to="/login"
                    className="btn-tactile hidden sm:inline-flex items-center h-10 px-4 rounded-full text-xs font-semibold text-white/80 hover:text-white hover:bg-white/[0.06]"
                    title="Acesso de clientes"
                  >
                    Entrar
                  </NavLink>
                )}

                <a
                  href="#demonstracao"
                  className="group btn-kinetic-primary h-11 sm:h-10 px-4 sm:px-5 rounded-full text-xs font-extrabold uppercase tracking-wider inline-flex items-center"
                >
                  <span className="sm:hidden relative z-[1]">Demonstração</span>
                  <span className="hidden sm:inline-flex">
                    <KineticSlotLabel
                      label="Agendar Demonstração"
                      icon={ArrowUpRight}
                      iconPosition="right"
                    />
                  </span>
                </a>

                <button
                  ref={menuBtnRef}
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-expanded={menuOpen}
                  aria-controls="menu-landing"
                  aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
                  className="lg:hidden w-11 h-11 rounded-full inline-flex items-center justify-center border border-white/[0.12] bg-white/[0.04] text-white hover:bg-white/[0.08] transition-colors"
                >
                  {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </>
            ) : (
              <>
                {/* Indicador Discreto de Sincronização Cloud Firestore com Tooltip */}
                <div
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#161616] border border-white/[0.08] text-[11px] text-[#8E8E93] select-none"
                  title={
                    firebaseConnected
                      ? 'Sincronização em Tempo Real: Cloud Firestore (São Paulo, sa-east1)'
                      : 'Modo Offline: Armazenamento em Cache Local'
                  }
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      firebaseConnected ? 'bg-[#22C55E]' : 'bg-[#CCFF00]'
                    }`}
                  />
                  <span className="hidden sm:inline font-mono text-[10px] tracking-wide uppercase">
                    {firebaseConnected ? 'Cloud Sync' : 'Cache Local'}
                  </span>
                </div>

                <Link
                  to="/"
                  className="btn-tactile hidden md:inline-flex items-center px-3 py-1.5 text-xs font-semibold text-[#8E8E93] hover:text-white border border-white/[0.08] bg-[#161616] hover:bg-[#1F1F1F]"
                  title="Acessar página inicial do site institucional"
                >
                  Site Público
                </Link>

                {session ? (
                  <button
                    type="button"
                    onClick={logout}
                    className="btn-tactile px-3 py-1.5 text-xs font-semibold text-white/90 hover:text-white border border-white/[0.08] bg-[#161616] hover:bg-[#1F1F1F] inline-flex items-center gap-1.5"
                    title="Encerrar sessão ativa"
                  >
                    <LogOut className="w-3.5 h-3.5 text-[#8E8E93]" />
                    <span className="hidden sm:inline">Sair</span>
                  </button>
                ) : (
                  <NavLink
                    to="/login"
                    className="group btn-kinetic-primary px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider inline-flex items-center"
                  >
                    <KineticSlotLabel
                      label="Entrar"
                      icon={LogIn}
                      iconPosition="left"
                    />
                  </NavLink>
                )}
              </>
            )}
          </div>
        </div>

        {/* Menu do celular/tablet da landing */}
        {isLanding && menuOpen && (
          <nav
            id="menu-landing"
            aria-label="Seções do site"
            className="lg:hidden mt-2 rounded-[24px] border border-white/[0.09] bg-[#151515]/95 backdrop-blur-xl shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)] max-h-[calc(100dvh-90px)] overflow-y-auto"
          >
            <ul className="px-5 py-2">
              {LANDING_LINKS.map((l) => (
                <li key={l.id}>
                  <a
                    href={`#${l.id}`}
                    onClick={() => setMenuOpen(false)}
                    aria-current={active === l.id ? 'true' : undefined}
                    className={`flex items-center justify-between min-h-[52px] border-b border-white/[0.06] font-display-heracles text-2xl uppercase ${
                      active === l.id ? 'text-[#CCFF00]' : 'text-white'
                    }`}
                  >
                    {l.label}
                    <ChevronRight className="w-5 h-5 text-[#8E8E93]" aria-hidden="true" />
                  </a>
                </li>
              ))}
              {!session && (
                <li>
                  <Link
                    to="/login"
                    className="flex items-center justify-between min-h-[52px] text-sm font-bold text-[#8E8E93]"
                  >
                    Entrar na minha conta
                    <LogIn className="w-5 h-5" aria-hidden="true" />
                  </Link>
                </li>
              )}
            </ul>
          </nav>
        )}
      </header>

      {/* Toast Global de Feedback Tátil */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[100] max-w-md bg-[#161616] border border-[#CCFF00] text-white px-4 py-3 shadow-neon flex items-center gap-3"
        >
          <CheckCircle2 className="w-5 h-5 text-[#CCFF00] shrink-0" />
          <p className="text-xs sm:text-sm font-semibold leading-snug">{toast.message}</p>
        </div>
      )}
    </>
  );
}

import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Wallet,
  Users,
  Dumbbell,
  PanelsTopLeft,
  Settings,
  ScrollText,
  Plus,
  MoreHorizontal,
  Download,
  ExternalLink,
  RotateCcw,
  Filter,
  Target,
  Radio,
  Megaphone,
  TrendingUp,
} from 'lucide-react';
import ConfirmDialog from './components/ConfirmDialog';
import './master.css';

// Menu do painel master (nomes curtos: é ferramenta, não vitrine)
const NAVIGATION_ITEMS = [
  { path: '/master/visao-geral', label: 'Visão geral', hint: 'Receita, riscos e o que pede atenção hoje.', icon: LayoutDashboard },
  { path: '/master/academias', label: 'Academias', hint: 'Contratos, planos, vencimentos e box de prêmios.', icon: Building2 },
  { path: '/master/funil', label: 'Funil', hint: 'Pedidos de demonstração, testes e quem testou e não pagou.', icon: Filter },
  { path: '/master/prospeccao', label: 'Prospecção', hint: 'Academias da região para chamar no WhatsApp, dividido entre os sócios.', icon: Target },
  { path: '/master/receita', label: 'Receita', hint: 'MRR, churn e quanto cada academia rende.', icon: TrendingUp },
  { path: '/master/faturamento', label: 'Faturamento', hint: 'Faturas, renovações e receita por plano.', icon: Wallet },
  { path: '/master/equipe', label: 'Equipe', hint: 'Quem acessa o sistema e com qual perfil.', icon: Users },
  { path: '/master/catalogo', label: 'Catálogo', hint: 'Exercícios e fichas modelo para todas as academias.', icon: Dumbbell },
  { path: '/master/site', label: 'Site', hint: 'Textos, faixa de promoção e preços do site.', icon: PanelsTopLeft },
  { path: '/master/comunicados', label: 'Comunicados', hint: 'Avisos de novidades e manutenção no painel das academias.', icon: Megaphone },
  { path: '/master/status', label: 'Status', hint: 'Avise os clientes quando algo estiver fora do ar.', icon: Radio },
  { path: '/master/registro', label: 'Registro', hint: 'Quem fez o quê e quando no painel.', icon: ScrollText },
  { path: '/master/configuracoes', label: 'Configurações', hint: 'Backup e infraestrutura.', icon: Settings },
];

export default function MasterLayout({
  children,
  onOpenNewAcademy,
  onExportBackup,
  onResetSeed,
  firebaseConnected,
  auditCount = 0,
}) {
  const location = useLocation();
  const [showMenu, setShowMenu] = useState(false);
  const [showSeedConfirm, setShowSeedConfirm] = useState(false);
  const menuRef = useRef(null);

  const currentNav =
    NAVIGATION_ITEMS.find((item) => location.pathname.startsWith(item.path)) || NAVIGATION_ITEMS[0];

  // menu "…" fecha com Esc e clique fora
  useEffect(() => {
    if (!showMenu) return undefined;
    const onKey = (e) => e.key === 'Escape' && setShowMenu(false);
    const onDown = (e) => !menuRef.current?.contains(e.target) && setShowMenu(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onDown);
    };
  }, [showMenu]);

  return (
    <div className="ms flex-1 flex flex-col lg:flex-row min-h-[calc(100vh-64px)]">
      {/* Sidebar (≥ 1024px) */}
      <aside aria-label="Menu do painel master" className="ms-side hidden lg:flex w-64 shrink-0 flex-col justify-between select-none">
        <div className="p-4 space-y-6">
          <div className="px-3 pt-1">
            <span className="text-[11px] font-semibold text-[#8E8E93]">HERACLES.</span>
            <div className="text-base font-bold text-white tracking-tight">Painel master</div>
          </div>

          <nav className="space-y-1">
            {NAVIGATION_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => `ms-nav ${isActive ? 'is-on' : ''}`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="flex-1">{item.label}</span>
                  {item.path === '/master/registro' && auditCount > 0 && (
                    <span className="ms-count num-tabular">{auditCount > 99 ? '99+' : auditCount}</span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="p-4 space-y-2 text-xs">
          <Link to="/" className="ms-nav">
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
            <span>Ver site público</span>
          </Link>
          <div
            className="flex items-center gap-2 rounded-full px-3 py-2 bg-white/[0.03] border border-white/[0.06] text-[11px] text-[#8E8E93]"
            title={firebaseConnected ? 'Conectado ao Cloud Firestore' : 'Dados salvos só neste navegador'}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${firebaseConnected ? 'bg-[#22C55E]' : 'bg-[#F59E0B]'}`} />
            {firebaseConnected ? 'Sincronizado na nuvem' : 'Só neste navegador'}
          </div>
        </div>
      </aside>

      {/* Menu horizontal (< 1024px) */}
      <nav aria-label="Menu do painel master" className="lg:hidden flex items-center gap-1.5 overflow-x-auto no-scrollbar px-3 py-2.5 border-b border-white/[0.06]">
        {NAVIGATION_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `ms-chip ${isActive ? 'is-on' : ''}`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      <main className="flex-1 flex flex-col min-w-0">
        <header className="px-4 sm:px-8 pt-6 sm:pt-8 pb-2 flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display-heracles text-3xl sm:text-4xl text-white tracking-tight uppercase leading-none">
              {currentNav.label}
            </h1>
            <p className="text-sm text-[#8E8E93] mt-2">{currentNav.hint}</p>
          </div>

          <div className="flex items-center gap-2" ref={menuRef}>
            {onOpenNewAcademy && (
              <button type="button" onClick={onOpenNewAcademy} className="ms-btn-primary">
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Nova academia</span>
                <span className="sm:hidden">Nova</span>
              </button>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowMenu((v) => !v)}
                className="ms-icon-btn !w-10 !h-10"
                aria-label="Mais ações"
                aria-haspopup="menu"
                aria-expanded={showMenu}
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>

              {showMenu && (
                <div role="menu" className="ms-menu absolute right-0 top-full mt-2 w-56 z-50">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowMenu(false);
                      onExportBackup();
                    }}
                  >
                    <Download className="w-4 h-4 text-[#CCFF00]" aria-hidden="true" />
                    Baixar backup (JSON)
                  </button>
                  <a href="/" target="_blank" rel="noreferrer" role="menuitem" onClick={() => setShowMenu(false)}>
                    <ExternalLink className="w-4 h-4 text-[#8E8E93]" aria-hidden="true" />
                    Abrir site público
                  </a>
                  {onResetSeed && (
                    <button
                      type="button"
                      role="menuitem"
                      className="is-danger"
                      onClick={() => {
                        setShowMenu(false);
                        setShowSeedConfirm(true);
                      }}
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      Restaurar dados de exemplo
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="px-4 sm:px-8 py-6 flex-1">{children}</div>
      </main>

      {onResetSeed && (
        <ConfirmDialog
          isOpen={showSeedConfirm}
          onClose={() => setShowSeedConfirm(false)}
          onConfirm={onResetSeed}
          title="Restaurar os dados de exemplo?"
          description="Volta as 4 academias, alunos e fichas originais. Tudo que foi criado ou mudado neste navegador será perdido."
          confirmWord="RESTAURAR"
          confirmButtonText="Restaurar dados"
          isDanger
        />
      )}
    </div>
  );
}

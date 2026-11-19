// src/components/gym/Sidebar.jsx
import React, { useEffect, useRef } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Dumbbell,
  CreditCard,
  Wallet,
  LogOut,
  ArrowLeft,
  Cloud,
  CloudOff,
  Flame,
  Tags,
  FileBarChart,
  QrCode,
  CalendarDays,
  ShoppingCart,
  Ticket,
} from 'lucide-react';
import gsap from 'gsap';
import { formatBRL } from '../../utils/formatters';

export default function Sidebar({
  metrics,
  session,
  firebaseConnected,
  onLogout,
  onBackToMaster,
  units = [],
  onSwitchUnit,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const pillRef = useRef(null);
  const navRef = useRef(null);

  const role = session?.role || 'gym_admin';
  const isFinancialAllowed = role === 'gym_admin' || role === 'super_admin';

  const navItems = [
    {
      group: 'PRINCIPAL',
      items: [
        {
          path: '/gym/painel',
          label: 'Painel',
          icon: LayoutDashboard,
        },
        {
          path: '/gym/recepcao',
          label: 'Recepção',
          icon: QrCode,
        },
        {
          path: '/gym/alunos',
          label: 'Alunos',
          icon: Users,
          badge: metrics.counts.all,
          badgeColor: 'bg-[#101010]/15 text-[#101010]',
        },
        {
          path: '/gym/treinos',
          label: 'Treinos A–E',
          icon: Dumbbell,
          badge: metrics.counts.requests > 0 ? metrics.counts.requests : null,
          badgeColor: 'bg-[#EF4444] text-white',
        },
        {
          path: '/gym/aulas',
          label: 'Aulas',
          icon: CalendarDays,
        },
        {
          path: '/gym/planos',
          label: 'Planos',
          icon: Tags,
        },
        {
          path: '/gym/balcao',
          label: 'Balcão',
          icon: ShoppingCart,
        },
      ],
    },
    ...(isFinancialAllowed
      ? [
          {
            group: 'FINANCEIRO',
            items: [
              {
                path: '/gym/mensalidades',
                label: 'Mensalidades',
                icon: CreditCard,
                badge: metrics.counts.overdue > 0 ? metrics.counts.overdue : null,
                badgeColor: 'bg-[#EF4444] text-white',
              },
              {
                path: '/gym/caixa',
                label: 'Caixa & DRE',
                icon: Wallet,
              },
              {
                path: '/gym/relatorios',
                label: 'Relatórios',
                icon: FileBarChart,
              },
              {
                path: '/gym/cupons',
                label: 'Cupons e indicação',
                icon: Ticket,
              },
            ],
          },
        ]
      : []),
  ];

  // Animação da pílula deslizante com GSAP back.out
  useEffect(() => {
    if (!navRef.current || !pillRef.current) return;
    const activeLink = navRef.current.querySelector('a.active');
    if (activeLink) {
      const offsetTop = activeLink.offsetTop;
      const height = activeLink.offsetHeight;
      gsap.to(pillRef.current, {
        y: offsetTop,
        height,
        opacity: 1,
        duration: 0.5,
        ease: 'back.out(1.4)',
      });
    } else {
      gsap.to(pillRef.current, { opacity: 0, duration: 0.2 });
    }
  }, [location.pathname]);

  const goal = metrics.goal || 42000;
  const revenue = metrics.revenue || 0;
  const goalPercent = Math.min(100, Math.round((revenue / (goal || 1)) * 100));

  return (
    <aside className="w-[232px] shrink-0 flex flex-col justify-between py-6 px-4 text-[#101010] select-none gym-side">
      <div className="space-y-6">
        {/* Logo HERACLES. */}
        <div className="px-2 flex items-center justify-between">
          <div
            onClick={() => navigate('/gym/painel')}
            className="cursor-pointer group"
          >
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#101010]" />
              <span className="font-['Big_Shoulders_Display'] text-2xl font-black tracking-tight text-[#101010]">
                HERACLES<span className="text-[#101010]/60">.</span>
              </span>
            </div>
            {units.length < 2 && (
              <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#101010]/70 pl-4">
                {metrics.academy?.name || 'Olympus Club'}
              </div>
            )}
          </div>
        </div>

        {/* Dono com várias unidades (plano Olympus): troca de unidade com o mesmo login */}
        {units.length >= 2 && (
          <label className="block px-2 -mt-2">
            <span className="sr-only">Unidade</span>
            <select
              value={session?.academyId || ''}
              onChange={(e) => onSwitchUnit && onSwitchUnit(e.target.value)}
              className="w-full rounded-xl bg-[#101010]/10 border border-[#101010]/20 px-2.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#101010] focus:outline-none focus:border-[#101010]"
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </label>
        )}

        {/* Navegação Agrupada com Pílula Deslizante */}
        <nav ref={navRef} className="relative space-y-5" aria-label="Navegação da Academia">
          {/* Pílula Obsidiana deslizante de fundo */}
          <div
            ref={pillRef}
            className="absolute left-0 right-0 rounded-2xl bg-[#101010] pointer-events-none z-0 opacity-0"
            style={{ top: 0, height: 42 }}
          />

          {navItems.map((group) => (
            <div key={group.group} className="space-y-1">
              <div className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-[#101010]/60">
                {group.group}
              </div>

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = location.pathname.startsWith(item.path);

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={({ isActive }) =>
                        `relative z-10 flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-colors ${
                          isActive
                            ? 'text-[#CCFF00] active'
                            : 'text-[#101010] hover:text-[#101010]/80'
                        }`
                      }
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4 shrink-0 stroke-[2.2]" />
                        <span>{item.label}</span>
                      </div>

                      {item.badge !== undefined && item.badge !== null && (
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                            isActive
                              ? 'bg-[#CCFF00]/20 text-[#CCFF00]'
                              : item.badgeColor || 'bg-[#101010]/15 text-[#101010]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Seção Inferior: Cartão de Meta + Perfil + Sair */}
      <div className="space-y-4 pt-4 border-t border-[#101010]/15">
        {/* Cartão de Meta do Mês */}
        <div className="p-3 bg-[#101010]/10 rounded-2xl space-y-2 border border-[#101010]/10">
          <div className="flex items-center justify-between text-[11px] font-extrabold text-[#101010]">
            <span className="flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-[#101010]" />
              <span>Meta do Mês</span>
            </span>
            <span className="num-tabular">{goalPercent}%</span>
          </div>

          <div className="h-1.5 w-full bg-[#101010]/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#101010] rounded-full transition-all duration-500"
              style={{ width: `${goalPercent}%` }}
              data-progress
            />
          </div>

          <div className="flex items-center justify-between text-[10px] text-[#101010]/70 font-semibold num-tabular">
            <span>{formatBRL(revenue)}</span>
            <span>{formatBRL(goal)}</span>
          </div>
        </div>

        {/* Master operando a academia: volta ao painel master */}
        {session?.role === 'super_admin' && !session?.impersonation && (
          <button
            type="button"
            onClick={onBackToMaster}
            className="w-full min-h-[44px] rounded-2xl bg-[#101010] text-[#CCFF00] hover:bg-black text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Voltar ao painel master
          </button>
        )}

        {/* Perfil & Status de Nuvem & Logout */}
        <div className="p-3 bg-[#101010]/10 rounded-2xl flex items-center justify-between gap-2 border border-[#101010]/10">
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#101010] truncate">
              {session?.name || 'Operador'}
            </div>
            <div className="text-[10px] text-[#101010]/70 font-semibold flex items-center gap-1 mt-0.5">
              {firebaseConnected ? (
                <>
                  <Cloud className="w-3 h-3 text-[#101010]" />
                  <span>Sincronizado</span>
                </>
              ) : (
                <>
                  <CloudOff className="w-3 h-3 text-[#101010]/60" />
                  <span>Modo local</span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            title="Sair do painel"
            className="p-2 rounded-xl bg-[#101010]/10 hover:bg-[#101010] text-[#101010] hover:text-[#CCFF00] transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}

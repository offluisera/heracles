// src/components/student/StudentSidebar.jsx
// Navegação do App do Aluno — barra lateral neon (desktop) + barra inferior com "+" (celular)
import React from 'react';
import { Link } from 'react-router-dom';
import {
  LogOut,
  Cloud,
  CloudOff,
  ChevronDown,
  ArrowLeft,
  Home,
  Dumbbell,
  Plus,
  BarChart3,
  User,
} from 'lucide-react';

const NAV_LEFT = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'workout', label: 'Treino', icon: Dumbbell },
];
const NAV_RIGHT = [
  { id: 'details', label: 'Detalhes', icon: BarChart3 },
  { id: 'profile', label: 'Perfil', icon: User },
];

function DesktopItem({ item, active, onClick }) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-colors ${
        active
          ? 'bg-[#101010] text-[#CCFF00]'
          : 'text-[#101010] hover:bg-[#101010]/10'
      }`}
    >
      <Icon className="w-4 h-4 shrink-0 stroke-[2.2]" />
      <span>{item.label}</span>
    </button>
  );
}

function MobileItem({ item, active, onClick }) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`flex flex-col items-center justify-center gap-0.5 py-1.5 min-h-[48px] rounded-2xl text-[10px] font-bold transition-colors ${
        active ? 'text-[#CCFF00]' : 'text-[var(--g-mut)] hover:text-white'
      }`}
    >
      <Icon className={`w-5 h-5 ${active ? 'stroke-[2.6]' : 'stroke-2'}`} />
      <span>{item.label}</span>
    </button>
  );
}

export default function StudentSidebar({
  academyName,
  session,
  firebaseConnected,
  onLogout,
  isStaff = false,
  homePath = '/gym',
  studentOptions = [],
  currentStudentId,
  onSelectStudent,
  view = 'home',
  onNavigate,
  onPlus,
}) {
  return (
    <>
      <aside className="md:w-[232px] shrink-0 flex flex-col md:justify-between gap-3 md:gap-4 py-2 md:py-6 px-2 md:px-4 text-[#101010] select-none gym-side">
        <div className="space-y-3 md:space-y-6">
          {/* Logo HERACLES. + ações rápidas no celular */}
          <div className="px-2 flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#101010]" />
                <span className="font-['Big_Shoulders_Display'] text-2xl font-black tracking-tight text-[#101010]">
                  HERACLES<span className="text-[#101010]/60">.</span>
                </span>
              </div>
              <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#101010]/70 pl-4">
                {academyName || 'Olympus Club'}
              </div>
            </div>

            <div className="md:hidden flex items-center gap-1.5">
              {isStaff && (
                <Link
                  to={homePath}
                  aria-label="Voltar ao painel"
                  className="p-2 rounded-xl bg-[#101010]/10 hover:bg-[#101010] text-[#101010] hover:text-[#CCFF00] transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                </Link>
              )}
              <button
                type="button"
                onClick={onLogout}
                aria-label="Sair do app"
                className="p-2 rounded-xl bg-[#101010]/10 hover:bg-[#101010] text-[#101010] hover:text-[#CCFF00] transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Seletor de aluno (só para Direção / Instrutor em modo prévia) */}
          {isStaff && (
            <div className="space-y-1.5">
              <div className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-[#101010]/60">
                Modo prévia · Aluno ativo
              </div>
              <div className="relative">
                <select
                  value={currentStudentId}
                  onChange={(e) => onSelectStudent?.(e.target.value)}
                  aria-label="Selecionar aluno para visualizar"
                  className="w-full appearance-none rounded-2xl bg-[#101010] text-[#CCFF00] px-3.5 py-2.5 pr-9 text-xs font-bold focus:outline-none"
                >
                  {studentOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#CCFF00] pointer-events-none" />
              </div>
            </div>
          )}

          {/* Menu de navegação (desktop): Início · Treino · + · Detalhes · Perfil */}
          <nav className="hidden md:block space-y-1" aria-label="Navegação do aluno">
            {NAV_LEFT.map((item) => (
              <DesktopItem
                key={item.id}
                item={item}
                active={view === item.id}
                onClick={() => onNavigate?.(item.id)}
              />
            ))}

            <button
              type="button"
              onClick={onPlus}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold border-2 border-[#101010] text-[#101010] hover:bg-[#101010] hover:text-[#CCFF00] transition-colors"
            >
              <Plus className="w-4 h-4 shrink-0 stroke-[3]" />
              <span>Iniciar treino</span>
            </button>

            {NAV_RIGHT.map((item) => (
              <DesktopItem
                key={item.id}
                item={item}
                active={view === item.id}
                onClick={() => onNavigate?.(item.id)}
              />
            ))}
          </nav>
        </div>

        {/* Seção inferior (desktop): voltar ao painel + perfil + sair */}
        <div className="hidden md:block space-y-3 pt-4 border-t border-[#101010]/15">
          {isStaff && (
            <Link
              to={homePath}
              className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold bg-[#101010]/10 hover:bg-[#101010] text-[#101010] hover:text-[#CCFF00] transition-colors"
            >
              <ArrowLeft className="w-4 h-4 shrink-0 stroke-[2.2]" />
              <span>Voltar ao painel</span>
            </Link>
          )}

          <div className="p-3 bg-[#101010]/10 rounded-2xl flex items-center justify-between gap-2 border border-[#101010]/10">
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#101010] truncate">
                {session?.name || 'Aluno'}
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
              title="Sair do app"
              className="p-2 rounded-xl bg-[#101010]/10 hover:bg-[#101010] text-[#101010] hover:text-[#CCFF00] transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Barra de navegação inferior (celular) com botão "+" central */}
      <nav
        aria-label="Navegação do aluno"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 px-2 pt-1 pointer-events-none"
        style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
      >
        <div className="pointer-events-auto grid grid-cols-5 items-end rounded-[24px] bg-[var(--g-card)]/95 backdrop-blur-md border border-white/10 shadow-[var(--g-shadow)] px-1.5 py-1.5">
          {NAV_LEFT.map((item) => (
            <MobileItem
              key={item.id}
              item={item}
              active={view === item.id}
              onClick={() => onNavigate?.(item.id)}
            />
          ))}

          <div className="flex justify-center">
            <button
              type="button"
              onClick={onPlus}
              aria-label="Iniciar treino"
              className="-mt-7 w-14 h-14 rounded-full bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] flex items-center justify-center shadow-lg shadow-[#CCFF00]/30 border-4 border-[var(--g-bg)] transition-transform active:scale-90"
            >
              <Plus className="w-7 h-7 stroke-[3]" />
            </button>
          </div>

          {NAV_RIGHT.map((item) => (
            <MobileItem
              key={item.id}
              item={item}
              active={view === item.id}
              onClick={() => onNavigate?.(item.id)}
            />
          ))}
        </div>
      </nav>
    </>
  );
}

// src/pages/gym/OverviewPage.jsx
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  DollarSign,
  TrendingUp,
  Users,
  AlertTriangle,
  Plus,
  Search,
  Check,
  MessageCircle,
  Clock,
  ArrowRight,
  ShieldCheck,
  Award,
} from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { useGymMetrics } from '../../hooks/useGymMetrics';
import { useGymMotion } from '../../hooks/useGymMotion';
import KpiCard from '../../components/gym/KpiCard';
import LineBarChart from '../../components/gym/LineBarChart';
import DonutChart from '../../components/gym/DonutChart';
import StatusPill from '../../components/gym/StatusPill';
import NewStudentModal from '../../components/gym/modals/NewStudentModal';
import OnboardingCard from '../../components/gym/OnboardingCard';
import DataRequestsCard from '../../components/gym/DataRequestsCard';
import LicenseCard from '../../components/gym/LicenseCard';
import DueRemindersCard from '../../components/gym/DueRemindersCard';
import {
  formatBRL,
  formatDateBR,
  formatRelativeDays,
  buildWhatsAppUrl,
  buildStudentWhatsAppMessage,
} from '../../utils/formatters';

export default function OverviewPage() {
  const { store, createStudent, confirmStudentPayment } = useHeracles();
  const metrics = useGymMetrics();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [showNewStudentModal, setShowNewStudentModal] = useState(false);
  const searchInputRef = useRef(null);
  const pageRef = useRef(null);

  // Orquestração de animações GSAP (contadores, gráficos, blur-in)
  useGymMotion(pageRef, [metrics.revenue, metrics.counts.all]);

  // Tecla de atalho '/' para focar a barra de busca
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === '/' && document.activeElement !== searchInputRef.current) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (search.trim()) {
      navigate(`/gym/alunos?q=${encodeURIComponent(search.trim())}`);
    }
  };

  // Vencimentos críticos (atrasados + vencendo em até 7 dias, limitados a 6)
  const dueStudents = metrics.students
    .filter(
      (s) =>
        s.sem.paymentStatus === 'overdue' || s.sem.paymentStatus === 'expiring'
    )
    .sort((a, b) => (a.sem.daysUntilDue ?? 0) - (b.sem.daysUntilDue ?? 0))
    .slice(0, 6);

  const activeStudentsCount = metrics.counts.ok + metrics.counts.expiring;

  return (
    <div ref={pageRef} className="space-y-6">
      {/* Cabeçalho da Página com Busca e Ações Rápidas */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Painel
          </h1>
          <p className="text-xs sm:text-sm text-[var(--g-mut)] mt-0.5">
            {metrics.academy?.name || 'Academia'} · Resumo de gestão e adimplência
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Campo de Busca Rápida com atalho '/' */}
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--g-mut)]" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar aluno... (/)"
              className="w-44 sm:w-56 bg-[#1F1F1F] border border-white/10 rounded-2xl pl-9 pr-8 py-2 text-xs text-white placeholder:text-[var(--g-mut)] focus:outline-none focus:border-[#CCFF00] focus:w-64 transition-all"
            />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[var(--g-mut)] bg-white/5 px-1.5 py-0.5 rounded border border-white/10">
              /
            </kbd>
          </form>

          {/* Botão Primário Neon de Matrícula */}
          <button
            type="button"
            onClick={() => setShowNewStudentModal(true)}
            className="px-4 py-2 rounded-2xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 transition-transform active:scale-95 shrink-0 shadow-lg shadow-[#CCFF00]/15"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Novo Aluno</span>
          </button>
        </div>
      </div>

      <OnboardingCard academy={metrics.academy} onNewStudent={() => setShowNewStudentModal(true)} />
      <DataRequestsCard academyId={metrics.academy?.id} />
      <LicenseCard academy={metrics.academy} activeCount={metrics.students.length} />

      {/* Grid 4 KPIs Superiores (~96px) */}
      <section
        aria-label="Indicadores Chave da Academia"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
      >
        <KpiCard
          icon={DollarSign}
          label="Receita do Mês"
          value={metrics.revenue}
          format="brl"
          sparklineData={metrics.weeklyRevenue}
          sparklineColor="#CCFF00"
        />

        <KpiCard
          icon={TrendingUp}
          label="Lucro Líquido"
          value={metrics.profit}
          format="brl"
          sparklineData={[
            metrics.weeklyRevenue[0] - metrics.weeklyExpenses[0],
            metrics.weeklyRevenue[1] - metrics.weeklyExpenses[1],
            metrics.weeklyRevenue[2] - metrics.weeklyExpenses[2],
            metrics.weeklyRevenue[3] - metrics.weeklyExpenses[3],
          ]}
          sparklineColor={metrics.profit >= 0 ? '#22C55E' : '#EF4444'}
        />

        <KpiCard
          icon={Users}
          label="Alunos Ativos"
          value={activeStudentsCount}
          format="int"
          delta={`${Math.round((activeStudentsCount / (metrics.counts.all || 1)) * 100)}% base`}
          deltaType="positive"
        />

        <KpiCard
          icon={AlertTriangle}
          label="Em Atraso"
          value={metrics.counts.overdue}
          format="int"
          badge={metrics.counts.overdue > 0 ? `${formatBRL(metrics.amounts.overdue)}` : null}
          onClick={() => navigate('/gym/alunos?f=overdue')}
        />
      </section>

      <DueRemindersCard students={metrics.students} academy={metrics.academy} compact />

      {/* Grid Central: [Gráfico 2fr | Rosca 1fr] */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Gráfico Semanal Linha/Barras */}
        <div data-in className="gym-card lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-white uppercase tracking-wider">
                Fluxo Semanal
              </h2>
              <p className="text-xs text-[var(--g-mut)]">
                Entradas de mensalidades e vendas avulsas vs saídas operacionais
              </p>
            </div>
          </div>

          <LineBarChart
            weeklyRevenue={metrics.weeklyRevenue}
            weeklyExpenses={metrics.weeklyExpenses}
          />
        </div>

        {/* Rosca de Adimplência / Situação */}
        <div data-in className="gym-card flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-sm font-extrabold text-white uppercase tracking-wider">
              Situação da Base
            </h2>
            <p className="text-xs text-[var(--g-mut)]">
              Distribuição por semáforo de pagamento
            </p>
          </div>

          <DonutChart counts={metrics.counts} />

          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs">
            <span className="text-[var(--g-mut)]">Adimplência:</span>
            <span className="font-extrabold text-[#22C55E]">
              {Math.round((metrics.counts.ok / (metrics.counts.all || 1)) * 100)}% em dia
            </span>
          </div>
        </div>
      </section>

      {/* Grid Inferior: [Vencimentos 2fr | Sumidos 1fr] */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Tabela de Vencimentos em Faixas */}
        <div data-in className="gym-card lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
              <h2 className="text-sm font-extrabold text-white uppercase tracking-wider">
                Vencimentos Próximos & Pendências
              </h2>
            </div>

            <Link
              to="/gym/mensalidades"
              className="text-xs font-bold text-[var(--g-mut)] hover:text-[#CCFF00] flex items-center gap-1 transition-colors"
            >
              <span>Ver financeiro</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {dueStudents.length === 0 ? (
            <div className="p-8 text-center bg-[#101010]/40 rounded-2xl border border-white/[0.04] space-y-2">
              <ShieldCheck className="w-8 h-8 text-[#22C55E] mx-auto" />
              <p className="text-sm font-bold text-white">
                Nenhum vencimento por perto. Tudo em dia.
              </p>
              <p className="text-xs text-[var(--g-mut)]">
                Todos os alunos ativos estão regulares ou com cobranças quitadas.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {dueStudents.map((stu) => {
                const sem = stu.sem || {};
                const isOverdue = sem.paymentStatus === 'overdue';
                const relativeText = formatRelativeDays(sem.daysUntilDue);
                const waUrl = stu.phone
                  ? buildWhatsAppUrl(stu.phone, buildStudentWhatsAppMessage(stu))
                  : null;

                return (
                  <div
                    key={stu.id}
                    className="p-3 bg-[#101010] hover:bg-[#161616] rounded-2xl border border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                          isOverdue
                            ? 'bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30'
                            : 'bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30'
                        }`}
                      >
                        {stu.name.charAt(0)}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-xs sm:text-sm">
                            {stu.name}
                          </span>
                          <StatusPill status={sem.paymentStatus} size="xs" />
                        </div>
                        <div className="text-[11px] text-[var(--g-mut)] mt-0.5">
                          {stu.plan_name} · Venceu/Vence {formatDateBR(stu.due_date)} ({relativeText})
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <span className="font-extrabold text-white text-xs sm:text-sm num-tabular mr-2">
                        {formatBRL(stu.plan_price || 0)}
                      </span>

                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1.5 rounded-xl bg-[#22C55E]/10 hover:bg-[#22C55E]/20 text-[#22C55E] border border-[#22C55E]/25 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1 transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Cobrar</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => confirmStudentPayment(stu.id, 'pix')}
                        className="px-3 py-1.5 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1 transition-transform active:scale-95"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        <span>Confirmar PIX</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Cartão de Alunos Sumidos (+10 dias sem treino) */}
        <div data-in className="gym-card space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#A1A1A6]" />
              <h2 className="text-sm font-extrabold text-white uppercase tracking-wider">
                Alunos Sumidos ({metrics.missing.length})
              </h2>
            </div>
            <Link
              to="/gym/alunos?f=missing"
              className="text-xs font-bold text-[var(--g-mut)] hover:text-white"
            >
              Ver todos
            </Link>
          </div>

          {metrics.missing.length === 0 ? (
            <div className="p-8 text-center bg-[#101010]/40 rounded-2xl border border-white/[0.04] space-y-2">
              <Award className="w-8 h-8 text-[#22C55E] mx-auto" />
              <p className="text-sm font-bold text-white">
                Ninguém sumiu. Boa retenção.
              </p>
              <p className="text-xs text-[var(--g-mut)]">
                Todos os alunos ativos treinaram recentemente.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {metrics.missing.slice(0, 5).map((stu) => {
                const days = stu.sem?.daysSinceWorkout || 10;
                const waUrl = stu.phone
                  ? buildWhatsAppUrl(
                      stu.phone,
                      `Olá ${stu.name.split(' ')[0]}! Notamos que faz ${days} dias que você não treina na ${metrics.academy?.name || 'nossa academia'}. Está tudo bem? Vamos retomar hoje?`
                    )
                  : null;

                return (
                  <div
                    key={stu.id}
                    className="p-2.5 bg-[#101010] rounded-xl border border-white/[0.06] flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">
                        {stu.name}
                      </div>
                      <div className="text-[10px] text-[var(--g-mut)] mt-0.5">
                        {days === 999 ? 'Sem check-in' : `Sem treino há ${days} dias`}
                      </div>
                    </div>

                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-[#22C55E]/15 text-[var(--g-mut)] hover:text-[#22C55E] border border-white/10 shrink-0 transition-colors"
                        title="Enviar mensagem de incentivo"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Modal de Nova Matrícula */}
      <NewStudentModal
        isOpen={showNewStudentModal}
        onClose={() => setShowNewStudentModal(false)}
        plans={store?.plans || []}
        onCreateStudent={createStudent}
      />
    </div>
  );
}

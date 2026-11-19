// src/pages/gym/PaymentsPage.jsx
import React, { useState, useRef, useMemo } from 'react';
import {
  CreditCard,
  Plus,
  Search,
  MessageCircle,
  Check,
  ShoppingBag,
  AlertTriangle,
  Receipt,
  X,
  ExternalLink,
} from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { useGymMetrics } from '../../hooks/useGymMetrics';
import { useGymMotion } from '../../hooks/useGymMotion';
import KpiCard from '../../components/gym/KpiCard';
import StatusPill from '../../components/gym/StatusPill';
import SaleModal from '../../components/gym/modals/SaleModal';
import DueRemindersCard from '../../components/gym/DueRemindersCard';
import {
  formatBRL,
  formatDateBR,
  formatRelativeDays,
  buildWhatsAppUrl,
  buildStudentWhatsAppMessage,
} from '../../utils/formatters';

export default function PaymentsPage() {
  const { store, confirmStudentPayment, registerCounterSale } = useHeracles();
  const metrics = useGymMetrics();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showSaleModal, setShowSaleModal] = useState(false);
  const [showBatchBillingModal, setShowBatchBillingModal] = useState(false);

  const pageRef = useRef(null);
  useGymMotion(pageRef, [metrics.revenue, metrics.counts.overdue]);

  const onTimePercent = Math.round(
    (metrics.counts.ok / (metrics.counts.all || 1)) * 100
  );

  // Lista de alunos com contratos e pagamentos pendentes
  const filteredStudents = useMemo(() => {
    let list = [...metrics.students];

    if (statusFilter !== 'all') {
      list = list.filter((s) => s.sem.paymentStatus === statusFilter);
    }

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.cpf && s.cpf.includes(q)) ||
          (s.plan_name && s.plan_name.toLowerCase().includes(q))
      );
    }

    list.sort((a, b) => (a.sem.daysUntilDue ?? 0) - (b.sem.daysUntilDue ?? 0));
    return list;
  }, [metrics.students, statusFilter, search]);

  const overdueList = metrics.students.filter(
    (s) => s.sem.paymentStatus === 'overdue'
  );

  return (
    <div ref={pageRef} className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Mensalidades & Cobrança
          </h1>
          <p className="text-xs sm:text-sm text-[var(--g-mut)] mt-0.5">
            Gestão de baixas PIX, conciliação e réguas automáticas de cobrança
          </p>
        </div>

        <div className="flex items-center gap-3">
          {overdueList.length > 0 && (
            <button
              type="button"
              onClick={() => setShowBatchBillingModal(true)}
              className="px-3.5 py-2 rounded-2xl bg-[#EF4444]/15 hover:bg-[#EF4444]/25 text-[#EF4444] border border-[#EF4444]/30 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Cobrar Atrasados ({overdueList.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowSaleModal(true)}
            className="px-4 py-2 rounded-2xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 transition-transform active:scale-95 shadow-lg shadow-[#CCFF00]/15"
          >
            <ShoppingBag className="w-4 h-4 stroke-[2.5]" />
            <span>Venda Avulsa</span>
          </button>
        </div>
      </div>

      {/* 4 KPIs Financeiros */}
      <section
        aria-label="Indicadores de Mensalidades"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
      >
        <KpiCard
          icon={CreditCard}
          label="Recebido no Mês"
          value={metrics.revenue}
          format="brl"
          sparklineData={metrics.weeklyRevenue}
          sparklineColor="#CCFF00"
        />

        <KpiCard
          icon={Receipt}
          label="A Receber (3 dias)"
          value={metrics.amounts.expiring}
          format="brl"
          delta={`${metrics.counts.expiring} vencendo`}
          deltaType="neutral"
        />

        <KpiCard
          icon={AlertTriangle}
          label="Em Atraso"
          value={metrics.amounts.overdue}
          format="brl"
          delta={`${metrics.counts.overdue} pendentes`}
          deltaType="negative"
        />

        <KpiCard
          icon={Check}
          label="Taxa em Dia"
          value={onTimePercent}
          format="pct"
          delta={`${metrics.counts.ok} adimplentes`}
          deltaType="positive"
        />
      </section>

      <DueRemindersCard students={metrics.students} academy={metrics.academy} />

      {/* Tabela em Faixas Arredondadas */}
      <section className="gym-card space-y-4">
        {/* Barra de Filtros */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.06]">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: 'Todas', count: metrics.counts.all },
              { id: 'ok', label: 'Em dia', count: metrics.counts.ok },
              { id: 'expiring', label: 'Vencendo', count: metrics.counts.expiring },
              { id: 'overdue', label: 'Atrasadas', count: metrics.counts.overdue },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  statusFilter === tab.id
                    ? 'bg-[#CCFF00] text-[#101010]'
                    : 'bg-[#101010] text-[var(--g-mut)] hover:text-white'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--g-mut)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar aluno..."
              className="w-full bg-[#101010] border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
            />
          </div>
        </div>

        {/* Linhas em Faixas */}
        {filteredStudents.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--g-mut)]">
            Nenhuma mensalidade encontrada para o filtro selecionado.
          </div>
        ) : (
          <div className="space-y-2">
            {filteredStudents.map((stu) => {
              const sem = stu.sem || {};
              const isOverdue = sem.paymentStatus === 'overdue';
              const isExpiring = sem.paymentStatus === 'expiring';
              const isOk = sem.paymentStatus === 'ok';
              const relativeText = formatRelativeDays(sem.daysUntilDue);
              const waUrl = stu.phone
                ? buildWhatsAppUrl(stu.phone, buildStudentWhatsAppMessage(stu))
                : null;

              return (
                <div
                  key={stu.id}
                  className={`p-3.5 rounded-2xl border transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                    isOverdue
                      ? 'bg-[#2B2214]/40 border-[#F59E0B]/25 hover:border-[#F59E0B]/50'
                      : 'bg-[#101010] border-white/[0.06] hover:bg-[#161616]'
                  }`}
                >
                  {/* Aluno & Plano */}
                  <div className="flex items-center gap-3 min-w-[200px]">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                        isOverdue
                          ? 'bg-[#EF4444]/20 text-[#EF4444]'
                          : 'bg-white/10 text-white'
                      }`}
                    >
                      {stu.name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-bold text-white text-xs sm:text-sm">
                        {stu.name}
                      </div>
                      <div className="text-[11px] text-[var(--g-mut)] font-mono">
                        {stu.plan_name}
                      </div>
                    </div>
                  </div>

                  {/* Valor */}
                  <div className="text-left md:text-center">
                    <span className="text-xs text-[var(--g-mut)] block md:hidden">
                      Valor:
                    </span>
                    <span className="font-extrabold text-white text-sm num-tabular">
                      {formatBRL(stu.plan_price || 0)}
                    </span>
                  </div>

                  {/* Vencimento */}
                  <div className="text-left md:text-center text-xs">
                    <span className="text-[var(--g-mut)] block md:hidden">
                      Vencimento:
                    </span>
                    <span className="font-semibold text-white">
                      {formatDateBR(stu.due_date)}
                    </span>
                    <span
                      className={`block text-[11px] font-semibold ${
                        isOverdue
                          ? 'text-[#EF4444]'
                          : isExpiring
                          ? 'text-[#F59E0B]'
                          : 'text-[var(--g-mut)]'
                      }`}
                    >
                      {relativeText}
                    </span>
                  </div>

                  {/* Situação */}
                  <div>
                    <StatusPill status={sem.paymentStatus} size="xs" />
                  </div>

                  {/* Ações */}
                  <div className="flex items-center gap-2 self-end md:self-auto">
                    {waUrl && !isOk && (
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

                    {!isOk && (
                      <button
                        type="button"
                        onClick={() => confirmStudentPayment(stu.id, 'pix')}
                        className="px-3 py-1.5 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1 transition-transform active:scale-95 shadow-md shadow-[#CCFF00]/10"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        <span>Confirmar PIX</span>
                      </button>
                    )}

                    {isOk && (
                      <span className="text-[11px] font-semibold text-[#22C55E] px-2 py-1">
                        Liquidado
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal de Cobrança em Lote */}
      {showBatchBillingModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-[#161616] border border-white/10 rounded-[26px] p-6 shadow-2xl text-white space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/30 flex items-center justify-center text-[#EF4444]">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">
                    Régua de Cobrança — Alunos Atrasados
                  </h3>
                  <p className="text-xs text-[var(--g-mut)]">
                    Envie mensagens individuais com 1 clique por aluno.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowBatchBillingModal(false)}
                className="p-1.5 rounded-lg text-[var(--g-mut)] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto no-scrollbar space-y-2">
              {overdueList.map((stu) => {
                const waUrl = stu.phone
                  ? buildWhatsAppUrl(stu.phone, buildStudentWhatsAppMessage(stu))
                  : null;
                return (
                  <div
                    key={stu.id}
                    className="p-3 bg-[#1F1F1F] rounded-xl flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">{stu.name}</div>
                      <div className="text-[11px] text-[#EF4444] font-semibold">
                        Vencido {formatRelativeDays(stu.sem?.daysUntilDue)} · {formatBRL(stu.plan_price || 0)}
                      </div>
                    </div>

                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-white font-extrabold uppercase text-[11px] inline-flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Abrir WhatsApp</span>
                      </a>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-white/[0.08] flex justify-end">
              <button
                type="button"
                onClick={() => setShowBatchBillingModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/15 text-white"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Venda Balcão */}
      <SaleModal
        isOpen={showSaleModal}
        onClose={() => setShowSaleModal(false)}
        onRegisterSale={registerCounterSale}
      />
    </div>
  );
}

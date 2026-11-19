// src/pages/gym/CashflowPage.jsx
import React, { useState, useRef, useMemo } from 'react';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  ShoppingBag,
  DollarSign,
  Receipt,
  Search,
} from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { useGymMetrics } from '../../hooks/useGymMetrics';
import { useGymMotion } from '../../hooks/useGymMotion';
import KpiCard from '../../components/gym/KpiCard';
import ExpenseModal from '../../components/gym/modals/ExpenseModal';
import SaleModal from '../../components/gym/modals/SaleModal';
import { formatBRL, formatDateBR } from '../../utils/formatters';

export default function CashflowPage() {
  const { store, session, registerExpense, registerCounterSale } = useHeracles();
  const metrics = useGymMetrics();

  const [search, setSearch] = useState('');
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showSaleModal, setShowSaleModal] = useState(false);

  const pageRef = useRef(null);
  useGymMotion(pageRef, [metrics.revenue, metrics.expenses]);

  const academyId = session?.academyId || 'acad_olympus';
  const monthKey = metrics.monthKey;

  const payments = useMemo(() => {
    return (store?.payments || [])
      .filter((p) => p.academy_id === academyId && p.month_key === monthKey)
      .filter(
        (p) =>
          !search.trim() ||
          (p.description || '').toLowerCase().includes(search.toLowerCase()) ||
          (p.student_name || '').toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) => new Date(b.paid_at) - new Date(a.paid_at));
  }, [store?.payments, academyId, monthKey, search]);

  const expenses = useMemo(() => {
    return (store?.expenses || [])
      .filter((e) => e.academy_id === academyId && e.month_key === monthKey)
      .filter(
        (e) =>
          !search.trim() ||
          (e.title || '').toLowerCase().includes(search.toLowerCase()) ||
          (e.category || '').toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) => new Date(b.paid_at) - new Date(a.paid_at));
  }, [store?.expenses, academyId, monthKey, search]);

  const profitMargin =
    metrics.revenue > 0
      ? Math.round((metrics.profit / metrics.revenue) * 100)
      : 0;

  return (
    <div ref={pageRef} className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Caixa & DRE Operacional
          </h1>
          <p className="text-xs sm:text-sm text-[var(--g-mut)] mt-0.5">
            Demonstrativo de resultado do exercício no mês ({metrics.monthKey})
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowExpenseModal(true)}
            className="px-3.5 py-2 rounded-2xl bg-[#EF4444]/15 hover:bg-[#EF4444]/25 text-[#EF4444] border border-[#EF4444]/30 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
          >
            <TrendingDown className="w-4 h-4" />
            <span>Lançar Despesa</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSaleModal(true)}
            className="px-4 py-2 rounded-2xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 transition-transform active:scale-95 shadow-lg shadow-[#CCFF00]/15"
          >
            <ShoppingBag className="w-4 h-4 stroke-[2.5]" />
            <span>Venda Balcão</span>
          </button>
        </div>
      </div>

      {/* 4 KPIs de Fluxo */}
      <section
        aria-label="Indicadores DRE"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
      >
        <KpiCard
          icon={DollarSign}
          label="Receita Bruta"
          value={metrics.revenue}
          format="brl"
          delta={`${payments.length} lançamentos`}
          deltaType="positive"
        />

        <KpiCard
          icon={TrendingDown}
          label="Despesas Operacionais"
          value={metrics.expenses}
          format="brl"
          delta={`${expenses.length} contas`}
          deltaType="negative"
        />

        <KpiCard
          icon={TrendingUp}
          label="Lucro Líquido"
          value={metrics.profit}
          format="brl"
          delta={`${profitMargin}% margem`}
          deltaType={metrics.profit >= 0 ? 'positive' : 'negative'}
        />

        <KpiCard
          icon={Receipt}
          label="Meta de Arrecadação"
          value={metrics.goal}
          format="brl"
          delta={`${Math.min(100, Math.round((metrics.revenue / (metrics.goal || 1)) * 100))}% atingida`}
          deltaType="neutral"
        />
      </section>

      {/* Busca rápida no DRE */}
      <div className="relative w-full max-w-sm">
        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--g-mut)]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filtrar lançamentos por descrição..."
          className="w-full bg-[#1F1F1F] border border-white/10 rounded-2xl pl-8 pr-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
        />
      </div>

      {/* Demonstrativo DRE em 2 Colunas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Entradas (Receitas) */}
        <div data-in className="gym-card space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
              <h2 className="text-sm font-extrabold text-white uppercase tracking-wider">
                Entradas (Mensalidades & Balcão)
              </h2>
            </div>
            <span className="font-extrabold text-sm text-[#22C55E] num-tabular">
              + {formatBRL(metrics.revenue)}
            </span>
          </div>

          {payments.length === 0 ? (
            <p className="text-xs text-[var(--g-mut)] py-4 text-center">
              Nenhuma entrada registrada neste mês.
            </p>
          ) : (
            <div className="space-y-2 max-h-[460px] overflow-y-auto no-scrollbar">
              {payments.map((p) => (
                <div
                  key={p.id}
                  className="p-3 bg-[#101010] rounded-xl border border-white/[0.04] flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">
                      {p.description}
                    </div>
                    <div className="text-[11px] text-[var(--g-mut)] mt-0.5">
                      {p.payment_method?.toUpperCase()} · {formatDateBR(p.paid_at)}
                    </div>
                  </div>
                  <span className="font-extrabold text-[#22C55E] num-tabular shrink-0">
                    + {formatBRL(p.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Saídas (Despesas Operacionais) */}
        <div data-in className="gym-card space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" />
              <h2 className="text-sm font-extrabold text-white uppercase tracking-wider">
                Saídas & Despesas Fixas
              </h2>
            </div>
            <span className="font-extrabold text-sm text-[#EF4444] num-tabular">
              - {formatBRL(metrics.expenses)}
            </span>
          </div>

          {expenses.length === 0 ? (
            <p className="text-xs text-[var(--g-mut)] py-4 text-center">
              Nenhuma despesa operacional cadastrada neste mês.
            </p>
          ) : (
            <div className="space-y-2 max-h-[460px] overflow-y-auto no-scrollbar">
              {expenses.map((e) => (
                <div
                  key={e.id}
                  className="p-3 bg-[#101010] rounded-xl border border-white/[0.04] flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">
                      {e.title}
                    </div>
                    <div className="text-[11px] text-[var(--g-mut)] mt-0.5">
                      {e.category} · {formatDateBR(e.paid_at)}
                    </div>
                  </div>
                  <span className="font-extrabold text-[#EF4444] num-tabular shrink-0">
                    - {formatBRL(e.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modais de Fluxo */}
      <ExpenseModal
        isOpen={showExpenseModal}
        onClose={() => setShowExpenseModal(false)}
        onRegisterExpense={registerExpense}
      />

      <SaleModal
        isOpen={showSaleModal}
        onClose={() => setShowSaleModal(false)}
        onRegisterSale={registerCounterSale}
      />
    </div>
  );
}

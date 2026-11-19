import React, { useState } from 'react';
import {
  Wallet,
  RotateCcw,
  Search,
  ExternalLink,
  CheckCircle2,
  Receipt,
  Download,
  AlertCircle,
} from 'lucide-react';
import { formatBRL, formatDateBR } from '../../utils/formatters';
import PlanBadge from './components/PlanBadge';
import { downloadCSV, csvMoney } from '../../utils/csv';
import LicensePixCard from './components/LicensePixCard';

// status da fatura em português, com cor
const INVOICE_STATUS = {
  paid: { label: 'Paga', cls: 'bg-[#22C55E]/10 text-[#4ADE80] border-[#22C55E]/25' },
  pending: { label: 'Pendente', cls: 'bg-[#F59E0B]/10 text-[#FCD34D] border-[#F59E0B]/25' },
  overdue: { label: 'Vencida', cls: 'bg-[#EF4444]/10 text-[#FCA5A5] border-[#EF4444]/25' },
  canceled: { label: 'Cancelada', cls: 'bg-white/[0.05] text-[#B8B8BE] border-white/10' },
};

export default function BillingPage({
  metrics = {},
  invoices = [],
  academies = [],
  onRenewAcademy,
  cmsSettings = {},
  onSaveCms,
}) {
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedAcademyForRenewal, setSelectedAcademyForRenewal] = useState(
    academies[0]?.id || ''
  );
  const [renewalDays, setRenewalDays] = useState(30);

  const totalMrr = metrics?.mrr || 0;
  const spartanPercent = totalMrr > 0 ? ((metrics?.mrrByPlan?.spartan || 0) / totalMrr) * 100 : 0;
  const titanPercent = totalMrr > 0 ? ((metrics?.mrrByPlan?.titan || 0) / totalMrr) * 100 : 0;
  const olympusPercent = totalMrr > 0 ? ((metrics?.mrrByPlan?.olympus || 0) / totalMrr) * 100 : 0;

  // nome sempre do cadastro atual da academia (fatura guarda só uma cópia antiga)
  const nameOf = (inv) => academies.find((a) => a.id === inv.academy_id)?.name || inv.academy_name || '—';
  const planOf = (inv) => inv.saas_plan || inv.plan;

  const filteredInvoices = invoices.filter((inv) => {
    const matchesSearch =
      !invoiceSearch.trim() ||
      nameOf(inv).toLowerCase().includes(invoiceSearch.toLowerCase()) ||
      (inv.id && inv.id.toLowerCase().includes(invoiceSearch.toLowerCase()));

    const matchesStatus =
      statusFilter === 'all' || inv.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const handleManualRenewal = (e) => {
    e.preventDefault();
    if (!selectedAcademyForRenewal) return;
    onRenewAcademy(selectedAcademyForRenewal, Number(renewalDays));
  };

  return (
    <div className="space-y-6">
      {onSaveCms && <LicensePixCard cms={cmsSettings} onSave={(patch) => onSaveCms(patch, false)} />}

      {/* Topo: KPIs de Faturamento e Barra de Planos */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#161616] border border-white/[0.08] p-5 flex flex-col justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#8E8E93]">
              Receita mensal (MRR)
            </div>
            <div className="font-display-heracles text-3xl text-[#CCFF00] tracking-tight num-tabular mt-2">
              {formatBRL(metrics.mrr)}
            </div>
          </div>
          <div className="text-xs text-[#8E8E93] pt-3 border-t border-white/[0.06] mt-4">
            Por ano: <span className="font-semibold text-white">{formatBRL(metrics.arr)}</span>/ano
          </div>
        </div>

        <div className="bg-[#161616] border border-white/[0.08] p-5 flex flex-col justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#8E8E93]">
              Em risco
            </div>
            <div className="font-display-heracles text-3xl text-white tracking-tight num-tabular mt-2">
              {formatBRL(metrics.atRiskRevenue)}
            </div>
          </div>
          <div className="text-xs text-[#8E8E93] pt-3 border-t border-white/[0.06] mt-4">
            {metrics.atRiskCount} {metrics.atRiskCount === 1 ? 'unidade com pendência' : 'unidades com pendência'}
          </div>
        </div>

        <div className="bg-[#161616] border border-white/[0.08] p-5 flex flex-col justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#8E8E93]">
              Registrar pagamento
            </div>
            <form onSubmit={handleManualRenewal} className="mt-3 space-y-2">
              <select
                value={selectedAcademyForRenewal}
                onChange={(e) => setSelectedAcademyForRenewal(e.target.value)}
                className="w-full bg-[#101010] border border-white/[0.1] px-2.5 py-1.5 text-xs text-white"
              >
                {academies.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({formatBRL(a.monthly_fee)})
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-2">
                <select
                  value={renewalDays}
                  onChange={(e) => setRenewalDays(Number(e.target.value))}
                  className="bg-[#101010] border border-white/[0.1] px-2 py-1.5 text-xs text-white"
                >
                  <option value={30}>+30 dias</option>
                  <option value={60}>+60 dias</option>
                  <option value={90}>+90 dias</option>
                </select>
                <button
                  type="submit"
                  className="flex-1 py-1.5 px-3 bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold uppercase tracking-wider transition-colors"
                >
                  Registrar
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Distribuição Visual da Receita por Plano */}
      <section className="bg-[#161616] border border-white/[0.08] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-white">
            Receita por plano
          </h2>
          <span className="text-xs text-[#8E8E93]">
            100% da carteira faturada
          </span>
        </div>

        {/* Barra de Distribuição */}
        <div className="w-full h-3 bg-[#101010] flex overflow-hidden">
          <div
            style={{ width: `${spartanPercent}%` }}
            className="bg-[#3B82F6] transition-all duration-300"
            title={`Spartan: ${spartanPercent.toFixed(1)}%`}
          />
          <div
            style={{ width: `${titanPercent}%` }}
            className="bg-[#CCFF00] transition-all duration-300"
            title={`Titan: ${titanPercent.toFixed(1)}%`}
          />
          <div
            style={{ width: `${olympusPercent}%` }}
            className="bg-[#A855F7] transition-all duration-300"
            title={`Olympus: ${olympusPercent.toFixed(1)}%`}
          />
        </div>

        {/* Legenda dos Planos */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
          <div className="flex items-center justify-between p-2.5 bg-[#101010] border border-white/[0.06]">
            <span className="flex items-center gap-2 text-white">
              <span className="w-2 h-2 rounded-full bg-[#3B82F6]" />
              Spartan (R$ 149)
            </span>
            <span className="font-semibold text-white num-tabular">
              {formatBRL(metrics.mrrByPlan.spartan)} ({spartanPercent.toFixed(0)}%)
            </span>
          </div>

          <div className="flex items-center justify-between p-2.5 bg-[#101010] border border-white/[0.06]">
            <span className="flex items-center gap-2 text-white">
              <span className="w-2 h-2 rounded-full bg-[#CCFF00]" />
              Titan (R$ 249)
            </span>
            <span className="font-semibold text-white num-tabular">
              {formatBRL(metrics.mrrByPlan.titan)} ({titanPercent.toFixed(0)}%)
            </span>
          </div>

          <div className="flex items-center justify-between p-2.5 bg-[#101010] border border-white/[0.06]">
            <span className="flex items-center gap-2 text-white">
              <span className="w-2 h-2 rounded-full bg-[#A855F7]" />
              Olympus (R$ 399)
            </span>
            <span className="font-semibold text-white num-tabular">
              {formatBRL(metrics.mrrByPlan.olympus)} ({olympusPercent.toFixed(0)}%)
            </span>
          </div>
        </div>
      </section>

      {/* Histórico de Faturas B2B */}
      <section className="bg-[#161616] border border-white/[0.08] overflow-hidden">
        <div className="p-4 border-b border-white/[0.08] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#CCFF00]" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-white">
              Faturas ({filteredInvoices.length})
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-[#101010] border border-white/[0.1] px-2.5 py-1.5 text-xs text-white"
            >
              <option value="all">Todos os status</option>
              <option value="paid">Pagas</option>
              <option value="pending">Pendentes</option>
            </select>

            <button
              type="button"
              disabled={!filteredInvoices.length}
              onClick={() =>
                downloadCSV(`heracles_faturas_${new Date().toISOString().slice(0, 10)}.csv`, filteredInvoices, [
                  { label: 'Fatura', value: 'id' },
                  { label: 'Academia', value: nameOf },
                  { label: 'Plano', value: planOf },
                  { label: 'Emissão', value: (i) => formatDateBR(i.created_at || i.due_date) },
                  { label: 'Vencimento', value: (i) => (i.due_date ? formatDateBR(i.due_date) : '') },
                  { label: 'Pago em', value: (i) => (i.paid_at ? formatDateBR(String(i.paid_at).slice(0, 10)) : '') },
                  { label: 'Valor (R$)', value: (i) => csvMoney(i.amount) },
                  { label: 'Status', value: (i) => INVOICE_STATUS[i.status]?.label || i.status },
                ])
              }
              className="ms-btn-ghost !h-9"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              CSV
            </button>

            <div className="relative w-48">
              <Search className="w-3.5 h-3.5 text-[#8E8E93] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={invoiceSearch}
                onChange={(e) => setInvoiceSearch(e.target.value)}
                placeholder="Buscar academia ou fatura"
                aria-label="Buscar academia ou fatura"
                className="w-full bg-[#101010] border border-white/[0.1] pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#101010]/60 text-[11px] font-bold uppercase tracking-wider text-[#8E8E93]">
                <th className="py-3 px-4 sm:px-6">Fatura</th>
                <th className="py-3 px-4">Academia</th>
                <th className="py-3 px-4">Plano</th>
                <th className="py-3 px-4">Emissão</th>
                <th className="py-3 px-4 text-right">Valor</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#8E8E93]">
                    Nenhuma fatura encontrada.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-[#1F1F1F]/50 transition-colors">
                    <td className="py-3 px-4 sm:px-6 font-mono text-white/90">
                      {inv.id}
                    </td>
                    <td className="py-3 px-4 font-semibold text-white">
                      {nameOf(inv)}
                    </td>
                    <td className="py-3 px-4">
                      <PlanBadge plan={planOf(inv)} />
                    </td>
                    <td className="py-3 px-4 text-[#8E8E93] num-tabular">
                      {formatDateBR(inv.created_at || inv.due_date)}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-white num-tabular">
                      {formatBRL(inv.amount)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${(INVOICE_STATUS[inv.status] || INVOICE_STATUS.canceled).cls}`}>
                        {INVOICE_STATUS[inv.status]?.label || inv.status || '—'}
                      </span>
                      {/* cobrança automática (Asaas): link com PIX, boleto ou cartão */}
                      {inv.payment_url && inv.status !== 'paid' && (
                        <a
                          href={inv.payment_url}
                          target="_blank"
                          rel="noreferrer"
                          className="ml-2 text-[11px] font-semibold text-[#CCFF00] hover:underline"
                        >
                          Link de pagamento
                        </a>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}


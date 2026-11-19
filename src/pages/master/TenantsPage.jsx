import React, { useState } from 'react';
import { Search, Plus, Filter, ArrowUpDown, Download } from 'lucide-react';
import { downloadCSV, csvMoney } from '../../utils/csv';
import { formatDateBR } from '../../utils/formatters';

const STATUS_PT = { active: 'Ativa', trial: 'Trial', overdue: 'Atrasada', suspended: 'Suspensa' };
const PRIZE_PT = { pending: 'Pendente', shipped: 'Enviada', delivered: 'Entregue' };
import TenantTable from './components/TenantTable';
import TenantDrawer from './components/TenantDrawer';
import NewTenantModal from './components/NewTenantModal';
import EditTenantModal from './components/EditTenantModal';
import { useTenantFilters } from './hooks/useTenantFilters';

export default function TenantsPage({
  academies = [],
  statusCounts = { all: 0, active: 0, trial: 0, overdue: 0, suspended: 0 },
  invoices = [],
  operators = [],
  onCreateAcademy,
  onUpdateAcademy,
  onRenewAcademy,
  onToggleStatus,
  onDeleteAcademy,
  onOperateAcademy,
  onImpersonateUser,
  onPrizeBoxStatus,
  showNewModal = false,
  onCloseNewModal,
}) {
  const {
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    planFilter,
    setPlanFilter,
    sortBy,
    setSortBy,
    filteredAcademies,
    clearFilters,
    hasActiveFilters,
  } = useTenantFilters(academies);

  // guarda só o id: a gaveta mostra sempre os dados atuais (ex.: depois de mudar a box)
  const [selectedId, setSelectedId] = useState(null);
  const selectedAcademy = academies.find((a) => a.id === selectedId) || null;
  const setSelectedAcademy = (acad) => setSelectedId(acad ? acad.id : null);

  const exportCSV = () =>
    downloadCSV(`heracles_academias_${new Date().toISOString().slice(0, 10)}.csv`, filteredAcademies, [
      { label: 'Academia', value: 'name' },
      { label: 'Cidade', value: 'city_state' },
      { label: 'Dono', value: 'owner_name' },
      { label: 'Telefone', value: 'owner_phone' },
      { label: 'Plano', value: 'saas_plan' },
      { label: 'Mensalidade (R$)', value: (a) => csvMoney(a.monthly_fee) },
      { label: 'Alunos', value: 'computed_students' },
      { label: 'Vencimento', value: (a) => formatDateBR(a.due_date) },
      { label: 'Status', value: (a) => STATUS_PT[a.status] || a.status },
      {
        label: 'Box de prêmios',
        value: (a) => (a.saas_plan === 'titan' || a.saas_plan === 'olympus' ? PRIZE_PT[a.prize_box_status || 'pending'] : '—'),
      },
    ]);
  const [editingAcademy, setEditingAcademy] = useState(null);

  return (
    <div className="space-y-4">
      {/* Barra de Filtros e Busca Compacta */}
      <div className="bg-[#161616] border border-white/[0.08] p-3 sm:p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Pílulas de Status */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 md:pb-0">
          {[
            { id: 'all', label: 'Todas', count: statusCounts.all },
            { id: 'active', label: 'Ativas', count: statusCounts.active },
            { id: 'trial', label: 'Trial', count: statusCounts.trial },
            { id: 'overdue', label: 'Atrasadas', count: statusCounts.overdue },
            { id: 'suspended', label: 'Suspensas', count: statusCounts.suspended },
          ].map((tab) => {
            const isActive = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`btn-tactile px-3 py-1.5 text-xs font-semibold whitespace-nowrap border flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-[#101010] text-[#CCFF00] border-[#CCFF00]'
                    : 'bg-[#1F1F1F]/60 text-white/80 border-white/[0.06] hover:bg-[#1F1F1F] hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span className="text-[10px] num-tabular text-[#8E8E93]">
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Busca e Filtro de Plano */}
        <div className="flex items-center gap-2">
          {/* Seletor de Plano */}
          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            className="bg-[#101010] border border-white/[0.1] px-2.5 py-1.5 text-xs text-white/90 focus:border-[#CCFF00] focus:outline-none"
            aria-label="Filtrar por plano"
          >
            <option value="all">Todos os Planos</option>
            <option value="spartan">Spartan</option>
            <option value="titan">Titan</option>
            <option value="olympus">Olympus</option>
          </select>

          {/* Seletor de Ordenação */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-[#101010] border border-white/[0.1] px-2.5 py-1.5 text-xs text-white/90 focus:border-[#CCFF00] focus:outline-none"
            aria-label="Ordenar academias"
          >
            <option value="urgency">Ordenar: Urgência</option>
            <option value="name">Ordenar: Nome A-Z</option>
            <option value="students">Ordenar: Alunos</option>
            <option value="fee">Ordenar: Valor</option>
          </select>

          {/* Campo de Busca Textual */}
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-[#8E8E93] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar academia"
              aria-label="Buscar academia"
              className="w-full bg-[#101010] border border-white/[0.1] pl-8 pr-3 py-1.5 text-xs text-white placeholder-[#8E8E93] focus:border-[#CCFF00] focus:outline-none"
            />
          </div>

          <button type="button" onClick={exportCSV} disabled={!filteredAcademies.length} className="ms-btn-ghost !h-9 shrink-0">
            <Download className="w-4 h-4" aria-hidden="true" />
            CSV
          </button>
        </div>
      </div>

      {/* Tabela de 6 Colunas Compacta */}
      <TenantTable
        academies={filteredAcademies}
        onSelectAcademy={(acad) => setSelectedAcademy(acad)}
        onOperate={onOperateAcademy}
        onEdit={(acad) => setEditingAcademy(acad)}
        onRenew={onRenewAcademy}
        onClearFilters={hasActiveFilters ? clearFilters : null}
      />

      {/* Drawer Lateral de 480px */}
      <TenantDrawer
        academy={selectedAcademy}
        isOpen={Boolean(selectedAcademy)}
        onClose={() => setSelectedAcademy(null)}
        onOperate={onOperateAcademy}
        onEdit={(acad) => setEditingAcademy(acad)}
        onRenew={onRenewAcademy}
        onToggleStatus={onToggleStatus}
        onDelete={onDeleteAcademy}
        invoices={invoices}
        operators={operators}
        onImpersonateUser={onImpersonateUser}
        onPrizeBoxStatus={onPrizeBoxStatus}
      />

      {/* Modal Criar Nova Academia */}
      <NewTenantModal
        isOpen={showNewModal}
        onClose={onCloseNewModal}
        onSubmit={onCreateAcademy}
      />

      {/* Modal Editar Dados Cadastrais */}
      <EditTenantModal
        isOpen={Boolean(editingAcademy)}
        academy={editingAcademy}
        onClose={() => setEditingAcademy(null)}
        onSubmit={onUpdateAcademy}
      />
    </div>
  );
}


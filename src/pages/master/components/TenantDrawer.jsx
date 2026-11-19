import React, { useEffect, useRef, useState } from 'react';
import { useHeracles } from '../../../context/HeraclesContext';
import {
  X,
  Building2,
  Calendar,
  CreditCard,
  User,
  Phone,
  MessageCircle,
  ExternalLink,
  Shield,
  AlertTriangle,
  RotateCcw,
  Trash2,
  Edit3,
  LogIn,
  CheckCircle2,
} from 'lucide-react';
import StatusBadge from './StatusBadge';
import PlanBadge from './PlanBadge';
import ConfirmDialog from './ConfirmDialog';

const PRIZE_STEPS = [
  { id: 'pending', label: 'Pendente' },
  { id: 'shipped', label: 'Enviada' },
  { id: 'delivered', label: 'Entregue' },
];
const INVOICE_STATUS = { paid: ['Paga', 'bg-[#22C55E]/10 text-[#4ADE80] border-[#22C55E]/25'], pending: ['Pendente', 'bg-[#F59E0B]/10 text-[#FCD34D] border-[#F59E0B]/25'] };
import {
  formatBRL,
  formatDateBR,
  formatPhoneBR,
  formatRelativeDays,
  buildWhatsAppUrl,
  buildB2BOwnerWhatsAppMessage,
} from '../../../utils/formatters';

export default function TenantDrawer({
  academy,
  isOpen,
  onClose,
  onOperate,
  onEdit,
  onRenew,
  onToggleStatus,
  onDelete,
  invoices = [],
  operators = [],
  onImpersonateUser,
  onPrizeBoxStatus,
}) {
  const billingCms = useHeracles().store?.cms_settings;
  const drawerRef = useRef(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showSuspendConfirm, setShowSuspendConfirm] = useState(false);

  // Fecha com ESC
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Trava foco no drawer quando aberto
  useEffect(() => {
    if (isOpen) {
      drawerRef.current?.focus();
    }
  }, [isOpen]);

  if (!isOpen || !academy) return null;

  const academyInvoices = (invoices || []).filter(
    (inv) => inv?.academy_id === academy.id
  ).slice(0, 4);

  const academyOperators = (operators || []).filter(
    (u) => u?.academy_id === academy.id
  );

  const relativeText = formatRelativeDays(academy.daysUntilDue);
  const isOverdue = academy.daysUntilDue < 0;
  const isExpiringSoon = academy.daysUntilDue >= 0 && academy.daysUntilDue <= 7;

  const waMessage = buildB2BOwnerWhatsAppMessage(academy, billingCms);
  const waUrl = academy.owner_phone
    ? buildWhatsAppUrl(academy.owner_phone, waMessage)
    : null;

  return (
    <>
      <div
        className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-xs flex justify-end"
        onClick={onClose}
        role="presentation"
      >
        <div
          ref={drawerRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label={`Detalhes da Academia ${academy.name}`}
          className="w-full max-w-[480px] h-full bg-[#161616] border-l border-white/[0.1] text-white flex flex-col justify-between overflow-y-auto no-scrollbar shadow-2xl animate-in slide-in-from-right duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Cabeçalho do Drawer */}
          <div className="p-6 border-b border-white/[0.08] sticky top-0 bg-[#161616]/95 backdrop-blur-md z-10 flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <StatusBadge status={academy.status} />
                <span className="text-xs text-[#8E8E93] font-mono">
                  ID: {academy.id}
                </span>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-white leading-tight">
                {academy.name}
              </h2>
              <p className="text-xs text-[#8E8E93] mt-0.5">
                {academy.city_state || 'Localidade não informada'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-[#8E8E93] hover:text-white hover:bg-white/[0.05] transition-colors"
              aria-label="Fechar painel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Corpo do Drawer */}
          <div className="p-6 space-y-6 flex-1">
            {/* Ações Rápidas */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onOperate(academy.id)}
                className="btn-tactile w-full py-2.5 px-3 bg-[#CCFF00] text-[#101010] hover:bg-[#B8E600] font-extrabold uppercase tracking-wider text-xs flex items-center justify-center gap-2"
              >
                <LogIn className="w-4 h-4" />
                <span>Operar Unidade</span>
              </button>

              <button
                type="button"
                onClick={() => onRenew(academy.id, 30)}
                className="btn-tactile w-full py-2.5 px-3 bg-[#1F1F1F] text-white hover:bg-white/[0.08] border border-white/[0.08] font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4 text-[#CCFF00]" />
                <span>Renovar +30d</span>
              </button>
            </div>

            {/* Informações de Contrato & Faturamento */}
            <section className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
                Contrato & Licença B2B
              </h3>
              <div className="bg-[#101010] border border-white/[0.08] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#8E8E93]">Plano SaaS:</span>
                  <PlanBadge
                    plan={academy.saas_plan}
                    fee={academy.monthly_fee}
                    showFee={true}
                  />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#8E8E93]">Vencimento:</span>
                  <div className="text-right">
                    <span className="font-semibold text-white num-tabular">
                      {formatDateBR(academy.due_date)}
                    </span>
                    <span
                      className={`block text-[11px] font-medium num-tabular ${
                        isOverdue
                          ? 'text-[#EF4444]'
                          : isExpiringSoon
                          ? 'text-[#F59E0B]'
                          : 'text-[#22C55E]'
                      }`}
                    >
                      {relativeText}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#8E8E93]">Alunos Ativos:</span>
                  <span className="font-semibold text-white num-tabular">
                    {academy.computed_students || academy.active_students_count || 0}{' '}
                    alunos
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#8E8E93]">Tolerância de Carência:</span>
                  <span className="font-mono text-white/80">
                    {academy.tolerance_days || 0} dias
                  </span>
                </div>
              </div>
            </section>

            {/* Dados Cadastrais & Contato */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
                  Proprietário & Dados Fiscais
                </h3>
                <button
                  type="button"
                  onClick={() => onEdit(academy)}
                  className="text-xs font-semibold text-[#CCFF00] hover:underline flex items-center gap-1"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Editar</span>
                </button>
              </div>

              <div className="bg-[#101010] border border-white/[0.08] p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#8E8E93]">Proprietário:</span>
                  <span className="font-medium text-white">
                    {academy.owner_name || 'Não informado'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[#8E8E93]">WhatsApp / Telefone:</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-white/90">
                      {academy.owner_phone
                        ? formatPhoneBR(academy.owner_phone)
                        : '—'}
                    </span>
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1 text-[#22C55E] hover:text-[#4ADE80] transition-colors"
                        title="Enviar mensagem no WhatsApp"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[#8E8E93]">CNPJ:</span>
                  <span className="font-mono text-white/80">
                    {academy.cnpj || '—'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[#8E8E93]">Slug da Unidade:</span>
                  <span className="font-mono text-white/80 bg-white/[0.05] px-1.5 py-0.5">
                    {academy.slug || '—'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[#8E8E93]">Chave PIX:</span>
                  <span className="font-mono text-white/80">
                    {academy.pix_key || '—'}
                  </span>
                </div>
              </div>
            </section>

            {/* Box de prêmios (Titan e Olympus) */}
            {(academy.saas_plan === 'titan' || academy.saas_plan === 'olympus') && onPrizeBoxStatus && (
              <section className="space-y-3" aria-labelledby="prize-title">
                <h3 id="prize-title" className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
                  Box de prêmios do dono
                </h3>
                <div className="rounded-2xl border border-white/[0.08] bg-[#101010] p-3 space-y-2">
                  <div role="radiogroup" aria-labelledby="prize-title" className="grid grid-cols-3 gap-1.5">
                    {PRIZE_STEPS.map((st) => {
                      const on = (academy.prize_box_status || 'pending') === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          onClick={() => onPrizeBoxStatus(academy.id, st.id)}
                          className={`h-9 rounded-full text-xs font-semibold transition-colors ${
                            on ? 'bg-[#CCFF00] text-[#101010]' : 'bg-white/[0.04] text-[#B8B8BE] hover:bg-white/[0.08]'
                          }`}
                        >
                          {st.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-[#8E8E93]">
                    Caneta, adesivos, chaveiro e caderno.
                    {academy.prize_box_updated_at ? ` Atualizado em ${formatDateBR(academy.prize_box_updated_at.slice(0, 10))}.` : ''}
                  </p>
                </div>
              </section>
            )}

            {/* Faturas Recentes */}
            <section className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
                Faturas Recentes ({academyInvoices.length})
              </h3>
              {academyInvoices.length === 0 ? (
                <div className="p-3 bg-[#101010] border border-white/[0.08] text-xs text-[#8E8E93]">
                  Nenhuma fatura registrada para esta unidade ainda.
                </div>
              ) : (
                <div className="space-y-2">
                  {academyInvoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-3 bg-[#101010] border border-white/[0.08] flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-white num-tabular">
                          {formatBRL(inv.amount)}
                        </div>
                        <div className="text-[11px] text-[#8E8E93]">
                          {formatDateBR(inv.created_at || inv.due_date)} · {(inv.saas_plan || inv.plan || '').replace(/^./, (c) => c.toUpperCase())}
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 text-[10px] font-semibold border ${(INVOICE_STATUS[inv.status] || INVOICE_STATUS.paid)[1]}`}>
                        {(INVOICE_STATUS[inv.status] || [inv.status || 'Paga'])[0]}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Operadores Vinculados */}
            <section className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
                Operadores da Unidade ({academyOperators.length})
              </h3>
              {academyOperators.length === 0 ? (
                <div className="p-3 bg-[#101010] border border-white/[0.08] text-xs text-[#8E8E93]">
                  Nenhum operador de equipe associado diretamente.
                </div>
              ) : (
                <div className="space-y-2">
                  {academyOperators.map((user) => (
                    <div
                      key={user.id}
                      className="p-3 bg-[#101010] border border-white/[0.08] flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-white">{user.name}</div>
                        <div className="text-[11px] text-[#8E8E93] font-mono">
                          {user.email} · {user.role}
                        </div>
                      </div>
                      {onImpersonateUser && (
                        <button
                          type="button"
                          onClick={() => onImpersonateUser(user.id)}
                          className="px-2 py-1 text-[11px] font-semibold bg-[#1F1F1F] hover:bg-white/10 text-white border border-white/[0.08]"
                        >
                          Entrar como
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Zona de Perigo Isolada */}
            <section className="pt-4 border-t border-white/[0.08] space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#EF4444] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Zona de Perigo</span>
              </h3>

              <div className="p-4 bg-[#EF4444]/5 border border-[#EF4444]/20 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-white">
                      {academy.status === 'suspended'
                        ? 'Reativar Licença'
                        : 'Suspender Licença'}
                    </div>
                    <div className="text-[#8E8E93] text-[11px]">
                      {academy.status === 'suspended'
                        ? 'Restaura o acesso da academia aos dados'
                        : 'Bloqueia novos acessos ao painel'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSuspendConfirm(true)}
                    className="px-3 py-1.5 text-xs font-bold uppercase border border-[#F59E0B]/40 text-[#F59E0B] hover:bg-[#F59E0B]/10 transition-colors"
                  >
                    {academy.status === 'suspended' ? 'Reativar' : 'Suspender'}
                  </button>
                </div>

                <div className="pt-2 border-t border-[#EF4444]/20 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-[#EF4444]">
                      Excluir Unidade
                    </div>
                    <div className="text-[#8E8E93] text-[11px]">
                      Remove a unidade da base do SaaS
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(true)}
                    className="px-3 py-1.5 text-xs font-bold uppercase border border-[#EF4444] bg-[#EF4444]/10 text-[#EF4444] hover:bg-[#EF4444] hover:text-white transition-colors"
                  >
                    Excluir
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Confirmação de Suspensão / Reativação */}
      <ConfirmDialog
        isOpen={showSuspendConfirm}
        onClose={() => setShowSuspendConfirm(false)}
        onConfirm={() => {
          const nextStatus =
            academy.status === 'suspended' ? 'active' : 'suspended';
          onToggleStatus(academy.id, nextStatus);
        }}
        title={
          academy.status === 'suspended'
            ? `Reativar ${academy.name}?`
            : `Suspender ${academy.name}?`
        }
        description={
          academy.status === 'suspended'
            ? 'A academia voltará a sincronizar treinos e permitir logins normalmente.'
            : 'A unidade entrará em estado suspenso e os operadores não poderão modificar fichas até a regularização.'
        }
        confirmButtonText={
          academy.status === 'suspended' ? 'Reativar Licença' : 'Suspender Unidade'
        }
        isDanger={academy.status !== 'suspended'}
      />

      {/* Confirmação de Exclusão (Exige digitar o nome da academia) */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={() => {
          onDelete(academy.id);
          onClose();
        }}
        title={`Excluir permanentemente ${academy.name}?`}
        description="Esta ação removerá o registro da academia. Para confirmar a exclusão sem volta, digite o nome exato da unidade abaixo."
        confirmWord={academy.name}
        confirmButtonText="Excluir Definitivamente"
        isDanger={true}
      />
    </>
  );
}


import React, { useState } from 'react';
import { useHeracles } from '../../../context/HeraclesContext';
import {
  LogIn,
  MoreVertical,
  RotateCcw,
  Edit3,
  MessageCircle,
  ExternalLink,
  Building2,
  ChevronRight,
} from 'lucide-react';
import StatusBadge from './StatusBadge';
import PlanBadge from './PlanBadge';
import {
  formatBRL,
  formatDateBR,
  formatRelativeDays,
  buildWhatsAppUrl,
  buildB2BOwnerWhatsAppMessage,
} from '../../../utils/formatters';

export default function TenantTable({
  academies = [],
  onSelectAcademy,
  onOperate,
  onEdit,
  onRenew,
  onClearFilters,
}) {
  const billingCms = useHeracles().store?.cms_settings;
  const [activeMenuId, setActiveMenuId] = useState(null);

  if ((academies || []).length === 0) {
    return (
      <div className="bg-[#161616] border border-white/[0.08] p-12 text-center">
        <Building2 className="w-10 h-10 text-[#8E8E93] mx-auto mb-3" />
        <h3 className="text-base font-bold text-white mb-1">
          Nenhuma academia encontrada
        </h3>
        <p className="text-xs text-[#8E8E93] max-w-sm mx-auto mb-4">
          Nenhuma unidade corresponde aos filtros ou ao termo de busca pesquisado.
        </p>
        {onClearFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="px-4 py-2 text-xs font-bold uppercase tracking-wider bg-[#1F1F1F] hover:bg-white/10 text-white border border-white/[0.08] transition-colors"
          >
            Limpar Filtros
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-[#161616] border border-white/[0.08] overflow-hidden">
      <div className="overflow-x-auto no-scrollbar">
        <table className="w-full text-left border-collapse" role="table">
          <thead>
            <tr className="border-b border-white/[0.08] bg-[#101010]/60 text-[11px] font-bold uppercase tracking-wider text-[#8E8E93]">
              <th scope="col" className="py-3 px-4 sm:px-6">
                Academia / Cidade
              </th>
              <th scope="col" className="py-3 px-4">
                Plano / Mensalidade
              </th>
              <th scope="col" className="py-3 px-4 text-right">
                Alunos
              </th>
              <th scope="col" className="py-3 px-4">
                Vencimento
              </th>
              <th scope="col" className="py-3 px-4">
                Status
              </th>
              <th scope="col" className="py-3 px-4 text-right">
                Ações
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06] text-xs">
            {academies.map((acad) => {
              const relativeText = formatRelativeDays(acad.daysUntilDue);
              const isOverdue = acad.daysUntilDue < 0;
              const isExpiringSoon =
                acad.daysUntilDue >= 0 && acad.daysUntilDue <= 7;

              const isMenuOpen = activeMenuId === acad.id;

              return (
                <tr
                  key={acad.id}
                  tabIndex={0}
                  onClick={() => onSelectAcademy(acad)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectAcademy(acad);
                    }
                  }}
                  className="group hover:bg-[#1F1F1F]/60 transition-colors cursor-pointer select-none focus-visible:bg-[#1F1F1F]"
                >
                  {/* Academia + Cidade */}
                  <td className="py-3.5 px-4 sm:px-6">
                    <div className="font-semibold text-white text-sm group-hover:text-[#CCFF00] transition-colors">
                      {acad.name}
                    </div>
                    <div className="text-[11px] text-[#8E8E93] mt-0.5">
                      {acad.city_state || 'Localidade não informada'}
                    </div>
                  </td>

                  {/* Plano + Mensalidade */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <PlanBadge plan={acad.saas_plan} />
                      <span className="font-medium text-white num-tabular">
                        {formatBRL(acad.monthly_fee)}
                      </span>
                    </div>
                  </td>

                  {/* Alunos */}
                  <td className="py-3.5 px-4 text-right">
                    <span className="font-semibold text-white num-tabular text-sm">
                      {acad.computed_students || acad.active_students_count || 0}
                    </span>
                  </td>

                  {/* Vencimento + Relativo */}
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-white num-tabular">
                      {formatDateBR(acad.due_date)}
                    </div>
                    <div
                      className={`text-[11px] font-medium num-tabular ${
                        isOverdue
                          ? 'text-[#EF4444]'
                          : isExpiringSoon
                          ? 'text-[#F59E0B]'
                          : 'text-[#8E8E93]'
                      }`}
                    >
                      {relativeText}
                    </div>
                  </td>

                  {/* Status */}
                  <td className="py-3.5 px-4">
                    <StatusBadge status={acad.status} />
                  </td>

                  {/* Ações */}
                  <td
                    className="py-3.5 px-4 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-end gap-2 relative">
                      <button
                        type="button"
                        onClick={() => onOperate(acad.id)}
                        className="btn-tactile px-2.5 py-1.5 bg-[#1F1F1F] hover:bg-[#CCFF00] hover:text-[#101010] text-white border border-white/[0.08] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
                        title="Operar esta unidade"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Operar</span>
                      </button>

                      {/* Menu ⋯ Dropdown */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() =>
                            setActiveMenuId(isMenuOpen ? null : acad.id)
                          }
                          className="p-1.5 text-[#8E8E93] hover:text-white hover:bg-white/[0.08] transition-colors"
                          aria-label="Mais opções desta unidade"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {isMenuOpen && (
                          <>
                            <div
                              className="fixed inset-0 z-40"
                              onClick={() => setActiveMenuId(null)}
                            />
                            <div className="absolute right-0 top-full mt-1 w-48 bg-[#161616] border border-white/[0.12] shadow-2xl py-1 z-50 text-xs">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveMenuId(null);
                                  onSelectAcademy(acad);
                                }}
                                className="w-full text-left px-3 py-2 text-white hover:bg-[#1F1F1F] flex items-center gap-2"
                              >
                                <ChevronRight className="w-3.5 h-3.5 text-[#CCFF00]" />
                                <span>Ver Detalhes</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setActiveMenuId(null);
                                  onEdit(acad);
                                }}
                                className="w-full text-left px-3 py-2 text-white hover:bg-[#1F1F1F] flex items-center gap-2"
                              >
                                <Edit3 className="w-3.5 h-3.5 text-[#8E8E93]" />
                                <span>Editar Cadastro</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setActiveMenuId(null);
                                  onRenew(acad.id, 30);
                                }}
                                className="w-full text-left px-3 py-2 text-white hover:bg-[#1F1F1F] flex items-center gap-2"
                              >
                                <RotateCcw className="w-3.5 h-3.5 text-[#22C55E]" />
                                <span>Renovar Licença (+30d)</span>
                              </button>

                              {acad.owner_phone && (
                                <a
                                  href={buildWhatsAppUrl(
                                    acad.owner_phone,
                                    buildB2BOwnerWhatsAppMessage(acad, billingCms)
                                  )}
                                  target="_blank"
                                  rel="noreferrer"
                                  onClick={() => setActiveMenuId(null)}
                                  className="w-full text-left px-3 py-2 text-[#22C55E] hover:bg-[#1F1F1F] flex items-center gap-2"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                  <span>Cobrar via WhatsApp</span>
                                </a>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}


// Saúde das academias: quem não entra no painel há 7+ dias e quantos alunos estão ativos e treinando
import React from 'react';
import { Activity, RefreshCw, LogIn, MessageCircle } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { buildWhatsAppUrl } from '../../../utils/formatters';
import { IDLE_LOGIN_DAYS } from '../hooks/useAcademyHealth';

const lastLoginText = (r) =>
  r.daysSinceLogin === null ? 'Nunca entrou' : r.daysSinceLogin === 0 ? 'Hoje' : r.daysSinceLogin === 1 ? 'Ontem' : `Há ${r.daysSinceLogin} dias`;

export default function AcademyHealthCard({ health, onOperate }) {
  const { rows, idleCount, loading, refresh, checkedAt } = health;

  return (
    <div className="ms-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#CCFF00]" aria-hidden="true" /> Saúde das academias
          </h2>
          <p className="text-xs text-[#8E8E93] mt-0.5">
            {idleCount > 0
              ? `${idleCount} ${idleCount === 1 ? 'academia está' : 'academias estão'} há ${IDLE_LOGIN_DAYS}+ dias sem entrar no painel.`
              : `Todas as academias entraram no painel nos últimos ${IDLE_LOGIN_DAYS} dias.`}
          </p>
        </div>
        {refresh && (
          <button type="button" onClick={refresh} disabled={loading} className="ms-btn-ghost !h-9 !px-3" title="Recontar alunos">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            {checkedAt ? `Atualizado ${checkedAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : 'Atualizar'}
          </button>
        )}
      </div>

      <div className="overflow-x-auto -mx-1">
        <table className="w-full text-sm min-w-[560px]">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wider text-[#8E8E93]">
              <th className="font-semibold px-1 pb-2">Academia</th>
              <th className="font-semibold px-1 pb-2">Último acesso da equipe</th>
              <th className="font-semibold px-1 pb-2 text-right">Alunos ativos</th>
              <th className="font-semibold px-1 pb-2 text-right">Treinaram em 30 dias</th>
              <th className="px-1 pb-2"><span className="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {rows.map((r) => {
              const warn = r.idle && r.status !== 'suspended';
              const wa = warn && r.owner_phone
                ? buildWhatsAppUrl(
                    r.owner_phone,
                    `Oi ${String(r.owner_name || '').split(' ')[0] || 'tudo bem'}! Aqui é do HERACLES. Vi que a equipe da ${r.name} não entra no painel há alguns dias. Posso ajudar em algo? Se quiser, marcamos 10 minutos para eu mostrar os avisos de vencimento e o relatório do mês.`
                  )
                : null;
              return (
                <tr key={r.id} className="align-middle">
                  <td className="px-1 py-2.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-white">{r.name}</span>
                      <StatusBadge status={r.status} />
                    </div>
                  </td>
                  <td className={`px-1 py-2.5 num-tabular ${warn ? 'text-[#F59E0B] font-semibold' : 'text-[#B8B8BE]'}`}>{lastLoginText(r)}</td>
                  <td className="px-1 py-2.5 text-right num-tabular text-white font-semibold">{r.active ?? (loading ? '…' : '—')}</td>
                  <td className="px-1 py-2.5 text-right num-tabular text-[#B8B8BE]">
                    {r.trained30 ?? (loading ? '…' : '—')}
                    {r.engagement !== null && <span className="text-[11px] text-[#8E8E93]"> ({r.engagement}%)</span>}
                  </td>
                  <td className="px-1 py-2.5">
                    <div className="flex items-center justify-end gap-1.5">
                      {wa && (
                        <a href={wa} target="_blank" rel="noreferrer" className="ms-icon-btn !w-8 !h-8 text-[#4ADE80]" aria-label={`Chamar ${r.name} no WhatsApp`} title="Chamar no WhatsApp">
                          <MessageCircle className="w-4 h-4" />
                        </a>
                      )}
                      <button type="button" onClick={() => onOperate(r.id)} className="ms-icon-btn !w-8 !h-8" aria-label={`Operar ${r.name}`} title="Operar">
                        <LogIn className="w-4 h-4" />
                      </button>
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

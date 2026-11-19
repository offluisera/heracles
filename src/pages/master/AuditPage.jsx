// src/pages/master/AuditPage.jsx
// Registro de ações do painel master: quem fez o quê e quando (com busca, filtro e CSV).
import React, { useMemo, useState } from 'react';
import { Download, Search, ScrollText } from 'lucide-react';
import { downloadCSV } from '../../utils/csv';

export const ACTION_LABELS = {
  login: { label: 'Entrou no painel', tone: 'muted' },
  operate_academy: { label: 'Operou academia', tone: 'info' },
  impersonate_start: { label: 'Entrou como', tone: 'warn' },
  impersonate_end: { label: 'Saiu do "entrar como"', tone: 'muted' },
  impersonate_expire: { label: '"Entrar como" expirou', tone: 'muted' },
  academy_create: { label: 'Criou academia', tone: 'ok' },
  academy_update: { label: 'Editou academia', tone: 'info' },
  academy_status: { label: 'Mudou status da licença', tone: 'warn' },
  academy_delete: { label: 'Removeu academia', tone: 'bad' },
  license_renew: { label: 'Renovou licença', tone: 'ok' },
  license_renew_undo: { label: 'Desfez renovação', tone: 'warn' },
  prize_box: { label: 'Box de prêmios', tone: 'info' },
  staff_create: { label: 'Criou acesso', tone: 'ok' },
  staff_update: { label: 'Editou acesso', tone: 'info' },
  staff_password_reset: { label: 'Redefiniu senha', tone: 'warn' },
  staff_disable: { label: 'Desativou acesso', tone: 'bad' },
  staff_enable: { label: 'Reativou acesso', tone: 'ok' },
  staff_delete: { label: 'Removeu acesso', tone: 'bad' },
  student_end: { label: 'Encerrou matrícula', tone: 'warn' },
  status_update: { label: 'Atualizou o status do sistema', tone: 'warn' },
  student_anonymize: { label: 'Excluiu dados de aluno (LGPD)', tone: 'bad' },
  students_import: { label: 'Importou alunos', tone: 'ok' },
  announcement_save: { label: 'Publicou comunicado', tone: 'info' },
  student_reactivate: { label: 'Reativou aluno', tone: 'ok' },
  cms_publish: { label: 'Publicou o site', tone: 'info' },
  catalog_add: { label: 'Adicionou exercício', tone: 'ok' },
  catalog_remove: { label: 'Removeu exercício', tone: 'bad' },
  template_send: { label: 'Enviou ficha modelo', tone: 'info' },
  backup_export: { label: 'Baixou backup', tone: 'muted' },
};

const TONE = {
  ok: 'bg-[#22C55E]/10 text-[#4ADE80] border-[#22C55E]/25',
  info: 'bg-[#3B82F6]/10 text-[#93C5FD] border-[#3B82F6]/25',
  warn: 'bg-[#F59E0B]/10 text-[#FCD34D] border-[#F59E0B]/25',
  bad: 'bg-[#EF4444]/10 text-[#FCA5A5] border-[#EF4444]/25',
  muted: 'bg-white/[0.05] text-[#B8B8BE] border-white/10',
};

const STATUS_PT = { active: 'Ativa', trial: 'Trial', overdue: 'Atrasada', suspended: 'Suspensa', pending: 'pendente', shipped: 'enviada', delivered: 'entregue' };

const fmtWhen = (iso) =>
  new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });

// frase curta com o alvo da ação
export function describeLog(e) {
  const who = e.target_name || e.academy_name || '';
  const bits = [who];
  if (e.days) bits.push(`+${e.days} dias`);
  if (e.status) bits.push(STATUS_PT[e.status] || e.status);
  if (e.reason) bits.push(`motivo: ${e.reason}`);
  return bits.filter(Boolean).join(' · ');
}

export default function AuditPage({ logs = [] }) {
  const [q, setQ] = useState('');
  const [type, setType] = useState('all');

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return logs.filter((e) => {
      if (type !== 'all' && e.action !== type) return false;
      if (!term) return true;
      return [e.actor_name, ACTION_LABELS[e.action]?.label, describeLog(e)].join(' ').toLowerCase().includes(term);
    });
  }, [logs, q, type]);

  const usedTypes = useMemo(() => [...new Set(logs.map((e) => e.action))], [logs]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="flex flex-1 gap-3">
          <label className="relative flex-1 max-w-sm">
            <span className="sr-only">Buscar no registro</span>
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E8E93]" aria-hidden="true" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por pessoa, academia, ação…"
              className="ms-input w-full h-10 rounded-full bg-[#0E0E0E] border border-white/[0.10] pl-10 pr-4 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#CCFF00]"
            />
          </label>
          <label>
            <span className="sr-only">Filtrar por tipo</span>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="ms-input h-10 rounded-full bg-[#0E0E0E] border border-white/[0.10] px-4 text-sm text-white focus:outline-none focus:border-[#CCFF00]"
            >
              <option value="all">Todas as ações</option>
              {usedTypes.map((t) => (
                <option key={t} value={t}>
                  {ACTION_LABELS[t]?.label || t}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button
          type="button"
          disabled={!list.length}
          onClick={() =>
            downloadCSV(`heracles_registro_${new Date().toISOString().slice(0, 10)}.csv`, list, [
              { label: 'Data', value: (e) => fmtWhen(e.at) },
              { label: 'Pessoa', value: 'actor_name' },
              { label: 'Ação', value: (e) => ACTION_LABELS[e.action]?.label || e.action },
              { label: 'Detalhe', value: describeLog },
            ])
          }
          className="ms-btn-ghost"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Baixar CSV
        </button>
      </div>

      <div className="ms-card overflow-hidden">
        {list.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <ScrollText className="w-8 h-8 mx-auto text-[#8E8E93]" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-white">
              {logs.length ? 'Nada encontrado com esse filtro.' : 'Nenhuma ação registrada ainda.'}
            </p>
            <p className="mt-1 text-xs text-[#8E8E93]">
              Renovações, "entrar como", mudanças de acesso e publicações do site aparecem aqui.
            </p>
          </div>
        ) : (
          <ol className="divide-y divide-white/[0.05]">
            {list.map((e) => {
              const meta = ACTION_LABELS[e.action] || { label: e.action, tone: 'muted' };
              return (
                <li key={e.id} className="grid grid-cols-[96px_1fr] sm:grid-cols-[130px_180px_1fr] gap-x-4 gap-y-1 px-5 py-3.5 text-sm">
                  <time dateTime={e.at} className="text-xs text-[#8E8E93] num-tabular pt-0.5">
                    {fmtWhen(e.at)}
                  </time>
                  <span className="text-white font-medium truncate">{e.actor_name}</span>
                  <span className="col-span-2 sm:col-span-1 flex flex-wrap items-center gap-2 min-w-0">
                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${TONE[meta.tone]}`}>
                      {meta.label}
                    </span>
                    <span className="text-[#B8B8BE] truncate">{describeLog(e)}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      <p className="text-xs text-[#8E8E93]">Guarda as últimas 500 ações.</p>
    </div>
  );
}

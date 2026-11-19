// Funil de vendas: pedidos de demonstração → em teste → testou e não pagou → cliente pagante
import React, { useMemo, useState } from 'react';
import { MessageCircle, LogIn, Trash2, Filter } from 'lucide-react';
import StatusBadge from './components/StatusBadge';
import { buildWhatsAppUrl, diffDaysFromToday, formatBRL, formatDateBR, formatPhoneBR } from '../../utils/formatters';

const LEAD_STATUS = [
  { id: 'new', label: 'Novo', tone: '#CCFF00' },
  { id: 'contacted', label: 'Contatado', tone: '#3B82F6' },
  { id: 'trial', label: 'Em teste', tone: '#A855F7' },
  { id: 'won', label: 'Virou cliente', tone: '#22C55E' },
  { id: 'lost', label: 'Perdido', tone: '#8E8E93' },
];
const leadLabel = (id) => LEAD_STATUS.find((s) => s.id === id) || LEAD_STATUS[0];
const first = (name) => String(name || '').split(' ')[0] || '';

export function buildFunnel({ academies = [], invoices = [], leads = [] }) {
  const paidBy = new Set(invoices.filter((i) => i.status !== 'pending' && i.paid_at).map((i) => i.academy_id));
  const inTrial = [];
  const trialNoPay = [];
  const paying = [];
  academies.forEach((a) => {
    const days = diffDaysFromToday(a.due_date);
    if (a.status === 'trial') {
      if (days >= 0) inTrial.push({ ...a, days });
      else trialNoPay.push({ ...a, days, reason: 'Teste acabou' });
    } else if (a.status === 'suspended' && !paidBy.has(a.id)) {
      trialNoPay.push({ ...a, days, reason: 'Suspensa sem nenhum pagamento' });
    } else if (paidBy.has(a.id) && a.status !== 'suspended') {
      paying.push(a);
    }
  });
  const since30 = new Date(Date.now() - 30 * 86400000).toISOString();
  const openLeads = leads.filter((l) => l.status === 'new' || l.status === 'contacted');
  return {
    leads30: leads.filter((l) => String(l.created_at) >= since30).length,
    openLeads,
    inTrial: inTrial.sort((x, y) => x.days - y.days),
    trialNoPay: trialNoPay.sort((x, y) => y.days - x.days),
    paying,
    wonLeads: leads.filter((l) => l.status === 'won').length,
    totalLeads: leads.length,
  };
}

function Stage({ label, value, sub, width, tone }) {
  return (
    <li className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm text-[#B8B8BE]">{label}</span>
        <span className="font-display-heracles text-2xl text-white num-tabular leading-none">{value}</span>
      </div>
      <div className="h-2.5 rounded-full bg-white/[0.06] overflow-hidden">
        <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.max(width, value ? 4 : 0)}%`, background: tone }} />
      </div>
      {sub && <p className="text-[11px] text-[#8E8E93]">{sub}</p>}
    </li>
  );
}

export default function FunnelPage({ academies = [], invoices = [], leads = [], onUpdateLead, onDeleteLead, onOperate }) {
  const f = useMemo(() => buildFunnel({ academies, invoices, leads }), [academies, invoices, leads]);
  const [leadFilter, setLeadFilter] = useState('open');
  const top = Math.max(1, f.openLeads.length, f.inTrial.length, f.trialNoPay.length, f.paying.length);
  const shownLeads = leads
    .filter((l) => (leadFilter === 'open' ? l.status === 'new' || l.status === 'contacted' : leadFilter === 'all' ? true : l.status === leadFilter))
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));

  const trialMsg = (a, ended) =>
    ended
      ? `Oi ${first(a.owner_name)}! Aqui é do HERACLES. O teste da ${a.name} terminou e não queria que você perdesse o que já cadastrou. Posso te ajudar a continuar? Se for preço, a gente encontra um plano que caiba.`
      : `Oi ${first(a.owner_name)}! Aqui é do HERACLES. Como está o teste da ${a.name}? Faltam ${a.days} dias. Quer que eu te mostre em 10 minutos os avisos de vencimento e o PIX copia e cola?`;

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="ms-card p-5 xl:col-span-5 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#CCFF00]" aria-hidden="true" /> Funil de vendas
          </h2>
          <ul className="space-y-4">
            <Stage label="Pedidos em aberto" value={f.openLeads.length} width={(f.openLeads.length / top) * 100} tone="#CCFF00" sub={`${f.leads30} pedidos nos últimos 30 dias`} />
            <Stage label="Em teste agora" value={f.inTrial.length} width={(f.inTrial.length / top) * 100} tone="#A855F7" />
            <Stage label="Testaram e não pagaram" value={f.trialNoPay.length} width={(f.trialNoPay.length / top) * 100} tone="#F59E0B" sub="Teste acabou ou suspensa sem nenhuma fatura paga" />
            <Stage label="Clientes pagantes" value={f.paying.length} width={(f.paying.length / top) * 100} tone="#22C55E" />
          </ul>
          {f.totalLeads > 0 && (
            <p className="text-xs text-[#8E8E93] border-t border-white/[0.06] pt-3">
              Conversão de pedidos: <strong className="text-white num-tabular">{Math.round((f.wonLeads / f.totalLeads) * 100)}%</strong> ({f.wonLeads} de {f.totalLeads} viraram cliente).
            </p>
          )}
        </div>

        <div className="ms-card p-5 xl:col-span-7 space-y-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#F59E0B]" aria-hidden="true" /> Testaram e não pagaram
            <span className="text-[#8E8E93] font-semibold num-tabular">({f.trialNoPay.length})</span>
          </h2>
          {f.trialNoPay.length === 0 ? (
            <p className="text-xs text-[#8E8E93]">Ninguém nessa situação agora.</p>
          ) : (
            <ul className="space-y-2">
              {f.trialNoPay.map((a) => (
                <AcademyRow key={a.id} a={a} sub={`${a.reason} ${a.days < 0 ? `há ${Math.abs(a.days)} dias` : ''} (${formatDateBR(a.due_date)})`} wa={a.owner_phone ? buildWhatsAppUrl(a.owner_phone, trialMsg(a, true)) : null} onOperate={onOperate} />
              ))}
            </ul>
          )}

          <h2 className="text-base font-bold text-white flex items-center gap-2 pt-3">
            <span className="w-2 h-2 rounded-full bg-[#A855F7]" aria-hidden="true" /> Em teste agora
            <span className="text-[#8E8E93] font-semibold num-tabular">({f.inTrial.length})</span>
          </h2>
          {f.inTrial.length === 0 ? (
            <p className="text-xs text-[#8E8E93]">Nenhuma academia em teste.</p>
          ) : (
            <ul className="space-y-2">
              {f.inTrial.map((a) => (
                <AcademyRow key={a.id} a={a} sub={a.days === 0 ? 'Teste acaba hoje' : `Faltam ${a.days} dias de teste`} wa={a.owner_phone ? buildWhatsAppUrl(a.owner_phone, trialMsg(a, false)) : null} onOperate={onOperate} />
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="ms-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">Pedidos de demonstração</h2>
            <p className="text-xs text-[#8E8E93] mt-0.5">Chegam pelo botão "Agendar demonstração" do site.</p>
          </div>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filtrar pedidos">
            {[{ id: 'open', label: 'Em aberto' }, ...LEAD_STATUS.slice(2), { id: 'all', label: 'Todos' }].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={leadFilter === t.id}
                onClick={() => setLeadFilter(t.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${leadFilter === t.id ? 'bg-[#CCFF00] text-[#101010]' : 'text-[#8E8E93] hover:text-white hover:bg-white/5'}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {shownLeads.length === 0 ? (
          <p className="text-xs text-[#8E8E93] py-4 text-center">Nenhum pedido aqui.</p>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {shownLeads.map((l) => {
              const st = leadLabel(l.status);
              const wa = l.phone
                ? buildWhatsAppUrl(l.phone, `Oi ${first(l.name)}! Aqui é do HERACLES. Vi seu pedido de demonstração para a ${l.gym_name || 'sua academia'}. Qual o melhor horário para eu te mostrar o sistema em 10 minutos?`)
                : null;
              return (
                <li key={l.id} className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-white text-sm">{l.name}</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ background: `${st.tone}22`, color: st.tone }}>{st.label}</span>
                    </div>
                    <p className="text-xs text-[#8E8E93] mt-0.5">
                      {l.gym_name || 'Academia não informada'}
                      {l.city_state ? ` · ${l.city_state}` : ''}
                      {l.students_count ? ` · ${l.students_count} alunos` : ''}
                      {l.plan_interest && l.plan_interest !== 'Geral' ? ` · plano ${l.plan_interest}` : ''}
                    </p>
                    <p className="text-[11px] text-[#8E8E93] num-tabular">
                      {formatDateBR(l.created_at)} · {formatPhoneBR(l.phone)}
                      {l.lost_reason ? ` · ${l.lost_reason}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <label className="sr-only" htmlFor={`st-${l.id}`}>Situação de {l.name}</label>
                    <select
                      id={`st-${l.id}`}
                      value={l.status || 'new'}
                      onChange={(e) => {
                        const status = e.target.value;
                        const reason = status === 'lost' ? window.prompt('Por que foi perdido? (opcional)', l.lost_reason || '') : undefined;
                        onUpdateLead(l.id, reason === undefined || reason === null ? { status } : { status, lost_reason: reason });
                      }}
                      className="bg-[#101010] border border-white/10 rounded-xl px-2.5 h-9 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                    >
                      {LEAD_STATUS.map((s) => (
                        <option key={s.id} value={s.id}>{s.label}</option>
                      ))}
                    </select>
                    {wa && (
                      <a
                        href={wa}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => l.status === 'new' && onUpdateLead(l.id, { status: 'contacted' })}
                        className="ms-btn-ghost !h-9 !px-3 text-[#4ADE80]"
                      >
                        <MessageCircle className="w-4 h-4" aria-hidden="true" /> Chamar
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => window.confirm(`Apagar o pedido de ${l.name}?`) && onDeleteLead(l.id)}
                      className="ms-icon-btn !w-9 !h-9"
                      aria-label={`Apagar pedido de ${l.name}`}
                      title="Apagar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function AcademyRow({ a, sub, wa, onOperate }) {
  return (
    <li className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-white text-sm">{a.name}</span>
          <StatusBadge status={a.status} />
          {a.monthly_fee ? <span className="text-xs text-[#B8B8BE] num-tabular">{formatBRL(a.monthly_fee)}/mês</span> : null}
        </div>
        <p className="text-xs text-[#8E8E93] mt-0.5">
          {sub}
          {a.owner_name ? ` · ${a.owner_name}` : ''}
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {wa && (
          <a href={wa} target="_blank" rel="noreferrer" className="ms-btn-ghost !h-9 !px-3 text-[#4ADE80]">
            <MessageCircle className="w-4 h-4" aria-hidden="true" /> Chamar
          </a>
        )}
        <button type="button" onClick={() => onOperate(a.id)} className="ms-icon-btn !w-9 !h-9" aria-label={`Operar ${a.name}`} title="Operar">
          <LogIn className="w-4 h-4" />
        </button>
      </div>
    </li>
  );
}

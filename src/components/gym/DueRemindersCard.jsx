// Avisos de vencimento: alunos que vencem hoje ou nos próximos 3 dias.
// Cada aviso abre o WhatsApp com a mensagem pronta e o PIX copia e cola do valor da mensalidade.
// (Envio 100% automático exige a API oficial do WhatsApp e um servidor; aqui é 1 clique por aluno.)
import React, { useMemo, useState } from 'react';
import { BellRing, MessageCircle, Check, QrCode, Copy } from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { buildWhatsAppUrl, formatBRL, formatDateBR } from '../../utils/formatters';
import { studentPixCode } from '../../utils/pix';
import PixSettingsModal from './modals/PixSettingsModal';

const DAYS_AHEAD = 3;

export function buildDueReminderMessage(student, academy, pixCode) {
  const first = String(student.name || '').split(' ')[0];
  const d = student.sem?.daysUntilDue ?? 0;
  const when = d <= 0 ? 'vence *hoje*' : d === 1 ? 'vence *amanhã*' : `vence em *${formatDateBR(student.due_date)}*`;
  const lines = [
    `Oi ${first}! Aqui é da *${academy?.name || 'academia'}* 💪`,
    `Sua mensalidade (${student.plan_name || 'plano'}, ${formatBRL(student.plan_price || 0)}) ${when}.`,
  ];
  if (pixCode) {
    lines.push('', 'Para pagar, copie o código abaixo e cole no app do seu banco em *PIX copia e cola*:', '', pixCode);
  } else if (academy?.pix_key) {
    lines.push('', `PIX: *${academy.pix_key}*`);
  }
  lines.push('', 'Depois é só mandar o comprovante aqui. Bons treinos!');
  return lines.join('\n');
}

export default function DueRemindersCard({ students = [], academy, compact = false }) {
  const { session, markReminderSent, showToast } = useHeracles();
  const [showPix, setShowPix] = useState(false);
  const [showSent, setShowSent] = useState(false);
  const canEditPix = session?.role === 'gym_admin' || session?.role === 'super_admin';

  const due = useMemo(
    () =>
      students
        .filter((s) => s.sem && s.sem.daysUntilDue >= 0 && s.sem.daysUntilDue <= DAYS_AHEAD)
        .sort((a, b) => a.sem.daysUntilDue - b.sem.daysUntilDue),
    [students]
  );
  const sentFor = (s) => s.reminder_sent_for && s.reminder_sent_for === s.due_date;
  const pending = due.filter((s) => !sentFor(s));
  const list = showSent ? due : pending;

  const send = (s) => {
    const msg = buildDueReminderMessage(s, academy, studentPixCode(academy, s));
    window.open(buildWhatsAppUrl(s.phone, msg), '_blank', 'noopener');
    markReminderSent(s.id);
  };
  const copyPix = async (s) => {
    const code = studentPixCode(academy, s);
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      showToast(`PIX de ${s.name.split(' ')[0]} copiado.`);
    } catch {
      window.prompt('Copie o PIX:', code);
    }
  };

  return (
    <section aria-labelledby="due-title" className="rounded-3xl bg-[#161616] border border-white/[0.08] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BellRing className="w-4 h-4 text-[#F59E0B]" />
          <h2 id="due-title" className="text-sm font-extrabold text-white">
            Avisos de vencimento
          </h2>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#F59E0B]/15 text-[#F59E0B] num-tabular">
            {pending.length} {pending.length === 1 ? 'pendente' : 'pendentes'}
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          {due.length > pending.length && (
            <button type="button" onClick={() => setShowSent((v) => !v)} className="text-[var(--g-mut)] hover:text-white font-semibold">
              {showSent ? 'Esconder enviados' : `Ver enviados (${due.length - pending.length})`}
            </button>
          )}
          {canEditPix && (
            <button type="button" onClick={() => setShowPix(true)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white font-bold">
              <QrCode className="w-3.5 h-3.5" /> {academy?.pix_key ? 'Chave PIX' : 'Cadastrar PIX'}
            </button>
          )}
        </div>
      </div>

      {!academy?.pix_key && (
        <p className="text-[11px] text-[#F59E0B]">
          Sem chave PIX cadastrada: a mensagem vai sem o código de pagamento.
        </p>
      )}

      {list.length === 0 ? (
        <p className="text-xs text-[var(--g-mut)] py-2">
          {due.length ? 'Todos os avisos dos próximos 3 dias já foram enviados.' : 'Ninguém vence nos próximos 3 dias.'}
        </p>
      ) : (
        <ul className={`divide-y divide-white/[0.06] ${compact ? 'max-h-72 overflow-y-auto no-scrollbar' : ''}`}>
          {list.map((s) => {
            const d = s.sem.daysUntilDue;
            const sent = sentFor(s);
            return (
              <li key={s.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-bold text-white truncate">{s.name}</div>
                  <div className="text-[var(--g-mut)] num-tabular">
                    {d === 0 ? 'Vence hoje' : d === 1 ? 'Vence amanhã' : `Vence em ${d} dias`} · {formatBRL(s.plan_price || 0)}
                    {sent && ' · avisado'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {academy?.pix_key && (
                    <button type="button" onClick={() => copyPix(s)} aria-label={`Copiar PIX de ${s.name}`} title="Copiar PIX copia e cola" className="p-2 rounded-lg text-[var(--g-mut)] hover:text-white hover:bg-white/10">
                      <Copy className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => send(s)}
                    disabled={!s.phone}
                    title={s.phone ? 'Abrir WhatsApp com a mensagem pronta' : 'Aluno sem telefone'}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold disabled:opacity-40 ${sent ? 'bg-white/5 text-[var(--g-mut)] hover:text-white' : 'bg-[#22C55E]/15 text-[#22C55E] hover:bg-[#22C55E]/25'}`}
                  >
                    {sent ? <Check className="w-3.5 h-3.5" /> : <MessageCircle className="w-3.5 h-3.5" />}
                    {sent ? 'Reenviar' : 'Avisar'}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <PixSettingsModal isOpen={showPix} onClose={() => setShowPix(false)} academy={academy} />
    </section>
  );
}

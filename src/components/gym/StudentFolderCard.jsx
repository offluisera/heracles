// src/components/gym/StudentFolderCard.jsx
import React from 'react';
import { MessageCircle, Check, Dumbbell, AlertCircle, Clock } from 'lucide-react';
import StatusPill from './StatusPill';
import {
  formatBRL,
  formatDateBR,
  formatRelativeDays,
  buildWhatsAppUrl,
  buildStudentWhatsAppMessage,
} from '../../utils/formatters';

export default function StudentFolderCard({
  student,
  onSelect,
  onConfirmPix,
}) {
  const sem = student.sem || {};
  const isOverdue = sem.paymentStatus === 'overdue';
  const isExpiring = sem.paymentStatus === 'expiring';
  const isOk = sem.paymentStatus === 'ok';
  const isMissing = sem.isMissing10d;
  const isBlocked = sem.isWorkoutBlocked;

  // Cálculo da barra de progresso do ciclo (30 dias padrão)
  const durationDays = Number(student.plan_duration_days || 30);
  const daysLeft = Math.max(0, sem.daysUntilDue ?? 0);
  const cyclePercent = Math.min(
    100,
    Math.max(0, Math.round(((durationDays - daysLeft) / durationDays) * 100))
  );

  const relativeText = formatRelativeDays(sem.daysUntilDue);
  const waUrl = student.phone
    ? buildWhatsAppUrl(student.phone, buildStudentWhatsAppMessage(student))
    : null;

  return (
    <div
      data-in
      onClick={() => onSelect && onSelect(student)}
      className={`relative group rounded-[22px] p-4 sm:p-5 transition-all duration-200 border cursor-pointer ${
        isOverdue
          ? 'bg-[#2B2214]/60 border-[#F59E0B]/30 hover:border-[#F59E0B]/60'
          : 'bg-[#1F1F1F] border-white/[0.06] hover:border-white/15'
      }`}
    >
      {/* Aba de pasta no topo esquerdo */}
      <div
        className={`absolute -top-3 left-6 px-3 py-0.5 rounded-t-lg text-[10px] font-bold uppercase tracking-wider border-t border-x ${
          isOverdue
            ? 'bg-[#2B2214] text-[#F59E0B] border-[#F59E0B]/30'
            : 'bg-[#1F1F1F] text-[var(--g-mut)] border-white/[0.08]'
        }`}
      >
        {student.plan_name || 'Plano Padrão'}
      </div>

      <div className="flex items-start justify-between gap-3 mt-1 mb-2.5">
        <div>
          <h4 className="text-base font-bold text-white group-hover:text-[#CCFF00] transition-colors leading-snug">
            {student.name}
          </h4>
          <div className="text-xs text-[var(--g-mut)] mt-0.5 flex items-center gap-1.5 flex-wrap">
            <span>Vence {formatDateBR(student.due_date)}</span>
            <span>·</span>
            <span
              className={`font-semibold ${
                isOverdue
                  ? 'text-[#EF4444]'
                  : isExpiring
                  ? 'text-[#F59E0B]'
                  : 'text-white/80'
              }`}
            >
              {relativeText}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <StatusPill status={sem.paymentStatus || 'ok'} size="xs" />
        </div>
      </div>

      {/* Barra de progresso do ciclo */}
      <div className="space-y-1 mb-3">
        <div className="h-1.5 w-full bg-white/[0.06] rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              isOverdue
                ? 'bg-[#EF4444]'
                : isExpiring
                ? 'bg-[#F59E0B]'
                : 'bg-[#CCFF00]'
            }`}
            style={{ width: `${cyclePercent}%` }}
            data-progress
          />
        </div>
      </div>

      {/* Rodapé do cartão: Informações de Treino e Botões de Ação */}
      <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2 text-xs">
        <div>
          <div className="font-extrabold text-white num-tabular">
            {formatBRL(student.plan_price || 0)}
          </div>
          <div className="text-[11px] text-[var(--g-mut)] flex items-center gap-1 mt-0.5">
            <Clock className="w-3 h-3 text-[var(--g-mut)]" />
            <span>
              {sem.daysSinceWorkout === 999
                ? 'Sem treino recente'
                : `Treinou há ${sem.daysSinceWorkout}d`}
            </span>
          </div>
        </div>

        {/* Ações contextuais */}
        <div
          className="flex items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          {waUrl && !isOk && (
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="p-2 rounded-xl bg-white/[0.06] hover:bg-[#22C55E]/15 text-[var(--g-mut)] hover:text-[#22C55E] border border-white/[0.08] transition-colors"
              title="Cobrar via WhatsApp"
            >
              <MessageCircle className="w-3.5 h-3.5" />
            </a>
          )}

          {!isOk && onConfirmPix && (
            <button
              type="button"
              onClick={() => onConfirmPix(student.id)}
              className="px-2.5 py-1.5 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-[11px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1 transition-transform active:scale-95"
            >
              <Check className="w-3.5 h-3.5 stroke-[3]" />
              <span>PIX</span>
            </button>
          )}

          {isBlocked && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#EF4444]/20 text-[#EF4444] border border-[#EF4444]/30">
              Ficha Bloqueada
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

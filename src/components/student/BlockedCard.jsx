// src/components/student/BlockedCard.jsx
// Trava inteligente: mensalidade vencida bloqueia a ficha e mostra PIX
import React from 'react';
import { Lock, Copy, Check, MessageCircle } from 'lucide-react';
import StatusPill from '../gym/StatusPill';
import { formatBRL, formatDateBR, buildWhatsAppUrl } from '../../utils/formatters';

const BTN_PRIMARY =
  'rounded-2xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-transform active:scale-95 shadow-lg shadow-[#CCFF00]/15';
const BTN_SECONDARY =
  'rounded-2xl bg-[#1F1F1F] border border-white/10 hover:border-[#CCFF00]/40 text-white font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all active:scale-95';

export default function BlockedCard({ student, academy, sheet, copiedPix, onCopyPix }) {
  return (
    <div className="gym-card text-center space-y-5">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-[#EF4444]/15 border border-[#EF4444]/30 flex items-center justify-center text-[#EF4444]">
        <Lock className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <StatusPill
          status="overdue"
          label={`Mensalidade vencida em ${formatDateBR(student.due_date)}`}
          size="xs"
        />
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white pt-2">
          Renove para liberar sua ficha de treino
        </h2>
        <p className="text-xs text-[var(--g-mut)] leading-relaxed">
          {sheet?.title ? (
            <>
              Sua ficha <strong className="text-white">{sheet.title}</strong> e sua
              ofensiva de{' '}
            </>
          ) : (
            <>Sua ofensiva de </>
          )}
          <strong className="text-[#CCFF00]">🔥 {student.streak_count} treinos</strong> estão
          salvas. Realize o PIX abaixo para liberar o acesso imediatamente.
        </p>
      </div>

      <div className="p-4 rounded-2xl bg-[#101010] border border-white/10 text-left space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[var(--g-mut)] uppercase font-bold">Plano {student.plan_name}</span>
          <span className="num-tabular text-lg font-extrabold text-[#CCFF00]">
            {formatBRL(student.plan_price)}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-[var(--g-card)] border border-white/[0.06] flex items-center justify-between gap-2">
          <div className="truncate">
            <span className="block text-[10px] uppercase text-[var(--g-mut)]">
              Chave PIX da Unidade
            </span>
            <span className="num-tabular text-xs font-extrabold text-white">
              {academy?.pix_key}
            </span>
          </div>
          <button
            type="button"
            onClick={onCopyPix}
            className={`${BTN_PRIMARY} px-3 py-2 text-[11px] shrink-0`}
          >
            {copiedPix ? <Check className="w-4 h-4 stroke-[3]" /> : <Copy className="w-4 h-4" />}
            <span>{copiedPix ? 'Copiado' : 'Copiar PIX'}</span>
          </button>
        </div>
      </div>

      <a
        href={buildWhatsAppUrl(
          academy?.owner_phone,
          `Olá! Sou ${student.name} e acabei de realizar o PIX da minha mensalidade (${formatBRL(
            student.plan_price
          )}). Pode liberar minha ficha no app?`
        )}
        target="_blank"
        rel="noopener noreferrer"
        className={`${BTN_SECONDARY} w-full py-4 text-xs`}
      >
        <MessageCircle className="w-4 h-4" />
        <span>Enviar Comprovante na Recepção</span>
      </a>
    </div>
  );
}

// Indique um amigo: código do aluno + mensagem pronta no WhatsApp
import React from 'react';
import { Gift, Copy, MessageCircle } from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { referralCode } from '../../utils/growth';
import { formatBRL } from '../../utils/formatters';

export default function ReferralCard({ student, academy }) {
  const { showToast } = useHeracles();
  if (!academy || academy.referral_active === false) return null;
  const reward = Number(academy.referral_reward || 0);
  const friend = Number(academy.referral_friend_discount || 0);
  if (!reward && !friend) return null;
  const code = referralCode(student);
  const msg = `Bora treinar comigo na *${academy.name}*? Na matrícula, fala o código *${code}*${friend ? ` e ganha ${formatBRL(friend)} de desconto` : ''}. 💪`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      showToast('Código copiado.');
    } catch {
      window.prompt('Seu código:', code);
    }
  };

  return (
    <section className="gym-card space-y-3" aria-labelledby="ref-title">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl bg-[#CCFF00]/10 border border-[#CCFF00]/25 flex items-center justify-center text-[#CCFF00]">
          <Gift className="w-4 h-4" />
        </div>
        <div>
          <h2 id="ref-title" className="text-base font-extrabold tracking-tight text-white">Indique um amigo</h2>
          <p className="text-[11px] text-[var(--g-mut)]">
            {reward ? `Você ganha ${formatBRL(reward)} de desconto na próxima mensalidade` : 'Traga um amigo'}
            {friend ? ` e ele ganha ${formatBRL(friend)} na matrícula.` : '.'}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex-1 rounded-xl bg-[#101010] border border-dashed border-[#CCFF00]/40 px-3 py-2 font-mono text-lg font-extrabold tracking-widest text-[#CCFF00] text-center">{code}</div>
        <button type="button" onClick={copy} aria-label="Copiar código" className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white">
          <Copy className="w-4 h-4" />
        </button>
      </div>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(msg)}`}
        target="_blank"
        rel="noreferrer"
        className="w-full py-2.5 rounded-xl bg-[#22C55E]/15 hover:bg-[#22C55E]/25 text-[#22C55E] border border-[#22C55E]/30 text-xs font-bold inline-flex items-center justify-center gap-1.5"
      >
        <MessageCircle className="w-4 h-4" /> Mandar no WhatsApp
      </a>
      {(Number(student.referral_count || 0) > 0 || Number(student.next_discount || 0) > 0) && (
        <p className="text-[11px] text-[var(--g-mut)]">
          {Number(student.referral_count || 0)} {Number(student.referral_count) === 1 ? 'amigo indicado' : 'amigos indicados'}
          {Number(student.next_discount || 0) > 0 ? ` · ${formatBRL(student.next_discount)} de desconto na próxima mensalidade` : ''}
        </p>
      )}
    </section>
  );
}

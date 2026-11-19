import React from 'react';
import { KineticNumber } from '../../../components/ui/KineticComponents';
import { formatBRL } from '../../../utils/formatters';

// Cartão de número. isCurrency formata em R$ (antes o valor saía sem moeda).
export default function KpiCard({
  title,
  value,
  isCurrency = false,
  subtitle,
  highlightAccent = false,
  badge,
  badgeTone = 'muted',
  className = '',
  children,
}) {
  const tone =
    badgeTone === 'warn'
      ? 'bg-[#F59E0B]/10 text-[#FCD34D] border-[#F59E0B]/25'
      : badgeTone === 'ok'
      ? 'bg-[#22C55E]/10 text-[#4ADE80] border-[#22C55E]/25'
      : 'bg-white/[0.05] text-[#B8B8BE] border-white/10';

  return (
    <article className={`ms-card p-5 flex flex-col justify-between gap-3 min-h-[128px] ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#8E8E93]">{title}</span>
        {badge && <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${tone}`}>{badge}</span>}
      </div>

      <div
        className={`font-display-heracles text-3xl sm:text-4xl leading-none tracking-tight num-tabular ${
          highlightAccent ? 'text-[#CCFF00]' : 'text-white'
        }`}
      >
        {typeof value === 'number' ? (
          <KineticNumber value={value} formatter={isCurrency ? formatBRL : undefined} />
        ) : (
          value
        )}
      </div>

      {children}
      {subtitle && <div className="text-xs text-[#8E8E93] truncate">{subtitle}</div>}
    </article>
  );
}

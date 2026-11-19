// src/components/gym/KpiCard.jsx
import React from 'react';
import Sparkline from './Sparkline';

export default function KpiCard({
  icon: Icon,
  label,
  value,
  format = 'brl',
  sparklineData,
  sparklineColor = '#CCFF00',
  delta,
  deltaType = 'positive', // 'positive' | 'negative' | 'neutral'
  badge,
  onClick,
}) {
  const formattedFallback =
    format === 'brl'
      ? `R$ ${Math.round(Number(value || 0)).toLocaleString('pt-BR')}`
      : format === 'pct'
      ? `${Math.round(Number(value || 0))}%`
      : Math.round(Number(value || 0)).toLocaleString('pt-BR');

  return (
    <div
      onClick={onClick}
      data-in
      className={`gym-card flex flex-col justify-between transition-all duration-200 border border-white/[0.04] ${
        onClick ? 'cursor-pointer hover:border-white/10 hover:-translate-y-0.5' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5">
          {Icon && (
            <div className="w-9 h-9 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-[#CCFF00] shrink-0">
              <Icon className="w-4 h-4" />
            </div>
          )}
          <span className="text-xs font-semibold text-[var(--g-mut)] tracking-wide">
            {label}
          </span>
        </div>

        {delta && (
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              deltaType === 'positive'
                ? 'bg-[#22C55E]/15 text-[#22C55E]'
                : deltaType === 'negative'
                ? 'bg-[#EF4444]/15 text-[#EF4444]'
                : 'bg-white/10 text-white/80'
            }`}
          >
            {delta}
          </span>
        )}

        {badge && (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EF4444]/20 text-[#EF4444]">
            {badge}
          </span>
        )}
      </div>

      <div className="flex items-end justify-between gap-3 mt-1">
        <div>
          <span
            className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-white num-tabular"
            data-count={value}
            data-format={format}
          >
            {formattedFallback}
          </span>
        </div>

        {sparklineData && sparklineData.length >= 2 && (
          <Sparkline
            data={sparklineData}
            color={sparklineColor}
            width={84}
            height={30}
          />
        )}
      </div>
    </div>
  );
}

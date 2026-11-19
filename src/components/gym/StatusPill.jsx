// src/components/gym/StatusPill.jsx
import React from 'react';

const STATUS_CONFIG = {
  ok: {
    label: 'Em dia',
    bg: 'bg-[#22C55E]/10',
    text: 'text-[#22C55E]',
    dot: 'bg-[#22C55E]',
    border: 'border-[#22C55E]/25',
  },
  expiring: {
    label: 'Vencendo',
    bg: 'bg-[#F59E0B]/10',
    text: 'text-[#F59E0B]',
    dot: 'bg-[#F59E0B]',
    border: 'border-[#F59E0B]/25',
  },
  overdue: {
    label: 'Atrasado',
    bg: 'bg-[#EF4444]/10',
    text: 'text-[#EF4444]',
    dot: 'bg-[#EF4444]',
    border: 'border-[#EF4444]/25',
  },
  missing: {
    label: 'Sumido',
    bg: 'bg-white/10',
    text: 'text-[#A1A1A6]',
    dot: 'bg-[#A1A1A6]',
    border: 'border-white/15',
  },
  blocked: {
    label: 'Ficha Bloqueada',
    bg: 'bg-[#EF4444]/15',
    text: 'text-[#EF4444]',
    dot: 'bg-[#EF4444]',
    border: 'border-[#EF4444]/30',
  },
};

export default function StatusPill({ status = 'ok', label, size = 'sm' }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.ok;
  const displayLabel = label || cfg.label;

  const sizeClasses =
    size === 'xs'
      ? 'px-2 py-0.5 text-[10px]'
      : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold rounded-full border ${cfg.bg} ${cfg.text} ${cfg.border} ${sizeClasses} tracking-wide whitespace-nowrap`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      <span>{displayLabel}</span>
    </span>
  );
}

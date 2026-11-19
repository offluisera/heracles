import React from 'react';

const STATUS_CONFIG = {
  active: {
    label: 'Ativa',
    dotClass: 'bg-[#22C55E]',
    wrapperClass: 'bg-[#22C55E]/10 text-[#22C55E] border-[#22C55E]/30',
  },
  trial: {
    label: 'Trial',
    dotClass: 'bg-[#3B82F6]',
    wrapperClass: 'bg-[#3B82F6]/10 text-[#60A5FA] border-[#3B82F6]/30',
  },
  overdue: {
    label: 'Atrasada',
    dotClass: 'bg-[#F59E0B]',
    wrapperClass: 'bg-[#F59E0B]/10 text-[#FBBF24] border-[#F59E0B]/30',
  },
  suspended: {
    label: 'Suspensa',
    dotClass: 'bg-[#EF4444]',
    wrapperClass: 'bg-[#EF4444]/10 text-[#F87171] border-[#EF4444]/30',
  },
};

export default function StatusBadge({ status, className = '' }) {
  const config = STATUS_CONFIG[status] || {
    label: status || 'Desconhecido',
    dotClass: 'bg-white/40',
    wrapperClass: 'bg-white/5 text-white/70 border-white/10',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-semibold border ${config.wrapperClass} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dotClass}`} />
      <span>{config.label}</span>
    </span>
  );
}


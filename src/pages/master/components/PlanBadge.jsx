import React from 'react';
import { formatBRL } from '../../../utils/formatters';

const PLAN_LABELS = {
  spartan: 'Spartan',
  titan: 'Titan',
  olympus: 'Olympus',
};

export default function PlanBadge({ plan, fee, showFee = false, className = '' }) {
  const planKey = (plan || 'spartan').toLowerCase();
  const label = PLAN_LABELS[planKey] || planKey.toUpperCase();

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium bg-[#1F1F1F] text-white/90 border border-white/[0.08] ${className}`}
    >
      <span className="font-semibold text-white">{label}</span>
      {showFee && fee !== undefined && (
        <span className="text-[#8E8E93] text-[11px] num-tabular">
          · {formatBRL(fee)}
        </span>
      )}
    </span>
  );
}


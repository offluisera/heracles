// src/components/gym/DonutChart.jsx
import React from 'react';

export default function DonutChart({
  counts = { ok: 0, expiring: 0, overdue: 0 },
  size = 140,
  strokeWidth = 14,
}) {
  const total = (counts.ok || 0) + (counts.expiring || 0) + (counts.overdue || 0);
  const r = 42;
  const c = 2 * Math.PI * r; // ~263.89

  const safeTotal = total > 0 ? total : 1;
  const pOk = (counts.ok || 0) / safeTotal;
  const pExp = (counts.expiring || 0) / safeTotal;
  const pOver = (counts.overdue || 0) / safeTotal;

  const lenOk = pOk * c;
  const lenExp = pExp * c;
  const lenOver = pOver * c;

  // Offsets acumulados
  const offsetOk = 0;
  const offsetExp = -lenOk;
  const offsetOver = -(lenOk + lenExp);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6 justify-between">
      <div className="relative shrink-0 flex items-center justify-center" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox="0 0 100 100"
          className="transform -rotate-90 overflow-visible"
          role="img"
          aria-label={`Distribuição de situação de alunos: ${counts.ok} em dia, ${counts.expiring} vencendo, ${counts.overdue} atrasados`}
        >
          {/* Trilha de fundo */}
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={strokeWidth}
          />

          {/* Fatias animadas com semáforo */}
          {counts.ok > 0 && (
            <circle
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke="#22C55E"
              strokeWidth={strokeWidth}
              strokeDasharray={`${lenOk} ${c - lenOk}`}
              strokeDashoffset={offsetOk}
              strokeLinecap="round"
              data-donut
              data-circ={c.toFixed(1)}
            />
          )}

          {counts.expiring > 0 && (
            <circle
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke="#F59E0B"
              strokeWidth={strokeWidth}
              strokeDasharray={`${lenExp} ${c - lenExp}`}
              strokeDashoffset={offsetExp}
              strokeLinecap="round"
              data-donut
              data-circ={c.toFixed(1)}
            />
          )}

          {counts.overdue > 0 && (
            <circle
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke="#EF4444"
              strokeWidth={strokeWidth}
              strokeDasharray={`${lenOver} ${c - lenOver}`}
              strokeDashoffset={offsetOver}
              strokeLinecap="round"
              data-donut
              data-circ={c.toFixed(1)}
            />
          )}
        </svg>

        {/* Resumo no centro */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-extrabold text-white num-tabular" data-count={total} data-format="int">
            {total}
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--g-mut)]">
            Alunos
          </span>
        </div>
      </div>

      {/* Legenda Lateral */}
      <div className="space-y-2.5 w-full text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
            <span className="text-white font-medium">Em dia</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-white num-tabular">{counts.ok || 0}</span>
            <span className="text-[11px] text-[var(--g-mut)] w-9 text-right num-tabular">
              {Math.round(pOk * 100)}%
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
            <span className="text-white font-medium">Vencendo (3d)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-white num-tabular">{counts.expiring || 0}</span>
            <span className="text-[11px] text-[var(--g-mut)] w-9 text-right num-tabular">
              {Math.round(pExp * 100)}%
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" />
            <span className="text-white font-medium">Atrasados</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-white num-tabular">{counts.overdue || 0}</span>
            <span className="text-[11px] text-[var(--g-mut)] w-9 text-right num-tabular">
              {Math.round(pOver * 100)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

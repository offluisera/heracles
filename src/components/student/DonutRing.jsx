// src/components/student/DonutRing.jsx
// Gráfico de pizza (anel) neon com animação de preenchimento
import React, { useEffect, useState } from 'react';

export default function DonutRing({
  value = 0,
  total = 1,
  size = 148,
  stroke = 13,
  label,
  sublabel,
  ariaLabel,
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, total > 0 ? value / total : 0));
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(pct));
    return () => cancelAnimationFrame(id);
  }, [pct]);

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        role="img"
        aria-label={ariaLabel}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#CCFF00"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - shown)}
          style={{ transition: 'stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="num-tabular text-4xl font-extrabold tracking-tight text-white leading-none">
          {label}
        </span>
        {sublabel && (
          <span className="text-[11px] font-semibold text-[var(--g-mut)] mt-1">{sublabel}</span>
        )}
      </div>
    </div>
  );
}

// Gráfico de linha simples (SVG) para uma medida ao longo do tempo. Imprime em cor escura no PDF.
import React from 'react';

const W = 300;
const H = 110;
const PAD = { top: 12, right: 10, bottom: 18, left: 10 };
const shortDate = (iso) => {
  const [y, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}/${String(y).slice(2)}`;
};
const fmt = (v, unit) => `${Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}${unit ? ` ${unit}` : ''}`;

// points: [{ at: 'YYYY-MM-DD', value: number }] em ordem de data
export default function MetricLineChart({ title, unit = '', points = [], goodWhen = 'up' }) {
  const pts = points.filter((p) => Number.isFinite(Number(p.value)) && p.value !== null);
  if (pts.length === 0) return null;
  const first = pts[0];
  const last = pts[pts.length - 1];
  const delta = Number(last.value) - Number(first.value);
  const good = goodWhen === 'neutral' ? null : goodWhen === 'up' ? delta > 0 : delta < 0;
  const vals = pts.map((p) => Number(p.value));
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const span = Math.max(hi - lo, Math.abs(hi) * 0.05, 1);
  const yMin = lo - span * 0.2;
  const yMax = hi + span * 0.2;
  const t0 = Date.parse(first.at);
  const t1 = Date.parse(last.at);
  const x = (p, i) => PAD.left + (t1 > t0 ? (Date.parse(p.at) - t0) / (t1 - t0) : pts.length > 1 ? i / (pts.length - 1) : 0.5) * (W - PAD.left - PAD.right);
  const y = (v) => PAD.top + (1 - (Number(v) - yMin) / (yMax - yMin)) * (H - PAD.top - PAD.bottom);
  const coords = pts.map((p, i) => [x(p, i), y(p.value)]);
  const line = coords.map(([cx, cy], i) => `${i ? 'L' : 'M'}${cx.toFixed(1)},${cy.toFixed(1)}`).join(' ');

  return (
    <figure className="rp-card m-0 rounded-2xl bg-[#101010] border border-white/[0.06] p-3 space-y-1.5 break-inside-avoid">
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-bold text-white">{title}</span>
        <span className="text-[11px] num-tabular text-white">
          {fmt(last.value, unit)}
          {pts.length > 1 && (
            <span className={`ml-1.5 font-bold ${good === null ? 'text-[var(--g-mut)]' : good ? 'text-[#22C55E]' : delta === 0 ? 'text-[var(--g-mut)]' : 'text-[#EF4444]'}`}>
              {delta > 0 ? '+' : ''}
              {fmt(delta, unit)}
            </span>
          )}
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={`${title}: de ${fmt(first.value, unit)} para ${fmt(last.value, unit)}`}>
        <line x1={PAD.left} x2={W - PAD.right} y1={H - PAD.bottom} y2={H - PAD.bottom} className="chart-axis" stroke="rgba(255,255,255,0.12)" />
        {pts.length > 1 && <path d={line} fill="none" className="chart-line" stroke="#CCFF00" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
        {coords.map(([cx, cy], i) => (
          <g key={i}>
            <circle cx={cx} cy={cy} r={i === coords.length - 1 ? 3.5 : 2.5} className="chart-dot" fill="#CCFF00" />
            {(pts.length <= 6 || i === 0 || i === coords.length - 1) && (
              <text x={cx} y={cy - 6} textAnchor={i === 0 ? 'start' : i === coords.length - 1 ? 'end' : 'middle'} fontSize="8.5" className="chart-label" fill="rgba(255,255,255,0.75)">
                {Number(pts[i].value).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}
              </text>
            )}
          </g>
        ))}
        <text x={PAD.left} y={H - 4} fontSize="8.5" className="chart-label" fill="rgba(255,255,255,0.45)">{shortDate(first.at)}</text>
        {pts.length > 1 && <text x={W - PAD.right} y={H - 4} fontSize="8.5" textAnchor="end" className="chart-label" fill="rgba(255,255,255,0.45)">{shortDate(last.at)}</text>}
      </svg>
    </figure>
  );
}

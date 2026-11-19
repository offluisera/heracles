// src/components/gym/LineBarChart.jsx
import React, { useState } from 'react';
import { formatBRL } from '../../utils/formatters';

export default function LineBarChart({
  weeklyRevenue = [12000, 18500, 14200, 21000],
  weeklyExpenses = [4500, 3200, 6800, 3900],
  labels = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'],
}) {
  const [chartType, setChartType] = useState('line'); // 'line' | 'bar'
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const maxVal = Math.max(...weeklyRevenue, ...weeklyExpenses, 1000);
  const ceiling = Math.ceil(maxVal * 1.15); // headroom

  const width = 560;
  const height = 180;
  const paddingX = 40;
  const paddingY = 24;
  const plotWidth = width - paddingX * 2;
  const plotHeight = height - paddingY * 2;

  const getX = (idx) => paddingX + (idx / (labels.length - 1)) * plotWidth;
  const getY = (val) => height - paddingY - (val / ceiling) * plotHeight;

  // Pontos de Receita
  const revPoints = weeklyRevenue.map((v, i) => ({ x: getX(i), y: getY(v), val: v }));
  // Pontos de Despesa
  const expPoints = weeklyExpenses.map((v, i) => ({ x: getX(i), y: getY(v), val: v }));

  // Curvas Bézier cúbicas suaves
  const buildSmoothPath = (points) => {
    if (!points.length) return '';
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const midX = (p0.x + p1.x) / 2;
      const midY = (p0.y + p1.y) / 2;
      d += ` Q ${p0.x} ${p0.y}, ${midX} ${midY}`;
    }
    d += ` T ${points[points.length - 1].x} ${points[points.length - 1].y}`;
    return d;
  };

  const lineRevPath = buildSmoothPath(revPoints);
  const lineExpPath = buildSmoothPath(expPoints);

  // Área preenchida sob a linha de receita
  const areaRevPath = `${lineRevPath} L ${revPoints[revPoints.length - 1].x} ${height - paddingY} L ${revPoints[0].x} ${height - paddingY} Z`;

  return (
    <div className="space-y-3">
      {/* Cabeçalho do Gráfico com Toggle Linha/Barras */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#CCFF00]" />
            <span className="font-semibold text-white">Receita</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#A1A1A6]" />
            <span className="font-semibold text-[var(--g-mut)]">Despesas</span>
          </div>
        </div>

        {/* Toggle Linha / Barras */}
        <div className="flex items-center bg-[#101010] p-0.5 rounded-lg border border-white/[0.08] text-xs">
          <button
            type="button"
            onClick={() => setChartType('line')}
            className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
              chartType === 'line'
                ? 'bg-white/10 text-[#CCFF00]'
                : 'text-[var(--g-mut)] hover:text-white'
            }`}
          >
            Linha
          </button>
          <button
            type="button"
            onClick={() => setChartType('bar')}
            className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
              chartType === 'bar'
                ? 'bg-white/10 text-[#CCFF00]'
                : 'text-[var(--g-mut)] hover:text-white'
            }`}
          >
            Barras
          </button>
        </div>
      </div>

      {/* SVG Container responsivo */}
      <div className="relative w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label="Gráfico de fluxo semanal: Receita vs Despesas"
        >
          <defs>
            <linearGradient id="gymRevGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#CCFF00" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#CCFF00" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Linhas horizontais de grade */}
          {[0, 0.5, 1].map((pct, idx) => {
            const y = paddingY + pct * plotHeight;
            return (
              <line
                key={idx}
                x1={paddingX}
                y1={y}
                x2={width - paddingX}
                y2={y}
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray="4 4"
              />
            );
          })}

          {chartType === 'line' ? (
            <>
              {/* Área degradê */}
              <path d={areaRevPath} fill="url(#gymRevGrad)" data-area />

              {/* Linha de despesas (Aço) */}
              <path
                d={lineExpPath}
                fill="none"
                stroke="#A1A1A6"
                strokeWidth={2}
                strokeDasharray="3 3"
                data-draw
              />

              {/* Linha de receita (Neon) */}
              <path
                d={lineRevPath}
                fill="none"
                stroke="#CCFF00"
                strokeWidth={2.5}
                strokeLinecap="round"
                data-draw
              />

              {/* Pontos interativos de receita */}
              {revPoints.map((p, idx) => (
                <circle
                  key={idx}
                  cx={p.x}
                  cy={p.y}
                  r={hoveredIndex === idx ? 6 : 4}
                  fill="#101010"
                  stroke="#CCFF00"
                  strokeWidth={2}
                  className="cursor-pointer transition-all duration-150"
                  tabIndex={0}
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  onFocus={() => setHoveredIndex(idx)}
                  onBlur={() => setHoveredIndex(null)}
                  data-point
                />
              ))}
            </>
          ) : (
            // Modo Barras
            <g>
              {labels.map((_, idx) => {
                const groupWidth = 44;
                const barWidth = 14;
                const center = getX(idx);
                const xRev = center - barWidth - 2;
                const xExp = center + 2;

                const hRev = ((weeklyRevenue[idx] || 0) / ceiling) * plotHeight;
                const hExp = ((weeklyExpenses[idx] || 0) / ceiling) * plotHeight;

                const yRev = height - paddingY - hRev;
                const yExp = height - paddingY - hExp;

                return (
                  <g
                    key={idx}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                  >
                    {/* Barra de Receita */}
                    <rect
                      x={xRev}
                      y={yRev}
                      width={barWidth}
                      height={Math.max(4, hRev)}
                      rx={7}
                      fill="#CCFF00"
                      data-bar
                    />
                    {/* Barra de Despesa */}
                    <rect
                      x={xExp}
                      y={yExp}
                      width={barWidth}
                      height={Math.max(4, hExp)}
                      rx={7}
                      fill="#A1A1A6"
                      data-bar
                    />
                  </g>
                );
              })}
            </g>
          )}

          {/* Rótulos das semanas no eixo X */}
          {labels.map((label, idx) => (
            <text
              key={idx}
              x={getX(idx)}
              y={height - 6}
              textAnchor="middle"
              className="text-[11px] font-semibold fill-[var(--g-mut)]"
            >
              {label}
            </text>
          ))}
        </svg>

        {/* Tooltip Dinâmico ao interagir */}
        {hoveredIndex !== null && (
          <div
            className="absolute -top-1 bg-[#101010] border border-white/20 p-2 rounded-xl shadow-2xl text-xs pointer-events-none transform -translate-x-1/2 -translate-y-full z-20"
            style={{ left: `${(getX(hoveredIndex) / width) * 100}%` }}
          >
            <div className="font-bold text-white mb-1">{labels[hoveredIndex]}</div>
            <div className="flex items-center gap-2 text-[#CCFF00]">
              <span>Receita:</span>
              <span className="font-extrabold num-tabular">
                {formatBRL(weeklyRevenue[hoveredIndex] || 0)}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[var(--g-mut)]">
              <span>Despesas:</span>
              <span className="font-semibold num-tabular">
                {formatBRL(weeklyExpenses[hoveredIndex] || 0)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

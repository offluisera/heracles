// src/components/gym/Sparkline.jsx
import React from 'react';

export default function Sparkline({
  data = [10, 20, 15, 30, 25, 40],
  color = '#CCFF00',
  width = 90,
  height = 32,
  strokeWidth = 2,
}) {
  if (!data || data.length < 2) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const padding = 4;
  const drawHeight = height - padding * 2;
  const drawWidth = width - padding * 2;

  const points = data.map((val, idx) => {
    const x = padding + (idx / (data.length - 1)) * drawWidth;
    const y = height - padding - ((val - min) / range) * drawHeight;
    return { x, y };
  });

  // Gera curva Bézier suave conectando pontos médios
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    const midY = (p0.y + p1.y) / 2;
    d += ` Q ${p0.x} ${p0.y}, ${midX} ${midY}`;
  }
  d += ` T ${points[points.length - 1].x} ${points[points.length - 1].y}`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="overflow-visible shrink-0"
      aria-hidden="true"
    >
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        data-draw
      />
    </svg>
  );
}

// Evolução de carga por exercício: usa a carga gravada em cada treino concluído (log.loads)
import React, { useMemo, useState } from 'react';
import { TrendingUp, ChevronDown } from 'lucide-react';
import { MONTHS_SHORT } from '../../utils/workoutInsights';

const W = 320;
const H = 132;
const PAD = { top: 12, right: 10, bottom: 18, left: 10 };
const fmtKg = (v) => `${Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg`;
const shortDate = (iso) => {
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, '0')} ${MONTHS_SHORT[d.getMonth()]}`;
};

export function buildLoadSeries(logs) {
  const map = new Map();
  [...logs]
    .sort((a, b) => String(a.completed_at).localeCompare(String(b.completed_at)))
    .forEach((log) => {
      (log.loads || []).forEach((l) => {
        const name = String(l.exercise_name || '').trim();
        const kg = Number(l.weight_kg);
        if (!name || !(kg > 0)) return;
        if (!map.has(name)) map.set(name, []);
        map.get(name).push({ at: log.completed_at, kg });
      });
    });
  return [...map.entries()]
    .map(([name, points]) => ({ name, points }))
    .sort((a, b) => b.points.length - a.points.length || a.name.localeCompare(b.name));
}

export default function LoadProgressCard({ logs }) {
  const series = useMemo(() => buildLoadSeries(logs), [logs]);
  const [picked, setPicked] = useState('');
  const current = series.find((s) => s.name === picked) || series[0];

  if (!current) {
    return (
      <section className="gym-card space-y-1.5" aria-label="Evolução de carga">
        <h2 className="text-sm font-extrabold text-white inline-flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[#CCFF00]" /> Evolução de carga
        </h2>
        <p className="text-xs text-[var(--g-mut)]">
          Conclua treinos com a carga anotada em cada exercício para ver sua evolução aqui.
        </p>
      </section>
    );
  }

  const pts = current.points;
  const first = pts[0];
  const last = pts[pts.length - 1];
  const best = Math.max(...pts.map((p) => p.kg));
  const delta = last.kg - first.kg;
  const pct = first.kg ? Math.round((delta / first.kg) * 100) : 0;

  const t0 = new Date(first.at).getTime();
  const t1 = new Date(last.at).getTime();
  const lo = Math.min(...pts.map((p) => p.kg));
  const span = Math.max(best - lo, best * 0.1, 1);
  const yMin = lo - span * 0.15;
  const yMax = best + span * 0.15;
  const x = (p, i) =>
    PAD.left + (t1 > t0 ? (new Date(p.at).getTime() - t0) / (t1 - t0) : pts.length > 1 ? i / (pts.length - 1) : 0.5) * (W - PAD.left - PAD.right);
  const y = (kg) => PAD.top + (1 - (kg - yMin) / (yMax - yMin)) * (H - PAD.top - PAD.bottom);
  const coords = pts.map((p, i) => [x(p, i), y(p.kg)]);
  const line = coords.map(([cx, cy], i) => `${i ? 'L' : 'M'}${cx.toFixed(1)},${cy.toFixed(1)}`).join(' ');
  const area = `${line} L${coords[coords.length - 1][0].toFixed(1)},${H - PAD.bottom} L${coords[0][0].toFixed(1)},${H - PAD.bottom} Z`;

  return (
    <section className="gym-card space-y-3" aria-label="Evolução de carga">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-extrabold text-white inline-flex items-center gap-2 shrink-0">
          <TrendingUp className="w-4 h-4 text-[#CCFF00]" /> Evolução de carga
        </h2>
        <div className="relative min-w-0">
          <select
            value={current.name}
            onChange={(e) => setPicked(e.target.value)}
            aria-label="Escolher exercício"
            className="appearance-none max-w-[190px] sm:max-w-[260px] truncate bg-[#101010] border border-white/10 rounded-xl pl-3 pr-7 py-1.5 text-[11px] font-bold text-white focus:outline-none focus:border-[#CCFF00]"
          >
            {series.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 text-[var(--g-mut)] pointer-events-none" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          ['Atual', fmtKg(last.kg), 'text-white'],
          ['Recorde', fmtKg(best), 'text-[#CCFF00]'],
          [
            'Desde o início',
            pts.length > 1 ? `${delta >= 0 ? '+' : ''}${fmtKg(delta)}` : '—',
            delta > 0 ? 'text-[#22C55E]' : delta < 0 ? 'text-[#EF4444]' : 'text-white',
          ],
        ].map(([label, value, tone]) => (
          <div key={label} className="rounded-xl bg-[#101010] border border-white/[0.06] p-2">
            <div className="text-[10px] text-[var(--g-mut)]">{label}</div>
            <div className={`num-tabular text-sm font-extrabold ${tone}`}>{value}</div>
          </div>
        ))}
      </div>

      <figure className="m-0">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={`Carga de ${current.name}: de ${fmtKg(first.kg)} para ${fmtKg(last.kg)} em ${pts.length} treinos`}>
          <defs>
            <linearGradient id="loadFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#CCFF00" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#CCFF00" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={f} x1={PAD.left} x2={W - PAD.right} y1={PAD.top + f * (H - PAD.top - PAD.bottom)} y2={PAD.top + f * (H - PAD.top - PAD.bottom)} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          ))}
          <line x1={PAD.left} x2={W - PAD.right} y1={H - PAD.bottom} y2={H - PAD.bottom} stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
          {pts.length > 1 && <path d={area} fill="url(#loadFill)" />}
          {pts.length > 1 && <path d={line} fill="none" stroke="#CCFF00" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
          {coords.map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r={i === coords.length - 1 ? 3.5 : 2} fill={i === coords.length - 1 ? '#CCFF00' : '#101010'} stroke="#CCFF00" strokeWidth="1.5">
              <title>{`${shortDate(pts[i].at)}: ${fmtKg(pts[i].kg)}`}</title>
            </circle>
          ))}
          <text x={PAD.left} y={H - 4} fill="rgba(255,255,255,0.45)" fontSize="9">{shortDate(first.at)}</text>
          <text x={W - PAD.right} y={H - 4} fill="rgba(255,255,255,0.45)" fontSize="9" textAnchor="end">{shortDate(last.at)}</text>
        </svg>
        <figcaption className="text-[10px] text-[var(--g-mut)] mt-1">
          {pts.length} {pts.length === 1 ? 'treino registrado' : 'treinos registrados'}
          {pts.length > 1 && pct !== 0 ? ` · ${pct > 0 ? '+' : ''}${pct}% de carga` : ''}. A carga é a anotada na ficha ao concluir o treino.
        </figcaption>
      </figure>
    </section>
  );
}

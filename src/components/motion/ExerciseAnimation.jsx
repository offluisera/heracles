// HERACLES Motion: animação própria do exercício (preto e branco, 60 fps, sem GIF).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, Gauge } from 'lucide-react';
import { FLOOR, VIEW, sample, solve, cycleLength, dir } from '../../lib/motion/engine';
import { motionFor } from '../../lib/motion/match';
import { PATTERNS, DEFAULT_CUES } from '../../lib/motion/patterns';

const WHITE = '#F5F5F5';
const FAR = '#5A5A5A';
const EQ = '#BDBDBD';

const lockOf = (pattern, pose) => (pattern.lockFn ? pattern.lockFn(pose) : pattern.lock);

function Limb({ a, b, w, c = WHITE }) {
  return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeWidth={w} strokeLinecap="round" />;
}

// ---------- equipamentos ----------
function Equip({ e, J }) {
  const at = (k) => J[k] || J.hand;
  switch (e.type) {
    case 'barbell': {
      const p = at(e.at);
      const x = p[0] + (e.dx || 0);
      const y = p[1] + (e.dy || 0);
      const r = e.small ? 6 : 11;
      return (
        <g>
          <circle cx={x} cy={y} r={r} fill="#0A0A0A" stroke={WHITE} strokeWidth="2.6" />
          <circle cx={x} cy={y} r={r - 4} fill="none" stroke={EQ} strokeWidth="1" opacity="0.6" />
          <circle cx={x} cy={y} r="2.2" fill={WHITE} />
        </g>
      );
    }
    case 'dumbbell':
    case 'kettlebell': {
      const p = at(e.at);
      const grow = e.grow ? 1 + (1 - (J.pose.uArmS ?? 1)) * 0.9 : 1;
      const r = (e.type === 'kettlebell' ? 7 : 5) * (e.size || 1) * (e.small ? 0.8 : 1) * grow;
      return e.type === 'kettlebell' ? (
        <g>
          <circle cx={p[0]} cy={p[1] + r * 0.9} r={r} fill={WHITE} />
          <circle cx={p[0]} cy={p[1] + 1} r={r * 0.45} fill="none" stroke={WHITE} strokeWidth="2" />
        </g>
      ) : (
        <g>
          <rect x={p[0] - r} y={p[1] - r} width={r * 2} height={r * 2} rx={r * 0.35} fill={WHITE} />
          <rect x={p[0] - r * 0.55} y={p[1] - r * 0.55} width={r * 1.1} height={r * 1.1} rx={r * 0.2} fill="#0A0A0A" opacity="0.35" />
        </g>
      );
    }
    case 'ball':
      return <circle cx={at(e.at)[0]} cy={at(e.at)[1] - 2} r="9" fill={WHITE} />;
    case 'wheel': {
      const p = at(e.at);
      return <circle cx={p[0]} cy={FLOOR - 7} r="7" fill="none" stroke={WHITE} strokeWidth="3" />;
    }
    case 'handle': {
      const p = at(e.at);
      return <line x1={p[0]} y1={p[1] - 7} x2={p[0]} y2={p[1] + 7} stroke={EQ} strokeWidth="3" strokeLinecap="round" />;
    }
    case 'cable': {
      const p = at(e.at);
      return (
        <g>
          <line x1={e.from[0]} y1={e.from[1]} x2={p[0]} y2={p[1]} stroke={EQ} strokeWidth="1.2" strokeDasharray={e.side ? '2 3' : undefined} opacity="0.8" />
          <circle cx={e.from[0]} cy={e.from[1]} r="4.5" fill="#0A0A0A" stroke={EQ} strokeWidth="1.6" />
        </g>
      );
    }
    case 'bench': {
      // acompanha o tronco (reto, inclinado ou declinado)
      const back = dir(J.pose.torso + 90);
      const t = dir(J.pose.torso);
      const off = 8;
      const s = [J.shoulder[0] + t[0] * 8 + back[0] * off, J.shoulder[1] + t[1] * 8 + back[1] * off];
      const h = [J.hip[0] - t[0] * 22 + back[0] * off, J.hip[1] - t[1] * 22 + back[1] * off];
      const legX = [Math.min(s[0], h[0]) + 8, Math.max(s[0], h[0]) - 8];
      const yAt = (x) => s[1] + ((h[1] - s[1]) * (x - s[0])) / ((h[0] - s[0]) || 1);
      return (
        <g stroke={EQ} strokeLinecap="round">
          <line x1={s[0]} y1={s[1]} x2={h[0]} y2={h[1]} strokeWidth="6" />
          {legX.map((x) => <line key={x} x1={x} y1={yAt(x) + 3} x2={x} y2={FLOOR} strokeWidth="2.5" />)}
        </g>
      );
    }
    case 'seat': {
      const y = e.y;
      return (
        <g stroke={EQ} strokeLinecap="round">
          <line x1={e.x1} y1={y} x2={e.x2} y2={y} strokeWidth="6" />
          <line x1={(e.x1 + e.x2) / 2} y1={y + 3} x2={(e.x1 + e.x2) / 2} y2={FLOOR} strokeWidth="3" />
          {e.back && !e.recline && <line x1={e.x1} y1={y} x2={e.x1 - 4} y2={y - 52} strokeWidth="5" />}
          {e.recline && <line x1={e.x1 + 10} y1={y} x2={e.x1 - 26} y2={y - 46} strokeWidth="5" />}
        </g>
      );
    }
    case 'pad': {
      const p = at(e.at);
      const w = e.w || 12;
      return <rect x={p[0] - w / 2} y={p[1] - 5 + (e.dy || 0)} width={w} height="10" rx="4" fill={EQ} />;
    }
    case 'platform': {
      const p = J.toe;
      const n = dir(J.pose.foot);
      const perp = [-n[1], n[0]];
      return <line x1={p[0] - perp[0] * 16 + n[0] * 3} y1={p[1] - perp[1] * 16 + n[1] * 3} x2={p[0] + perp[0] * 16 + n[0] * 3} y2={p[1] + perp[1] * 16 + n[1] * 3} stroke={EQ} strokeWidth="5" strokeLinecap="round" />;
    }
    case 'bar':
      return (
        <g>
          <line x1={e.x1 ?? 54} y1={e.y} x2={e.x2 ?? 154} y2={e.y} stroke={EQ} strokeWidth="4" strokeLinecap="round" />
          {e.x1 === undefined && <line x1="54" y1="0" x2="54" y2={e.y} stroke={EQ} strokeWidth="2" opacity="0.5" />}
          {e.x1 !== undefined && <line x1={e.x2} y1={e.y} x2={e.x2} y2={FLOOR} stroke={EQ} strokeWidth="2.5" />}
        </g>
      );
    case 'parallel':
      return (
        <g stroke={EQ} strokeLinecap="round">
          <line x1="80" y1={e.y} x2="130" y2={e.y} strokeWidth="5" />
          <line x1="86" y1={e.y} x2="86" y2={FLOOR} strokeWidth="2.5" />
          <line x1="124" y1={e.y} x2="124" y2={FLOOR} strokeWidth="2.5" />
        </g>
      );
    case 'wall':
      return <line x1={e.x} y1="20" x2={e.x} y2={FLOOR} stroke={EQ} strokeWidth="3" opacity="0.7" />;
    case 'box':
      return <rect x={e.x} y={FLOOR - e.h} width={e.w} height={e.h} rx="2" fill="none" stroke={EQ} strokeWidth="2.5" />;
    case 'treadmill':
      return (
        <g stroke={EQ} strokeLinecap="round" fill="none">
          <rect x="34" y={FLOOR - 4} width="126" height="8" rx="4" strokeWidth="2.5" />
          <line x1="152" y1={FLOOR - 4} x2="160" y2={FLOOR - 74} strokeWidth="3" />
          <line x1="160" y1={FLOOR - 74} x2="146" y2={FLOOR - 74} strokeWidth="4" />
        </g>
      );
    case 'bike': {
      const [hx, hy] = e.hip;
      return (
        <g stroke={EQ} strokeLinecap="round" fill="none">
          <line x1={hx - 10} y1={hy + 4} x2={hx + 8} y2={hy + 4} strokeWidth="5" />
          <line x1={hx} y1={hy + 6} x2={hx + 16} y2={hy + 54} strokeWidth="3" />
          <circle cx={hx + 16} cy={hy + 54} r="15" strokeWidth="1.5" opacity="0.5" />
          <line x1={hx + 16} y1={hy + 54} x2={hx + 56} y2={hy - 10} strokeWidth="3" />
          <line x1={hx + 50} y1={hy - 10} x2={hx + 62} y2={hy - 10} strokeWidth="4" />
          <line x1={hx - 14} y1={FLOOR} x2={hx + 64} y2={FLOOR} strokeWidth="4" />
        </g>
      );
    }
    case 'rail':
      return <line x1="60" y1={FLOOR - 6} x2="176" y2={FLOOR - 6} stroke={EQ} strokeWidth="4" strokeLinecap="round" />;
    case 'rope':
      return <ellipse cx={J.hip[0]} cy={(J.hand[1] + FLOOR) / 2 - 10} rx="16" ry={(FLOOR - J.hand[1]) / 2 + 14} fill="none" stroke={EQ} strokeWidth="1.2" opacity="0.6" />;
    case 'rope_anchor':
      return <path d={`M${J.hand[0]} ${J.hand[1]} Q ${(J.hand[0] + e.from[0]) / 2} ${J.hand[1] + 30} ${e.from[0]} ${e.from[1]}`} fill="none" stroke={EQ} strokeWidth="2.5" />;
    case 'sled': {
      const p = at(e.at);
      return <rect x={p[0] + 2} y={p[1] - 6} width="26" height={FLOOR - p[1] + 6} rx="2" fill="none" stroke={EQ} strokeWidth="2.5" />;
    }
    default:
      return null;
  }
}

function Figure({ J }) {
  return (
    <g>
      {/* lado de trás (cinza) */}
      <Limb a={J.hip} b={J.kneeF} w={12} c={FAR} />
      <Limb a={J.kneeF} b={J.ankleF} w={10} c={FAR} />
      <Limb a={J.ankleF} b={J.toeF} w={6} c={FAR} />
      <Limb a={J.shoulder} b={J.elbowF} w={9} c={FAR} />
      <Limb a={J.elbowF} b={J.handF} w={8} c={FAR} />
      {/* tronco e cabeça */}
      <Limb a={J.hip} b={J.shoulder} w={17} />
      <Limb a={J.shoulder} b={J.neck} w={8} />
      <circle cx={J.head[0]} cy={J.head[1]} r="9.5" fill={WHITE} />
      {/* lado da frente (branco) */}
      <Limb a={J.hip} b={J.knee} w={13} />
      <Limb a={J.knee} b={J.ankle} w={10.5} />
      <Limb a={J.ankle} b={J.toe} w={6.5} />
      <Limb a={J.shoulder} b={J.elbow} w={9.5} />
      <Limb a={J.elbow} b={J.hand} w={8} />
      <circle cx={J.hand[0]} cy={J.hand[1]} r="3.6" fill={WHITE} />
    </g>
  );
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function ExerciseAnimation({ name, muscleGroup, className = '', compact = false, showCues = !compact, forcePattern, freezeAt, autoPlay = true }) {
  const { id, pattern, cues } = useMemo(
    () => (forcePattern && PATTERNS[forcePattern] ? { id: forcePattern, pattern: PATTERNS[forcePattern], cues: PATTERNS[forcePattern].cues || DEFAULT_CUES } : motionFor(name, muscleGroup)),
    [name, muscleGroup, forcePattern]
  );
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(() => autoPlay && !reducedMotion());
  // miniaturas: só anima quando pedirem (ex.: mouse em cima), para não rodar centenas de uma vez
  useEffect(() => {
    setPlaying(autoPlay && !reducedMotion());
  }, [autoPlay]);
  const [speed, setSpeed] = useState(1);
  const last = useRef(null);

  useEffect(() => {
    setTime(0);
  }, [id]);

  useEffect(() => {
    if (!playing) {
      last.current = null;
      return undefined;
    }
    let raf = 0;
    const tick = (now) => {
      if (last.current !== null) setTime((t) => t + ((now - last.current) / 1000) * speed);
      last.current = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed]);

  // trajetória do ponto que mais se mexe (traço fino)
  const tracePath = useMemo(() => {
    if (!pattern.trace) return '';
    const len = cycleLength(pattern);
    const pts = Array.from({ length: 48 }, (_, i) => {
      const s = sample(pattern, (i / 47) * len);
      return solve(s.pose, lockOf(pattern, s.pose))[pattern.trace];
    }).filter(Boolean);
    return pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  }, [pattern]);

  const frozen = freezeAt !== undefined && freezeAt !== null;
  const s = sample(pattern, frozen ? cycleLength(pattern) * freezeAt : playing ? time : cycleLength(pattern) * 0.2);
  const J = solve(s.pose, lockOf(pattern, s.pose));
  const equip = pattern.equip || [];
  const behind = equip.filter((e) => ['bench', 'seat', 'bar', 'parallel', 'wall', 'box', 'treadmill', 'bike', 'rail', 'rope', 'sled'].includes(e.type));
  const front = equip.filter((e) => !behind.includes(e));
  const label = pattern.labels?.[s.seg] || '';
  const isCycle = (pattern.frames?.length || 2) > 2 && !pattern.holds;

  return (
    <figure className={`m-0 relative overflow-hidden rounded-[20px] bg-[#0A0A0A] border border-white/[0.08] ${className}`}>
      <div className="relative">
      <svg viewBox={`0 0 ${VIEW} ${VIEW}`} className="w-full h-auto block" role="img" aria-label={`Animação do exercício ${name}`}>
        <defs>
          <radialGradient id="mo-glow" cx="50%" cy="55%" r="60%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.07" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width={VIEW} height={VIEW} fill="url(#mo-glow)" />
        {/* chão */}
        <line x1="10" y1={FLOOR} x2={VIEW - 10} y2={FLOOR} stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="1" />
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1={20 + i * 20} y1={FLOOR + 4} x2={20 + i * 20} y2={FLOOR + 7} stroke="#FFFFFF" strokeOpacity="0.1" />
        ))}
        <ellipse cx={J.hip[0]} cy={FLOOR + 1} rx="34" ry="3" fill="#FFFFFF" opacity="0.05" />
        {tracePath && <path d={tracePath} fill="none" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="1.2" strokeDasharray="1.5 3" />}
        {behind.map((e, i) => <Equip key={`b${i}`} e={e} J={J} />)}
        <Figure J={J} />
        {front.map((e, i) => <Equip key={`f${i}`} e={e} J={J} />)}
      </svg>

      {!compact && (
        <figcaption className="absolute inset-x-0 top-0 p-3 flex items-start justify-between pointer-events-none">
          <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-white/90">{label}</span>
          {!isCycle && <span className="text-[10px] font-bold text-white/50 num-tabular">rep {(s.rep % 99) + 1}</span>}
        </figcaption>
      )}

      {!compact && (
        <div className="absolute bottom-2 right-2 flex gap-1.5">
          <button type="button" onClick={() => setSpeed((v) => (v === 1 ? 0.5 : 1))} aria-label={speed === 1 ? 'Câmera lenta' : 'Velocidade normal'} className="px-2 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[10px] font-bold inline-flex items-center gap-1">
            <Gauge className="w-3.5 h-3.5" /> {speed === 1 ? '1x' : '0,5x'}
          </button>
          <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pausar' : 'Reproduzir'} className="w-8 h-8 rounded-xl bg-white text-black grid place-items-center">
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
        </div>
      )}

      </div>

      {showCues && (
        <ol className="px-3.5 pb-3 pt-1 space-y-1">
          {cues.map((c, i) => (
            <li key={i} className="flex gap-2 text-[11px] text-white/75 leading-snug">
              <span className="w-4 h-4 shrink-0 rounded-full bg-white text-black text-[9px] font-black grid place-items-center">{i + 1}</span>
              {c}
            </li>
          ))}
        </ol>
      )}
    </figure>
  );
}

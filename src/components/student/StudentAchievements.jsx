// App do aluno: conquistas (nível, meta do mês, medalhas) e ranking de frequência do mês
import React, { useState } from 'react';
import { Trophy, Flame, Target, Crown, EyeOff, Users } from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { CATEGORIES, TIERS } from '../../lib/achievements';
import { MONTHS_PT } from '../../utils/workoutInsights';
import BadgeMedal from './BadgeMedal';

const GOALS = [8, 12, 16, 20];

function Ring({ value, goal, size = 92 }) {
  const r = size / 2 - 6;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, value / Math.max(1, goal));
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#FFFFFF" strokeOpacity="0.08" strokeWidth="8" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#CCFF00" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${c * pct} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </svg>
  );
}

export default function StudentAchievements({ student, data }) {
  const { session, setMonthGoal, setRankingOptIn } = useHeracles();
  const [cat, setCat] = useState('all');
  const [busy, setBusy] = useState(false);
  const isStudent = session?.role === 'student';
  if (!data) return null;
  const { stats, badges, level, unlocked, total, nextUp, ranking } = data;
  const monthName = MONTHS_PT[new Date().getMonth()];
  const shown = badges
    .filter((b) => cat === 'all' || b.cat === cat)
    .sort((a, b) => Number(b.unlocked) - Number(a.unlocked) || b.progress - a.progress);
  const optIn = Boolean(student.ranking_opt_in);
  const top = ranking.list.slice(0, 10);
  const meOutside = ranking.me && ranking.me.position > 10;

  const toggleRanking = async () => {
    setBusy(true);
    try {
      await setRankingOptIn(!optIn);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">Conquistas</h1>

      {/* nível */}
      <section className="gym-card flex items-center gap-4">
        <div className="w-16 h-16 shrink-0 rounded-2xl bg-[#CCFF00] text-[#101010] grid place-items-center">
          <span className="text-center leading-none">
            <span className="block text-[9px] font-black uppercase">Nível</span>
            <span className="block text-2xl font-black num-tabular">{level.index}</span>
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-lg font-extrabold text-white truncate">{level.name}</h2>
            <span className="text-[11px] text-[var(--g-mut)] num-tabular shrink-0">{level.xp} XP</span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full rounded-full bg-[#CCFF00] transition-[width] duration-700" style={{ width: `${Math.round(level.pct * 100)}%` }} />
          </div>
          <p className="text-[11px] text-[var(--g-mut)] mt-1">
            {level.next ? `${level.to - level.xp} XP para ${level.next}` : 'Nível máximo. Lenda da academia!'} · {unlocked.length}/{total} medalhas
          </p>
        </div>
      </section>

      {/* meta do mês + ofensiva */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="gym-card flex items-center gap-4">
          <div className="relative shrink-0">
            <Ring value={stats.thisMonth} goal={stats.goal} />
            <div className="absolute inset-0 grid place-items-center text-center leading-none">
              <span>
                <span className="block text-xl font-black text-white num-tabular">{stats.thisMonth}</span>
                <span className="block text-[10px] text-[var(--g-mut)]">de {stats.goal}</span>
              </span>
            </div>
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-white inline-flex items-center gap-1.5"><Target className="w-4 h-4 text-[#CCFF00]" /> Meta de {monthName}</h3>
            <p className="text-[11px] text-[var(--g-mut)] mt-0.5">
              {stats.thisMonth >= stats.goal ? 'Meta batida! 🏆' : stats.goal - stats.thisMonth === 1 ? 'Falta 1 treino.' : `Faltam ${stats.goal - stats.thisMonth} treinos.`}
            </p>
            <div className="flex gap-1 mt-2" role="radiogroup" aria-label="Meta de treinos no mês">
              {GOALS.map((g) => (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={stats.goal === g}
                  disabled={!isStudent}
                  onClick={() => setMonthGoal(g)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold border disabled:opacity-50 ${stats.goal === g ? 'bg-[#CCFF00] text-[#101010] border-[#CCFF00]' : 'border-white/10 text-[var(--g-mut)] hover:text-white'}`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="gym-card flex items-center gap-4">
          <div className="w-[92px] h-[92px] shrink-0 rounded-full bg-[#F97316]/10 border border-[#F97316]/30 grid place-items-center">
            <span className="text-center leading-none">
              <Flame className="w-6 h-6 text-[#F97316] mx-auto fill-[#F97316]/30" />
              <span className="block text-xl font-black text-white num-tabular mt-1">{stats.currentStreak}</span>
            </span>
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-white">Ofensiva</h3>
            <p className="text-[11px] text-[var(--g-mut)] mt-0.5">
              {stats.currentStreak ? `${stats.currentStreak} ${stats.currentStreak === 1 ? 'dia' : 'dias'} seguidos treinando.` : 'Treine hoje para começar uma sequência.'}
            </p>
            <p className="text-[11px] text-[var(--g-mut)]">Melhor: {stats.bestStreak} dias · {stats.total} treinos no total</p>
          </div>
        </div>
      </section>

      {/* próximas */}
      {nextUp.length > 0 && (
        <section className="gym-card space-y-3" aria-label="Quase lá">
          <h3 className="text-sm font-extrabold text-white">Quase lá</h3>
          {nextUp.map((b) => (
            <div key={b.id} className="flex items-center gap-3">
              <BadgeMedal badge={b} size={44} />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-white truncate">{b.name}</div>
                <div className="text-[10px] text-[var(--g-mut)] truncate">{b.desc}</div>
                <div className="mt-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${Math.round(b.progress * 100)}%`, background: TIERS[b.tier].color }} />
                </div>
              </div>
              <span className="text-[11px] text-[var(--g-mut)] num-tabular shrink-0">{b.current}/{b.goal}</span>
            </div>
          ))}
        </section>
      )}

      {/* ranking */}
      <section className="gym-card space-y-3" aria-labelledby="rank-title">
        <div className="flex items-center justify-between gap-3">
          <h3 id="rank-title" className="text-sm font-extrabold text-white inline-flex items-center gap-1.5"><Trophy className="w-4 h-4 text-[#F5C542]" /> Ranking de {monthName}</h3>
          <button type="button" disabled={!isStudent || busy} onClick={toggleRanking} className={`px-3 py-1.5 rounded-lg text-[11px] font-bold disabled:opacity-50 ${optIn ? 'bg-white/10 text-white' : 'bg-[#CCFF00] text-[#101010]'}`}>
            {optIn ? 'Sair do ranking' : 'Participar'}
          </button>
        </div>
        <p className="text-[11px] text-[var(--g-mut)]">
          Quem tem mais treinos concluídos no mês. Só aparece quem escolheu participar, com o primeiro nome e a inicial.
        </p>
        {top.length === 0 ? (
          <p className="text-xs text-[var(--g-mut)] py-2 text-center inline-flex items-center gap-1.5 w-full justify-center"><Users className="w-4 h-4" /> Ninguém no ranking ainda. Seja o primeiro!</p>
        ) : (
          <ol className="space-y-1.5">
            {top.map((e) => {
              const mine = e.student_id === student.id;
              return (
                <li key={e.id} className={`flex items-center gap-3 rounded-xl px-2.5 py-2 ${mine ? 'bg-[#CCFF00]/10 border border-[#CCFF00]/30' : 'bg-white/[0.02]'}`}>
                  <span className={`w-7 text-center text-sm font-black num-tabular ${e.position === 1 ? 'text-[#F5C542]' : e.position === 2 ? 'text-[#C0C0C0]' : e.position === 3 ? 'text-[#CD7F32]' : 'text-[var(--g-mut)]'}`}>
                    {e.position === 1 ? <Crown className="w-4 h-4 mx-auto" /> : `${e.position}º`}
                  </span>
                  <span className="flex-1 min-w-0 text-xs font-bold text-white truncate">{e.name}{mine ? ' (você)' : ''}</span>
                  <span className="text-xs font-extrabold text-white num-tabular">{e.workouts}</span>
                  <span className="text-[10px] text-[var(--g-mut)]">treinos</span>
                </li>
              );
            })}
            {meOutside && (
              <li className="flex items-center gap-3 rounded-xl px-2.5 py-2 bg-[#CCFF00]/10 border border-[#CCFF00]/30">
                <span className="w-7 text-center text-sm font-black num-tabular text-white">{ranking.me.position}º</span>
                <span className="flex-1 text-xs font-bold text-white">{ranking.me.name} (você)</span>
                <span className="text-xs font-extrabold text-white num-tabular">{ranking.me.workouts}</span>
              </li>
            )}
          </ol>
        )}
        {!optIn && top.length > 0 && <p className="text-[10px] text-[var(--g-mut)] inline-flex items-center gap-1"><EyeOff className="w-3 h-3" /> Você não aparece no ranking.</p>}
      </section>

      {/* todas as medalhas */}
      <section className="space-y-3" aria-label="Medalhas">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {[{ id: 'all', label: `Todas (${unlocked.length}/${total})` }, ...CATEGORIES].map((c) => {
            const n = c.id === 'all' ? null : badges.filter((b) => b.cat === c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCat(c.id)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap border ${cat === c.id ? 'bg-[#CCFF00] text-[#101010] border-[#CCFF00]' : 'border-white/10 text-[var(--g-mut)] hover:text-white'}`}
              >
                {c.label}
                {n ? ` ${n.filter((b) => b.unlocked).length}/${n.length}` : ''}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {shown.map((b) => (
            <div key={b.id} className={`rounded-2xl border p-3 flex flex-col items-center text-center gap-1.5 ${b.unlocked ? 'bg-[var(--g-card)] border-white/10' : 'bg-[var(--g-card)]/60 border-white/[0.04]'}`}>
              <BadgeMedal badge={b} size={58} />
              <div className={`text-xs font-extrabold leading-tight ${b.unlocked ? 'text-white' : 'text-white/60'}`}>{b.name}</div>
              <div className="text-[10px] text-[var(--g-mut)] leading-snug">{b.desc}</div>
              <div className="text-[10px] font-bold" style={{ color: b.unlocked ? TIERS[b.tier].color : '#6B6B6B' }}>
                {b.unlocked ? TIERS[b.tier].label : `${b.current}/${b.goal}`}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

import { describe, it, expect } from 'vitest';
import { BADGES, TIERS, buildStats, evaluateBadges, levelOf, summarize } from '../lib/achievements';
import { patternIdFor } from '../lib/motion/match';
import { PATTERNS } from '../lib/motion/patterns';
import { buildExerciseCatalog } from '../lib/exerciseCatalog';

const log = (iso, extra = {}) => ({ completed_at: iso, started_at: iso, duration_seconds: 3000, calories: 400, region: 'Pernas', division: 'A', ...extra });

describe('medalhas', () => {
  it('todas as medalhas são válidas e únicas', () => {
    expect(BADGES.length).toBeGreaterThanOrEqual(100);
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length);
    BADGES.forEach((b) => {
      expect(typeof b.value).toBe('function');
      expect(typeof b.goal).toBe('number');
      expect(TIERS[b.tier]).toBeTruthy();
    });
  });

  it('conta sequência de dias, total e recordes', () => {
    const now = new Date('2026-11-19T20:00:00');
    const logs = [
      log('2026-11-15T18:00:00', { loads: [{ exercise_name: 'Supino', weight_kg: 60 }] }),
      log('2026-11-16T18:00:00', { loads: [{ exercise_name: 'Supino', weight_kg: 62.5 }] }),
      log('2026-11-17T18:00:00', { loads: [{ exercise_name: 'Supino', weight_kg: 65 }] }),
      log('2026-11-19T06:30:00'),
    ];
    const s = buildStats({ student: { month_goal: 12 }, logs, now });
    expect(s.total).toBe(4);
    expect(s.bestStreak).toBe(3);
    expect(s.records).toBe(2);
    expect(s.maxKg).toBe(65);
    expect(s.early).toBe(1);
    expect(s.thisMonth).toBe(4);
    const b = evaluateBadges(s);
    expect(b.find((x) => x.id === 'streak_3').unlocked).toBe(true);
    expect(b.find((x) => x.id === 'total_1').unlocked).toBe(true);
    expect(b.find((x) => x.id === 'early_1').unlocked).toBe(true);
    expect(b.find((x) => x.id === 'streak_5').unlocked).toBe(false);
  });

  it('sem treino nenhum não quebra', () => {
    const b = evaluateBadges(buildStats({ student: {}, logs: [] }));
    expect(summarize(b).unlocked.length).toBe(0);
  });

  it('nível sobe com XP', () => {
    expect(levelOf(0).name).toBe('Iniciante');
    expect(levelOf(5000).name).toBe('Heracles');
    expect(levelOf(100).index).toBe(2);
  });
});

describe('animações dos exercícios', () => {
  it('todo exercício do catálogo tem um movimento que existe', () => {
    buildExerciseCatalog().forEach((e) => {
      const id = patternIdFor(e.name, e.muscle_group);
      expect(PATTERNS[id], `${e.name} → ${id}`).toBeTruthy();
    });
  });
  it('nomes que confundiam caem no movimento certo', () => {
    expect(patternIdFor('Prancha Frontal', 'Core & Abdômen')).toBe('plank');
    expect(patternIdFor('Panturrilha no Hack', 'Panturrilhas')).toBe('calf_raise');
    expect(patternIdFor('Elevação de Pernas na Barra Fixa', 'Core & Abdômen')).toBe('leg_raise_hanging');
    expect(patternIdFor('Abdominal Bicicleta', 'Core & Abdômen')).toBe('crunch');
  });
});

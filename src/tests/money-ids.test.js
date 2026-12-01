import { describe, it, expect } from 'vitest';
import { money, toCents, fromCents, addMoney, sumMoney, lineTotal } from '../utils/money';
import { newId } from '../utils/ids';
import { buildBaseConfig, SAMPLE_ACADEMY_IDS } from '../lib/baseConfig';
import { buildInitialSeedData } from '../lib/seedData';

describe('dinheiro em centavos', () => {
  it('soma sem erro de ponto flutuante', () => {
    expect(0.1 + 0.2).not.toBe(0.3);
    expect(sumMoney([{ amount: 0.1 }, { amount: 0.2 }], 'amount')).toBe(0.3);
    expect([{ v: 149.9 }, { v: 149.9 }, { v: 149.9 }].reduce(addMoney('v'), 0)).toBe(449.7);
  });
  it('arredonda valor digitado e trata vazio', () => {
    expect(money('12.345')).toBe(12.35);
    expect(money(undefined)).toBe(0);
    expect(toCents('19.99')).toBe(1999);
    expect(fromCents(1999)).toBe(19.99);
  });
  it('total de linhas do balcão', () => {
    expect(lineTotal([{ price: 4.1, qty: 3 }, { price: 0.7, qty: 1 }])).toBe(13);
  });
});

describe('ids únicos', () => {
  it('não repetem no mesmo milissegundo', () => {
    const ids = new Set(Array.from({ length: 2000 }, () => newId('pay')));
    expect(ids.size).toBe(2000);
    expect([...ids][0]).toMatch(/^pay_[0-9a-z]+$/);
  });
});

describe('configuração base x dados de demonstração', () => {
  it('a base não leva pessoas nem senhas', () => {
    const base = buildBaseConfig();
    const text = JSON.stringify(base);
    expect(base.users).toBeUndefined();
    expect(base.students).toBeUndefined();
    expect(text).not.toMatch(/password|pin_password/);
    expect(base.plans.length).toBeGreaterThan(0);
  });
  it('a lista de academias de exemplo bate com o seed', () => {
    const seed = buildInitialSeedData();
    expect(seed.academies.map((a) => a.id).sort()).toEqual([...SAMPLE_ACADEMY_IDS].sort());
    expect(seed.cms_settings).toBeDefined();
  });
});

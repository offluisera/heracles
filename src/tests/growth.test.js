import { describe, it, expect } from 'vitest';
import { checkCoupon, referralCode, findByReferralCode, checkinPayload, parseCheckinPayload, normalizeCouponCode } from '../utils/growth';
import { planUsage, limitError, licensePixCode } from '../lib/license';

describe('cupons', () => {
  const coupons = [
    { id: 'c1', code: 'BEMVINDO10', kind: 'percent', value: 10, max_uses: 0, uses: 0, active: true },
    { id: 'c2', code: 'MENOS30', kind: 'amount', value: 30, max_uses: 2, uses: 2, active: true },
    { id: 'c3', code: 'VELHO', kind: 'percent', value: 50, expires_at: '2020-01-01', active: true },
    { id: 'c4', code: 'OFF', kind: 'percent', value: 50, active: false },
    { id: 'c5', code: 'GRANDE', kind: 'amount', value: 500, active: true },
  ];
  it('aplica desconto em % e ignora maiúsculas/espaços', () => {
    expect(checkCoupon(coupons, ' bemvindo10 ', 149.9)).toMatchObject({ ok: true, discount: 14.99 });
  });
  it('bloqueia esgotado, vencido, desligado e inexistente', () => {
    expect(checkCoupon(coupons, 'MENOS30', 100).reason).toBe('Cupom esgotado.');
    expect(checkCoupon(coupons, 'VELHO', 100).reason).toBe('Cupom vencido.');
    expect(checkCoupon(coupons, 'OFF', 100).reason).toBe('Cupom desativado.');
    expect(checkCoupon(coupons, 'NAOEXISTE', 100).reason).toBe('Cupom não encontrado.');
  });
  it('desconto nunca passa do valor', () => {
    expect(checkCoupon(coupons, 'GRANDE', 149.9).discount).toBe(149.9);
  });
  it('normaliza o código', () => {
    expect(normalizeCouponCode('ver-ão 20!')).toBe('VERO20');
  });
});

describe('indicação', () => {
  const students = [
    { id: 'stu_1', name: 'Gabriel Costa Almeida', academy_id: 'a', active: true },
    { id: 'stu_2', name: 'Ana', academy_id: 'a', active: false },
  ];
  it('código é estável e acha o aluno', () => {
    const code = referralCode(students[0]);
    expect(code).toMatch(/^GABRIE\d{3}$/);
    expect(referralCode(students[0])).toBe(code);
    expect(findByReferralCode(students, code.toLowerCase())?.id).toBe('stu_1');
  });
  it('ex-aluno não indica', () => {
    expect(findByReferralCode(students, referralCode(students[1]))).toBeNull();
  });
});

describe('QR de check-in', () => {
  it('ida e volta funciona', () => {
    const qr = checkinPayload({ id: 'stu_1', academy_id: 'acad_olympus' });
    expect(parseCheckinPayload(qr)).toEqual({ academyId: 'acad_olympus', studentId: 'stu_1' });
  });
  it('recusa QR alterado ou de outro sistema', () => {
    const qr = checkinPayload({ id: 'stu_1', academy_id: 'acad_olympus' });
    expect(parseCheckinPayload(qr.replace('stu_1', 'stu_2'))).toBeNull();
    expect(parseCheckinPayload('https://exemplo.com')).toBeNull();
  });
});

describe('limite e licença do plano', () => {
  it('Spartan trava em 150, Olympus não tem limite', () => {
    expect(planUsage({ saas_plan: 'spartan' }, 149)).toMatchObject({ limit: 150, full: false, near: true });
    expect(planUsage({ saas_plan: 'spartan' }, 150).full).toBe(true);
    expect(limitError({ saas_plan: 'spartan' }, 150)).toContain('Titan');
    expect(limitError({ saas_plan: 'spartan' }, 149)).toBeNull();
    expect(limitError({ saas_plan: 'olympus' }, 99999)).toBeNull();
  });
  it('importação além do limite avisa quantos cabem', () => {
    expect(limitError({ saas_plan: 'titan' }, 495, 10)).toContain('só mais 5');
  });
  it('PIX da licença usa a chave do master e o valor da academia', () => {
    const cms = { billing_pix_key: 'financeiro@heracles.app', billing_pix_name: 'HERACLES', billing_pix_city: 'SP' };
    const code = licensePixCode(cms, { id: 'acad_1', monthly_fee: 249, saas_plan: 'titan', due_date: '2026-12-03' });
    expect(code).toContain('5406249.00');
    expect(licensePixCode({}, { id: 'x' })).toBeNull();
  });
});

// Cupom, indicação e QR de check-in (regras puras, sem acesso a banco)

const upperLetters = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');

function hash(str) {
  let h = 2166136261;
  for (const c of String(str)) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Código de indicação estável do aluno: PRIMEIRO NOME (até 6 letras) + 3 números. Ex.: GABRIE417
export function referralCode(student) {
  if (!student?.id) return '';
  const name = upperLetters(String(student.name || '').split(' ')[0]).slice(0, 6) || 'ALUNO';
  return `${name}${String(hash(student.id) % 1000).padStart(3, '0')}`;
}

export function findByReferralCode(students = [], code) {
  const wanted = String(code || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (!wanted) return null;
  return students.find((s) => s.active !== false && !s.anonymized_at && referralCode(s) === wanted) || null;
}

export const normalizeCouponCode = (code) => String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);

// Valida o cupom para um valor. Retorna { ok, discount, coupon, reason }
export function checkCoupon(coupons = [], code, amount, today = new Date().toISOString().slice(0, 10)) {
  const c = normalizeCouponCode(code);
  if (!c) return { ok: false, reason: '' };
  const coupon = coupons.find((x) => normalizeCouponCode(x.code) === c);
  if (!coupon) return { ok: false, reason: 'Cupom não encontrado.' };
  if (coupon.active === false) return { ok: false, reason: 'Cupom desativado.' };
  if (coupon.expires_at && coupon.expires_at < today) return { ok: false, reason: 'Cupom vencido.' };
  if (Number(coupon.max_uses) > 0 && Number(coupon.uses || 0) >= Number(coupon.max_uses)) return { ok: false, reason: 'Cupom esgotado.' };
  const value = Number(coupon.value || 0);
  const raw = coupon.kind === 'percent' ? (Number(amount) * Math.min(100, value)) / 100 : value;
  const discount = Math.round(Math.min(Number(amount), Math.max(0, raw)) * 100) / 100;
  return { ok: discount > 0, discount, coupon, reason: discount > 0 ? '' : 'Cupom sem desconto para este valor.' };
}

export const couponLabel = (c) => (c.kind === 'percent' ? `${Number(c.value)}% de desconto` : `R$ ${Number(c.value).toFixed(2).replace('.', ',')} de desconto`);

// ---------- QR de check-in ----------
// Conteúdo: HRC1|academia|aluno|verificador (o verificador evita QR digitado à mão com id errado)
export function checkinPayload(student) {
  if (!student?.id) return '';
  const base = `${student.academy_id}|${student.id}`;
  return `HRC1|${base}|${(hash(base) % 46656).toString(36).padStart(3, '0')}`;
}

export function parseCheckinPayload(text) {
  const parts = String(text || '').trim().split('|');
  if (parts.length !== 4 || parts[0] !== 'HRC1') return null;
  const [, academyId, studentId, check] = parts;
  const base = `${academyId}|${studentId}`;
  if ((hash(base) % 46656).toString(36).padStart(3, '0') !== check) return null;
  return { academyId, studentId };
}

/**
 * Utilitários de formatação numérica, monetária (BRL), datas e links WhatsApp (wa.me)
 */
import { studentPixCode } from './pix';
import { licensePixCode } from '../lib/license';

export function formatBRL(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
  }).format(num);
}

export function cleanCPF(value = '') {
  return String(value).replace(/\D/g, '').slice(0, 11);
}

export function formatCPF(value = '') {
  const digits = cleanCPF(value);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
}

export function formatPhoneBR(value = '') {
  const digits = String(value).replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function formatDateBR(isoDate) {
  if (!isoDate) return '—';
  const raw = typeof isoDate === 'string' ? isoDate.slice(0, 10) : new Date(isoDate).toISOString().slice(0, 10);
  const [y, m, d] = raw.split('-');
  if (!y || !m || !d) return raw;
  return `${d}/${m}/${y}`;
}

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseIso, days) {
  const [y, m, d] = baseIso.slice(0, 10).split('-').map(Number);
  const dt = new Date(y, m - 1, d, 12, 0, 0);
  dt.setDate(dt.getDate() + Number(days));
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function diffDaysFromToday(targetIsoDate) {
  if (!targetIsoDate) return 0;
  const todayIso = getTodayISO();
  const [ty, tm, td] = todayIso.split('-').map(Number);
  const [dy, dm, dd] = String(targetIsoDate).slice(0, 10).split('-').map(Number);
  const todayMs = new Date(ty, tm - 1, td, 12, 0, 0).getTime();
  const targetMs = new Date(dy, dm - 1, dd, 12, 0, 0).getTime();
  return Math.round((targetMs - todayMs) / (1000 * 60 * 60 * 24));
}

export function daysSinceDate(isoOrTimestamp) {
  if (!isoOrTimestamp) return 999;
  const dt = typeof isoOrTimestamp === 'string' || typeof isoOrTimestamp === 'number'
    ? new Date(isoOrTimestamp)
    : isoOrTimestamp?.toDate ? isoOrTimestamp.toDate() : new Date(isoOrTimestamp);
  const diffMs = Date.now() - dt.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function buildWhatsAppUrl(phone, message) {
  const digits = String(phone || '').replace(/\D/g, '');
  const fullPhone = digits.startsWith('55') ? digits : `55${digits}`;
  return `https://wa.me/${fullPhone}?text=${encodeURIComponent(message)}`;
}

// PIX copia e cola com o valor da mensalidade (quando a academia tem chave cadastrada)
const pixTail = (academy, student) => {
  const code = studentPixCode(academy, student);
  return code ? `\n\nPIX copia e cola (já com o valor):\n${code}` : '';
};

export function buildStudentWhatsAppMessage(student, academy, semaphoreStatus) {
  const firstName = student.name.split(' ')[0];
  const pixKey = academy?.pix_key || 'pix@heracles.app';
  const amount = formatBRL(student.plan_price || 139.9);
  const dueBR = formatDateBR(student.due_date);

  if (semaphoreStatus === 'overdue') {
    return `Olá ${firstName}, tudo bem? Passando da *${academy?.name || 'Academia'}* para avisar que sua mensalidade (${amount}) venceu em ${dueBR}. Para liberar sua ficha de treino no app na hora, basta realizar o PIX na chave: *${pixKey}* e nos enviar o comprovante por aqui!${pixTail(academy, student)}`;
  }
  if (semaphoreStatus === 'expiring') {
    return `Fala ${firstName}! Lembrete rápido da *${academy?.name || 'Academia'}*: sua mensalidade (${amount}) vence no dia ${dueBR}. Se quiser adiantar pelo PIX (*${pixKey}*), já deixamos seu acesso renovado por mais um ciclo!${pixTail(academy, student)}`;
  }
  if (semaphoreStatus === 'missing') {
    return `Fala ${firstName}, sentimos sua falta nos treinos aqui na *${academy?.name || 'Academia'}*! Já faz alguns dias desde seu último check-in no app. Bora retomar a ofensiva hoje? Se precisar ajustar sua ficha é só avisar!`;
  }
  return `Olá ${firstName}, equipe da *${academy?.name || 'Academia'}* falando com você!`;
}

export function formatRelativeDays(diff) {
  const d = Number(diff || 0);
  if (d === 0) return 'vence hoje';
  if (d > 0) return `em ${d} ${d === 1 ? 'dia' : 'dias'}`;
  return `há ${Math.abs(d)} ${Math.abs(d) === 1 ? 'dia' : 'dias'}`;
}

// cms = configurações do site (chave PIX da licença em Master → Faturamento)
export function buildB2BOwnerWhatsAppMessage(academy, cms = null) {
  const owner = academy?.owner_name ? academy.owner_name.split(' ')[0] : 'Parceiro';
  const acadName = academy?.name || 'sua academia';
  const amount = formatBRL(academy?.monthly_fee || 249);
  const dueBR = formatDateBR(academy?.due_date);
  const code = licensePixCode(cms, academy);
  const pixPart = code
    ? `\n\nPIX copia e cola (já com o valor):\n${code}`
    : cms?.billing_pix_key
    ? ` Chave PIX: *${cms.billing_pix_key}*.`
    : '';

  if (academy?.status === 'overdue') {
    return `Olá ${owner}, tudo bem? Aqui é do *HERACLES*. A licença da *${acadName}* (${amount}) venceu em ${dueBR}.${pixPart}\n\nDepois é só mandar o comprovante por aqui para manter o sistema liberado.`;
  }
  if (academy?.status === 'trial') {
    return `Olá ${owner}! Aqui é do *HERACLES*. Como está o teste da *${acadName}*? Se quiser continuar, a licença fica em ${amount}/mês.${pixPart}`;
  }
  return `Olá ${owner}! Aqui é do *HERACLES*. A licença da *${acadName}* (${amount}) vence em ${dueBR}.${pixPart}`;
}


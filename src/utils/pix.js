// src/utils/pix.js
// PIX "copia e cola" (BR Code estático do Banco Central), gerado no navegador.
// Não precisa de servidor nem de banco parceiro: o aluno cola no app do banco e o valor já vem preenchido.
// A baixa continua manual (botão "Confirmar PIX"); baixa automática exige um gateway com webhook.

const strip = (s = '') =>
  String(s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 .\-@]/g, '')
    .trim();

const field = (id, value) => `${id}${String(value.length).padStart(2, '0')}${value}`;

export function crc16(payload) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function isValidCPF(d) {
  if (!/^\d{11}$/.test(d) || /^(\d)\1{10}$/.test(d)) return false;
  const calc = (len) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(d[9]) && calc(10) === Number(d[10]);
}

// Normaliza a chave e diz o tipo: email, cpf, cnpj, telefone ou aleatória
export function normalizePixKey(raw = '') {
  const key = String(raw).trim();
  if (!key) return { key: '', type: null };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(key)) return { key: key.toLowerCase(), type: 'email' };
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key)) {
    return { key: key.toLowerCase(), type: 'aleatoria' };
  }
  const digits = key.replace(/\D/g, '');
  if (digits.length === 14 && !key.startsWith('+')) return { key: digits, type: 'cnpj' };
  if (digits.length === 11 && !key.startsWith('+') && isValidCPF(digits)) return { key: digits, type: 'cpf' };
  if (digits.length >= 10 && digits.length <= 13) {
    const full = digits.startsWith('55') && digits.length >= 12 ? digits : `55${digits}`;
    return { key: `+${full}`, type: 'telefone' };
  }
  return { key, type: null };
}

export const PIX_KEY_LABEL = { email: 'E-mail', cpf: 'CPF', cnpj: 'CNPJ', telefone: 'Telefone', aleatoria: 'Chave aleatória' };

/**
 * Monta o PIX copia e cola.
 * @param {object} o
 * @param {string} o.key   chave PIX da academia
 * @param {string} o.name  nome de quem recebe (até 25 letras)
 * @param {string} o.city  cidade (até 15 letras)
 * @param {number} [o.amount] valor em reais
 * @param {string} [o.txid] identificador (até 25 letras/números)
 * @param {string} [o.description] texto curto que aparece no app do banco
 */
export function buildPixPayload({ key, name, city, amount, txid, description }) {
  const { key: pixKey, type } = normalizePixKey(key);
  if (!pixKey || !type) throw new Error('Chave PIX inválida.');
  const merchantName = strip(name).toUpperCase().slice(0, 25) || 'RECEBEDOR';
  const merchantCity = strip(city).toUpperCase().slice(0, 15) || 'BRASIL';
  const desc = strip(description).slice(0, 40);

  let account = field('00', 'br.gov.bcb.pix') + field('01', pixKey);
  if (desc && account.length + 4 + desc.length <= 99) account += field('02', desc);

  const ref = String(txid || '***').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***';

  let payload =
    field('00', '01') +
    field('26', account) +
    field('52', '0000') +
    field('53', '986') +
    (amount > 0 ? field('54', Number(amount).toFixed(2)) : '') +
    field('58', 'BR') +
    field('59', merchantName) +
    field('60', merchantCity) +
    field('62', field('05', ref)) +
    '6304';
  return payload + crc16(payload);
}

// PIX da mensalidade do aluno (txid = aluno + vencimento, para achar no extrato)
export function studentPixCode(academy, student) {
  if (!academy?.pix_key) return null;
  try {
    return buildPixPayload({
      key: academy.pix_key,
      name: academy.pix_name || academy.name,
      city: academy.pix_city || academy.city || 'BRASIL',
      // já com o crédito de indicação / desconto pendente
      amount: Math.max(0, Number(student.plan_price || 0) - Number(student.next_discount || 0)),
      txid: `${String(student.id).replace(/^stu_?/, '')}${String(student.due_date || '').replace(/-/g, '')}`,
      description: `Mensalidade ${student.plan_name || ''}`.trim(),
    });
  } catch {
    return null;
  }
}

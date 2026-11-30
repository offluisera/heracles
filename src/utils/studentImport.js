// Importação de alunos por planilha (CSV ou colado do Excel/Google Planilhas)
import { cleanCPF, addDaysISO, getTodayISO } from './formatters';
import { isValidCPF } from './pix';

const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

// cabeçalhos aceitos (sem acento, minúsculo)
const ALIASES = {
  name: ['nome', 'nome completo', 'aluno', 'name', 'cliente'],
  cpf: ['cpf', 'documento', 'cpf do aluno'],
  phone: ['telefone', 'celular', 'whatsapp', 'fone', 'phone', 'contato', 'tel'],
  plan: ['plano', 'plan', 'modalidade', 'pacote'],
  due_date: ['vencimento', 'venc', 'proximo vencimento', 'data de vencimento', 'vence em', 'validade'],
  birth_date: ['nascimento', 'data de nascimento', 'aniversario', 'dt nascimento'],
  medical_notes: ['observacoes', 'observacao', 'obs', 'saude', 'restricoes', 'anamnese'],
  price: ['valor', 'preco', 'mensalidade', 'valor mensal'],
};

export const TEMPLATE_CSV =
  'nome;cpf;telefone;plano;vencimento;nascimento;observacoes\n' +
  'Ana Clara Menezes;529.982.247-25;(11) 98765-4321;Mensal;10/12/2026;15/03/1998;Sem restrições\n';

function splitLine(line, sep) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === sep && !quoted) {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out.map((v) => v.trim());
}

export function parseTable(text) {
  const lines = String(text || '')
    .replace(new RegExp('^' + String.fromCharCode(0xfeff)), '') // tira o BOM que o Excel coloca no CSV
    .split(/\r?\n/)
    .filter((l) => l.trim());
  if (lines.length === 0) return { headers: [], rows: [] };
  const head = lines[0];
  const sep = ['\t', ';', ','].map((s) => [s, head.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
  const headers = splitLine(head, sep);
  const rows = lines.slice(1).map((l) => splitLine(l, sep));
  return { headers, rows, sep };
}

export function mapColumns(headers) {
  const map = {};
  headers.forEach((h, i) => {
    const n = norm(h);
    Object.entries(ALIASES).forEach(([key, list]) => {
      if (map[key] === undefined && list.includes(n)) map[key] = i;
    });
  });
  return map;
}

// 10/12/2026, 10/12/26, 10-12-2026, 2026-12-10 → 2026-12-10
export function parseDateBR(v) {
  const s = String(v || '').trim();
  if (!s) return null;
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/);
  if (m) {
    const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return iso(y, +m[2], +m[1]);
  }
  return null;
}
function iso(y, mo, d) {
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

const parseMoney = (v) => {
  const s = String(v || '').replace(/[^\d,.-]/g, '');
  if (!s) return null;
  const n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s);
  return Number.isFinite(n) && n > 0 ? n : null;
};

function matchPlan(value, plans) {
  const n = norm(value);
  if (!n) return null;
  return (
    plans.find((p) => norm(p.name) === n) ||
    plans.find((p) => norm(p.name).includes(n) || n.includes(norm(p.name))) ||
    null
  );
}

/**
 * Valida cada linha. Retorna [{ line, data, errors, warnings, status: 'ok'|'warn'|'error'|'skip' }]
 * existing: alunos já cadastrados na academia (para não duplicar CPF)
 */
export function validateRows({ headers, rows }, { plans = [], defaultPlanId, existing = [] }) {
  const col = mapColumns(headers);
  const get = (r, key) => (col[key] === undefined ? '' : String(r[col[key]] ?? '').trim());
  const byCpf = new Map(existing.map((s) => [cleanCPF(s.cpf), s]));
  const seen = new Set();
  const activePlans = plans.filter((p) => p.active !== false);
  const fallback = activePlans.find((p) => p.id === defaultPlanId) || activePlans[0] || null;
  const today = getTodayISO();

  return rows.map((r, i) => {
    const errors = [];
    const warnings = [];
    const name = get(r, 'name').replace(/\s+/g, ' ');
    const cpf = cleanCPF(get(r, 'cpf'));
    const phone = get(r, 'phone').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
    const planRaw = get(r, 'plan');
    const dueRaw = get(r, 'due_date');
    const birthRaw = get(r, 'birth_date');

    if (name.length < 2) errors.push('Sem nome');
    if (cpf.length !== 11) errors.push('CPF precisa ter 11 números');
    else if (!isValidCPF(cpf)) warnings.push('CPF com dígito inválido');
    if (phone.length < 10) warnings.push('Telefone faltando ou curto');

    let status = null;
    if (cpf.length === 11) {
      const ex = byCpf.get(cpf);
      if (ex) {
        status = 'skip';
        errors.push(ex.active === false ? `Já é ex-aluno (${ex.name}): reative em Ex-alunos` : `Já cadastrado (${ex.name})`);
      } else if (seen.has(cpf)) {
        status = 'skip';
        errors.push('CPF repetido na planilha');
      }
      seen.add(cpf);
    }

    let plan = matchPlan(planRaw, activePlans);
    if (!plan) {
      plan = fallback;
      if (planRaw) warnings.push(`Plano "${planRaw}" não encontrado: usa ${fallback?.name || 'o padrão'}`);
    }

    let due = parseDateBR(dueRaw);
    if (!due) {
      due = addDaysISO(today, Number(plan?.duration_days || 30));
      warnings.push(dueRaw ? `Vencimento "${dueRaw}" inválido: usa ${due.split('-').reverse().join('/')}` : 'Sem vencimento: conta a partir de hoje');
    }
    const birth = parseDateBR(birthRaw);
    if (birthRaw && !birth) warnings.push('Nascimento inválido (ignorado)');

    const price = parseMoney(get(r, 'price'));

    return {
      line: i + 2,
      data: {
        name,
        cpf,
        phone,
        plan_id: plan?.id || null,
        plan_name: plan?.name || 'Plano',
        plan_price: price ?? Number(plan?.price || 0),
        plan_duration_days: Number(plan?.duration_days || 30),
        due_date: due,
        birth_date: birth,
        medical_notes: get(r, 'medical_notes'),
      },
      errors,
      warnings,
      status: status || (errors.length ? 'error' : warnings.length ? 'warn' : 'ok'),
    };
  });
}

export function missingRequiredColumns(headers) {
  const col = mapColumns(headers);
  return ['name', 'cpf'].filter((k) => col[k] === undefined).map((k) => (k === 'name' ? 'nome' : 'cpf'));
}

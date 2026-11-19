// Licença das academias: limite de alunos por plano e PIX copia e cola da mensalidade do SaaS
import { buildPixPayload } from '../utils/pix';

// alunos ativos permitidos por plano (null = sem limite)
export const PLAN_LIMITS = { spartan: 150, titan: 500, olympus: null };
export const PLAN_LABEL = { spartan: 'Spartan', titan: 'Titan', olympus: 'Olympus' };
export const NEXT_PLAN = { spartan: 'titan', titan: 'olympus', olympus: null };

// várias unidades com o mesmo login de dono: recurso do plano Olympus
export const MULTI_UNIT_PLANS = ['olympus'];
export function multiUnitError(primary, extraIds = []) {
  if (!extraIds.length) return null;
  if (!primary) return 'Escolha a academia principal.';
  if (!MULTI_UNIT_PLANS.includes(planKey(primary))) {
    return `Mais de uma unidade é do plano Olympus. ${primary.name} está no ${PLAN_LABEL[planKey(primary)]}.`;
  }
  return null;
}

export const planKey = (academy) => (PLAN_LIMITS[academy?.saas_plan] !== undefined ? academy.saas_plan : 'titan');

export function planUsage(academy, activeCount) {
  const key = planKey(academy);
  const limit = PLAN_LIMITS[key];
  const used = Number(activeCount) || 0;
  return {
    plan: key,
    label: PLAN_LABEL[key],
    limit,
    used,
    left: limit === null ? null : Math.max(0, limit - used),
    pct: limit ? Math.min(1, used / limit) : 0,
    near: limit ? used >= limit * 0.9 && used < limit : false,
    full: limit ? used >= limit : false,
    next: NEXT_PLAN[key] ? PLAN_LABEL[NEXT_PLAN[key]] : null,
  };
}

// erro amigável quando a matrícula passaria do limite do plano
export function limitError(academy, activeCount, adding = 1) {
  const u = planUsage(academy, activeCount);
  if (u.limit === null || u.used + adding <= u.limit) return null;
  const sobra = u.left;
  const base = `O plano ${u.label} permite até ${u.limit} alunos ativos e a academia já tem ${u.used}.`;
  const extra = adding > 1 && sobra > 0 ? ` Dá para incluir só mais ${sobra}.` : '';
  const up = u.next ? ` Para matricular mais, suba para o plano ${u.next}.` : '';
  return `${base}${extra}${up}`;
}

// PIX da licença (chave do HERACLES em Master → Faturamento)
export function licensePixCode(cms, academy) {
  if (!cms?.billing_pix_key || !academy) return null;
  try {
    return buildPixPayload({
      key: cms.billing_pix_key,
      name: cms.billing_pix_name || 'HERACLES',
      city: cms.billing_pix_city || 'SAO PAULO',
      amount: Number(academy.monthly_fee || 0),
      txid: `LIC${String(academy.id).replace(/[^A-Za-z0-9]/g, '').slice(-12)}${String(academy.due_date || '').replace(/-/g, '')}`.slice(0, 25),
      description: `Licenca HERACLES ${PLAN_LABEL[planKey(academy)]}`,
    });
  } catch {
    return null;
  }
}

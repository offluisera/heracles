// Constantes e funções puras do estado do HERACLES (usadas pelo Provider e pelas ações).
import { buildBaseConfig, CATALOG_VERSION, SAMPLE_ACADEMY_IDS } from '../lib/baseConfig';
import { buildExerciseCatalog, normalizeExerciseName } from '../lib/exerciseCatalog';

export const STORAGE_KEY = 'heracles_olympic_store_v1';
export const SESSION_KEY = 'heracles_active_session_v1';
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 horas de validade
export const IMPERSONATION_TTL_MS = 30 * 60 * 1000; // "Entrar como" dura no máximo 30 min
export const AUDIT_MAX = 500;
// campos do pedido de demonstração do site (as regras do Firestore aceitam só estes)
export const LEAD_FIELDS = ['name', 'gym_name', 'city_state', 'students_count', 'phone', 'plan_interest'];
// faturas do seed antigo que apontavam para academias que não existem
export const LEGACY_INVOICE_IDS = new Set(['inv_102', 'inv_103', 'inv_104']);

export function readValidSession(currentStore) {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    let s = JSON.parse(raw);
    if (!s?.role || !s?.userId) return null;
    // "Entrar como" vencido: volta para a sessão original do master
    if (s.impersonation?.original && Date.now() > (s.impersonation.until || 0)) {
      s = s.impersonation.original;
    }
    if (!s.expiresAt || Date.now() > s.expiresAt) return null;

    if (s.role === 'student') {
      if (!(currentStore?.students || []).some((st) => st.id === s.userId && st.active !== false)) return null;
    } else {
      const u = (currentStore?.users || []).find((x) => x.id === s.userId);
      if (!u || u.role !== s.role || u.active === false) return null;
    }
    return s;
  } catch {
    return null;
  }
}

// Store vazio do login real: só configuração (planos, textos do site); o resto vem do Firestore
export const ACADEMY_SCOPED = ['students', 'payments', 'expenses', 'workout_sheets', 'assessments', 'workout_logs', 'classes', 'class_bookings', 'checkins', 'products', 'coupons', 'ranking', 'instructors'];
// planos padrão (usados enquanto a academia não salvou os próprios)
export const DEFAULT_PLANS = buildBaseConfig().plans.map(({ academy_id, ...p }) => ({ ...p, is_default: true }));
export const sortPlans = (list) => [...list].sort((a, b) => Number(a.duration_days) - Number(b.duration_days));

// demo: quando a biblioteca padrão cresce, junta os exercícios novos uma vez só (sem trazer de volta os removidos depois)
export function mergeCatalog(saved, defaults, savedVersion) {
  if (!Array.isArray(saved) || saved.length === 0) return defaults;
  if (savedVersion === CATALOG_VERSION) return saved;
  return [...saved, ...missingCatalogItems(saved, defaults)];
}
export function missingCatalogItems(current = [], defaults = buildExerciseCatalog()) {
  const ids = new Set(current.map((e) => e.id));
  const names = new Set(current.map((e) => normalizeExerciseName(e.name)));
  return defaults.filter((e) => !ids.has(e.id) && !names.has(normalizeExerciseName(e.name)));
}

export function emptyRealStore(seed) {
  return {
    ...seed,
    plans: DEFAULT_PLANS,
    academies: [],
    users: [],
    removed_users: [],
    saas_invoices: [],
    audit_log: [],
    cms_gallery: [],
    exercises_catalog: [],
    catalog_templates: [],
    leads: [],
    announcements: [],
    ...Object.fromEntries(ACADEMY_SCOPED.map((k) => [k, []])),
  };
}

// ids do conjunto de exemplo (para carregar e apagar)
export function sampleIds() {
  return { academies: [...SAMPLE_ACADEMY_IDS] };
}

// snapshot do Firestore -> lista de objetos com id
export const toList = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

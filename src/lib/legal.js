// LGPD: versão dos termos e dados da empresa (editáveis em Master → Site → Dados legais)
// Ao mudar o texto dos termos ou da política, suba TERMS_VERSION: todo mundo aceita de novo no próximo acesso.
export const TERMS_VERSION = '2026-11';
export const TERMS_UPDATED_AT = '18/11/2026';

const MISSING = '[a preencher em Master → Site → Dados legais]';

export function legalInfo(cms = {}) {
  return {
    company: String(cms.legal_company_name || '').trim() || MISSING,
    document: String(cms.legal_document || '').trim() || MISSING,
    email: String(cms.legal_email || '').trim() || MISSING,
    city: String(cms.legal_city || '').trim() || MISSING,
    complete: Boolean(cms.legal_company_name && cms.legal_document && cms.legal_email && cms.legal_city),
  };
}

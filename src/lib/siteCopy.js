// src/lib/siteCopy.js
// Textos do site institucional que o Studio CMS (painel master) pode editar.
// O padrão é o texto atual do site. Valores antigos do seed (de versões anteriores da landing)
// são ignorados, para quem já tinha dados salvos no navegador não ver o hero antigo.

export const DEFAULT_SITE_COPY = {
  hero_badge: 'Gestão de academia • Retenção real',
  hero_title: 'Quem não pagou não abre a ficha. Sem catraca.',
  hero_subtitle:
    'O HERACLES trava a ficha de treino de quem está com a mensalidade vencida e libera na hora em que você confirma o PIX na recepção.',
  promo_banner_text:
    'Condição especial: implantação e migração de alunos inclusas gratuitamente para novas unidades este mês.',
  promo_banner_active: true,
};

// textos que vieram de seeds antigos: tratados como "não editado"
const LEGACY = new Set([
  'ENGENHARIA OLÍMPICA • ZERO CATRACA & RETENÇÃO REAL',
  'ESCULPA O CAIXA E A RETENÇÃO DA SUA ACADEMIA.',
  'Abandone catracas caras, leitores biométricos lentos e fichas de papel. O HERACLES conecta o Semáforo Financeiro da recepção ao Web App interativo de treinos no celular do aluno em tempo real.',
  'CONDIÇÃO DE LANÇAMENTO OLÍMPICO: Implantação + Migração de Alunos Gratuita para novas unidades este mês.',
]);

const pick = (value, fallback) => {
  const v = typeof value === 'string' ? value.trim() : '';
  return v && !LEGACY.has(v) ? v : fallback;
};

export function resolveSiteCopy(cms = {}) {
  return {
    hero_badge: pick(cms.hero_badge, DEFAULT_SITE_COPY.hero_badge),
    hero_title: pick(cms.hero_title, DEFAULT_SITE_COPY.hero_title),
    hero_subtitle: pick(cms.hero_subtitle, DEFAULT_SITE_COPY.hero_subtitle),
    promo_banner_text: pick(cms.promo_banner_text, DEFAULT_SITE_COPY.promo_banner_text),
    promo_banner_active: cms.promo_banner_active !== false,
  };
}

// títulos curtos não quebram feio: liga as duas últimas palavras de cada frase (a ficha / sem catraca)
export const glueLastWords = (text) =>
  String(text || '').replace(/(\S+) (\S+)([.!?])/g, '$1 $2$3');

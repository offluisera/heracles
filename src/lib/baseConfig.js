// Configuração padrão do app (textos do site, galeria, planos, biblioteca de exercícios).
// Não tem dado de pessoa nem senha: pode ir no pacote principal.
import { DEFAULT_SITE_COPY } from './siteCopy';
import { buildExerciseCatalog } from './exerciseCatalog';

// sobe quando a biblioteca padrão de exercícios ganha itens novos (o demo completa sozinho)
export const CATALOG_VERSION = 2;

// academias do conjunto de exemplo (para carregar e apagar no painel master)
export const SAMPLE_ACADEMY_IDS = ['acad_olympus', 'acad_sparta', 'acad_titans', 'acad_athena', 'acad_forja', 'acad_sparta_barra'];

export function buildBaseConfig() {
  return {
    cms_settings: {
      id: 1,
      ...DEFAULT_SITE_COPY,
      hero_image_url:
        'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1400&q=85',
      price_spartan: 149.0,
      price_titan: 249.0,
      price_olympus: 399.0,
      updated_at: new Date().toISOString(),
    },

    cms_gallery: [
      {
        id: 'gal_1',
        title: 'Olympus Iron Club — Pavilhão de Peso Livre',
        category: 'MUSCULAÇÃO DE ELITE',
        image_url:
          'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?auto=format&fit=crop&w=900&q=80',
        display_order: 1,
      },
      {
        id: 'gal_2',
        title: 'Plataforma Olímpica & Gaiolas de Força',
        category: 'PERFORMANCE & POWERLIFTING',
        image_url:
          'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=900&q=80',
        display_order: 2,
      },
      {
        id: 'gal_3',
        title: 'Estúdio Biomecânico & Máquinas Articuladas',
        category: 'HIPERTROFIA ESCULTURAL',
        image_url:
          'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?auto=format&fit=crop&w=900&q=80',
        display_order: 3,
      },
      {
        id: 'gal_4',
        title: 'Ficha Digital no Chão de Treino (Zero Papel)',
        category: 'EXPERIÊNCIA MOBILE',
        image_url:
          'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=900&q=80',
        display_order: 4,
      },
    ],

    plans: [
      {
        id: 'plan_mensal',
        academy_id: 'acad_olympus',
        name: 'Mensal Iron',
        duration_days: 30,
        price: 149.9,
        active: true,
      },
      {
        id: 'plan_trimestral',
        academy_id: 'acad_olympus',
        name: 'Trimestral Titan',
        duration_days: 90,
        price: 389.7,
        active: true,
      },
      {
        id: 'plan_anual',
        academy_id: 'acad_olympus',
        name: 'Anual Olympus VIP',
        duration_days: 365,
        price: 1290.0,
        active: true,
      },
    ],

    exercises_catalog: buildExerciseCatalog(),
    catalog_version: CATALOG_VERSION,

    // aviso de instabilidade (página de status)
    system_status: { level: 'ok', message: '', updated_at: null },
  };
}

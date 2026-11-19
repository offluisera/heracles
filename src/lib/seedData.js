import { addDaysISO, getTodayISO } from '../utils/formatters';
import { DEFAULT_SITE_COPY } from './siteCopy';
import { buildExerciseCatalog } from './exerciseCatalog';

// sobe quando a biblioteca padrão de exercícios ganha itens novos (o demo completa sozinho)
export const CATALOG_VERSION = 2;

// Faturas B2B de exemplo: 6 meses por academia (exceto trial), coerentes com plano e valor.
// A academia atrasada fica com a fatura do mês atual pendente.
function buildSeedInvoices(academies, today) {
  const out = [];
  academies.forEach((acad, ai) => {
    if (acad.status === 'trial') return;
    for (let m = 5; m >= 0; m--) {
      const due = addDaysISO(acad.due_date, -30 * (m + 1));
      const created = addDaysISO(due, -30);
      const pending = acad.status === 'overdue' && m === 0;
      out.push({
        id: `inv_${acad.id}_${m}`,
        academy_id: acad.id,
        academy_name: acad.name,
        saas_plan: acad.saas_plan,
        amount: Number(acad.monthly_fee),
        status: pending ? 'pending' : 'paid',
        created_at: created,
        due_date: due,
        paid_at: pending ? null : `${addDaysISO(due, -((ai + m) % 4))}T10:00:00Z`,
      });
    }
  });
  return out.sort((x, y) => String(y.created_at).localeCompare(String(x.created_at)));
}

// Cargas de exemplo nos treinos (alimenta o gráfico de evolução): sobem aos poucos até a carga atual da ficha
function withSeedLoads(seed) {
  const now = Date.now();
  seed.workout_logs = (seed.workout_logs || []).map((log) => {
    const sheet =
      seed.workout_sheets.find((w) => w.student_id === log.student_id && !w.is_template) ||
      seed.workout_sheets.find((w) => w.academy_id === log.academy_id && w.is_template);
    const items = sheet?.divisions?.[log.division] || [];
    const days = Math.max(0, Math.round((now - new Date(log.completed_at).getTime()) / 86400000));
    const factor = 1 - Math.min(days, 60) * 0.004;
    return {
      ...log,
      loads: items
        .filter((it) => Number(it.weight_kg) > 0)
        .map((it) => ({
          item_id: it.id,
          exercise_name: it.exercise_name,
          weight_kg: Math.round(Number(it.weight_kg) * factor * 2) / 2,
        })),
    };
  });
  return seed;
}

export function buildInitialSeedData() {
  const today = getTodayISO();
  const currentMonthKey = today.slice(0, 7);

  const daysAgoISO = (n) => {
    const dt = new Date(Date.now() - n * 24 * 60 * 60 * 1000);
    return dt.toISOString();
  };

  // Histórico de treinos de demonstração (alimenta a aba "Detalhes" do App do Aluno)
  const buildSeedWorkoutLogs = (studentId, studentName, academyId) => {
    const daysBack = [1, 2, 4, 5, 7, 8, 10, 12, 14, 15, 17, 19, 21, 22, 24, 26, 28, 29, 31, 33, 35, 36, 38, 40, 43, 45, 47, 50];
    const pattern = [
      { division: 'A', region: 'Pernas', exercises: 3 },
      { division: 'B', region: 'Costas', exercises: 2 },
      { division: 'C', region: 'Pernas', exercises: 2 },
    ];
    return daysBack.map((n, i) => {
      const p = pattern[i % pattern.length];
      const duration = (52 + ((i * 7) % 29)) * 60;
      const end = new Date();
      end.setDate(end.getDate() - n);
      end.setHours(18, (i * 11) % 50, 0, 0);
      const start = new Date(end.getTime() - duration * 1000);
      return {
        id: `wlog_seed_${studentId}_${i}`,
        academy_id: academyId,
        student_id: studentId,
        student_name: studentName,
        division: p.division,
        region: p.region,
        exercises_count: p.exercises,
        started_at: start.toISOString(),
        completed_at: end.toISOString(),
        duration_seconds: duration,
        calories: Math.round(5 * 84 * (duration / 3600)),
      };
    });
  };

  const academiesSeed = [
    {
      id: 'acad_olympus',
      name: 'Olympus Iron Club',
      slug: 'olympus-iron',
      cnpj: '34.812.901/0001-44',
      owner_name: 'Marcos Aurélio Ferraz',
      owner_phone: '11994128833',
      pix_key: 'financeiro@olympusiron.com.br',
      city_state: 'São Paulo / SP',
      saas_plan: 'titan',
      monthly_fee: 249.0,
      due_date: addDaysISO(today, 14),
      tolerance_days: 0,
      status: 'active',
      last_staff_login_at: daysAgoISO(0), // demo: último acesso da equipe
      active_students_count: 8,
      created_at: '2026-01-15T10:00:00Z',
    },
    {
      id: 'acad_sparta',
      name: 'Sparta Barbell Studio',
      slug: 'sparta-barbell',
      cnpj: '41.209.554/0001-19',
      owner_name: 'Renata Vasconcelos',
      owner_phone: '21988112233',
      pix_key: '21988112233',
      city_state: 'Rio de Janeiro / RJ',
      saas_plan: 'olympus',
      monthly_fee: 399.0,
      due_date: addDaysISO(today, 19),
      tolerance_days: 2,
      status: 'active',
      last_staff_login_at: daysAgoISO(2), // demo: último acesso da equipe
      active_students_count: 612,
      created_at: '2026-02-10T10:00:00Z',
    },
    {
      id: 'acad_titans',
      name: 'Titans CT Performance',
      slug: 'titans-ct',
      cnpj: '19.776.302/0001-80',
      owner_name: 'Henrique Bastos',
      owner_phone: '31997445566',
      pix_key: 'pix@titansct.com.br',
      city_state: 'Belo Horizonte / MG',
      saas_plan: 'spartan',
      monthly_fee: 149.0,
      due_date: addDaysISO(today, -4),
      tolerance_days: 0,
      status: 'overdue',
      last_staff_login_at: daysAgoISO(11), // demo: último acesso da equipe
      active_students_count: 118,
      created_at: '2026-03-04T10:00:00Z',
    },
    {
      id: 'acad_athena',
      name: 'Athena Sculpt Club',
      slug: 'athena-sculpt',
      cnpj: '52.104.889/0001-02',
      owner_name: 'Camila Queiroz Dias',
      owner_phone: '41991234567',
      pix_key: 'contato@athenasculpt.com.br',
      city_state: 'Curitiba / PR',
      saas_plan: 'titan',
      monthly_fee: 249.0,
      due_date: addDaysISO(today, 7),
      tolerance_days: 1,
      status: 'trial',
      last_staff_login_at: daysAgoISO(9), // demo: último acesso da equipe
      active_students_count: 64,
      created_at: '2026-10-28T10:00:00Z',
    },
    {
      id: 'acad_forja',
      name: 'Forja Fit Club',
      slug: 'forja-fit',
      cnpj: '28.441.903/0001-55',
      owner_name: 'Paulo Henrique Lima',
      owner_phone: '11977665544',
      pix_key: 'financeiro@forjafit.com.br',
      city_state: 'Campinas / SP',
      saas_plan: 'spartan',
      monthly_fee: 149.0,
      due_date: addDaysISO(today, -27),
      tolerance_days: 0,
      status: 'suspended',
      status_changed_at: daysAgoISO(12),
      churned_at: daysAgoISO(12),
      last_staff_login_at: daysAgoISO(30),
      active_students_count: 0,
      created_at: '2026-04-20T10:00:00Z',
    },
    {
      // 2ª unidade da Sparta (mesma dona, plano Olympus)
      id: 'acad_sparta_barra',
      name: 'Sparta Barbell · Barra',
      slug: 'sparta-barbell-barra',
      cnpj: '41.209.554/0002-08',
      owner_name: 'Renata Vasconcelos',
      owner_phone: '21988112233',
      pix_key: '21988112233',
      city_state: 'Rio de Janeiro / RJ',
      saas_plan: 'olympus',
      monthly_fee: 299.0,
      due_date: addDaysISO(today, 19),
      tolerance_days: 2,
      status: 'active',
      last_staff_login_at: daysAgoISO(1),
      active_students_count: 238,
      created_at: '2026-08-02T10:00:00Z',
    },
  ];

  const seed = {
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

    academies: academiesSeed,

    users: [
      {
        id: 'usr_super',
        academy_id: null,
        name: 'Comandante Héracles (Master SaaS)',
        email: 'master@heracles.app',
        password_plain: 'heracles2026',
        role: 'super_admin',
      },
      {
        id: 'usr_gym_admin',
        academy_id: 'acad_olympus',
        name: 'Marcos Aurélio Ferraz (Diretor)',
        email: 'direcao@olympusiron.com.br',
        password_plain: 'olympus123',
        role: 'gym_admin',
      },
      {
        id: 'usr_instructor',
        academy_id: 'acad_olympus',
        name: 'Prof. Rodrigo Santoro (Head Coach)',
        email: 'coach@olympusiron.com.br',
        password_plain: 'coach123',
        role: 'instructor',
      },
      {
        id: 'usr_sparta_owner',
        academy_id: 'acad_sparta',
        academy_ids: ['acad_sparta_barra'],
        name: 'Renata Vasconcelos (Dona · 2 unidades)',
        email: 'renata@spartabarbell.com.br',
        password_plain: 'sparta123',
        role: 'gym_admin',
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

    students: [
      {
        id: 'stu_1',
        academy_id: 'acad_olympus',
        instructor_id: 'usr_instructor',
        instructor_name: 'Prof. Rodrigo Santoro',
        name: 'Gabriel Costa Almeida',
        cpf: '41288930144',
        pin_password: '0144',
        phone: '11988214455',
        birth_date: '1997-04-12',
        medical_notes: 'Sem restrições articulares. Foco em densidade dorsal e peitoral superior.',
        plan_id: 'plan_mensal',
        plan_name: 'Mensal Iron',
        plan_price: 149.9,
        plan_duration_days: 30,
        due_date: addDaysISO(today, 18), // EM DIA
        workout_request: false,
        streak_count: 19,
        last_workout_at: daysAgoISO(1),
        active: true,
      },
      {
        id: 'stu_2',
        academy_id: 'acad_olympus',
        name: 'Beatriz Nogueira Prado',
        cpf: '38911244890',
        pin_password: '4890',
        phone: '11997123344',
        birth_date: '1999-09-23',
        medical_notes: 'Condromalácia patelar grau I no joelho direito — evitar cadeira extensora com carga máxima.',
        plan_id: 'plan_trimestral',
        plan_name: 'Trimestral Titan',
        plan_price: 389.7,
        plan_duration_days: 90,
        due_date: addDaysISO(today, -3), // ATRASADO (Demonstra bloqueio inteligente no Web App)
        workout_request: true,
        streak_count: 12,
        last_workout_at: daysAgoISO(4),
        active: true,
      },
      {
        id: 'stu_3',
        academy_id: 'acad_olympus',
        instructor_id: 'usr_instructor',
        instructor_name: 'Prof. Rodrigo Santoro',
        name: 'Lucas Mendonça Viana',
        cpf: '27765490812',
        pin_password: '0812',
        phone: '11991239988',
        birth_date: '1994-11-05',
        medical_notes: 'Ex-atleta de natação. Boa mobilidade escapular.',
        plan_id: 'plan_mensal',
        plan_name: 'Mensal Iron',
        plan_price: 149.9,
        plan_duration_days: 30,
        due_date: addDaysISO(today, 2), // VENCENDO EM 2 DIAS
        workout_request: false,
        streak_count: 8,
        last_workout_at: daysAgoISO(2),
        active: true,
      },
      {
        id: 'stu_4',
        academy_id: 'acad_olympus',
        name: 'Fernanda Ribeiro Tavares',
        cpf: '50199283765',
        pin_password: '3765',
        phone: '11984567711',
        birth_date: '1992-02-19',
        medical_notes: 'Treina às 06h30. Priorizar super-séries otimizadas.',
        plan_id: 'plan_anual',
        plan_name: 'Anual Olympus VIP',
        plan_price: 1290.0,
        plan_duration_days: 365,
        due_date: addDaysISO(today, 140), // EM DIA, PORÉM SUMIDA HÁ 14 DIAS
        workout_request: false,
        streak_count: 5,
        last_workout_at: daysAgoISO(14),
        active: true,
      },
      {
        id: 'stu_5',
        academy_id: 'acad_olympus',
        instructor_id: 'usr_instructor',
        instructor_name: 'Prof. Rodrigo Santoro',
        name: 'Rafael Albuquerque Rocha',
        cpf: '19488372655',
        pin_password: '2655',
        phone: '11993345566',
        birth_date: '1988-07-30',
        medical_notes: 'Lombalgia antiga controlada. Usar cinturão no Terra e Agachamento.',
        plan_id: 'plan_mensal',
        plan_name: 'Mensal Iron',
        plan_price: 149.9,
        plan_duration_days: 30,
        due_date: addDaysISO(today, -6), // ATRASADO
        workout_request: false,
        streak_count: 3,
        last_workout_at: daysAgoISO(8),
        active: true,
      },
      {
        id: 'stu_6',
        academy_id: 'acad_olympus',
        name: 'Juliana Paes Leme',
        cpf: '61233489011',
        pin_password: '9011',
        phone: '11976543210',
        birth_date: '2001-01-17',
        medical_notes: 'Iniciou novo protocolo de ênfase em glúteos e posteriores.',
        plan_id: 'plan_mensal',
        plan_name: 'Mensal Iron',
        plan_price: 149.9,
        plan_duration_days: 30,
        due_date: addDaysISO(today, 1), // VENCENDO AMANHÃ + PEDIU FICHA
        workout_request: true,
        streak_count: 24,
        last_workout_at: daysAgoISO(1),
        active: true,
      },
      {
        id: 'stu_7',
        academy_id: 'acad_olympus',
        instructor_id: 'usr_instructor',
        instructor_name: 'Prof. Rodrigo Santoro',
        name: 'Thiago Monteiro Neves',
        cpf: '73490122837',
        pin_password: '2837',
        phone: '11982231100',
        birth_date: '1995-06-08',
        medical_notes: 'Nenhuma restrição.',
        plan_id: 'plan_trimestral',
        plan_name: 'Trimestral Titan',
        plan_price: 389.7,
        plan_duration_days: 90,
        due_date: addDaysISO(today, 45), // EM DIA, PORÉM SUMIDO HÁ 12 DIAS
        workout_request: false,
        streak_count: 9,
        last_workout_at: daysAgoISO(12),
        active: true,
      },
      {
        id: 'stu_8',
        academy_id: 'acad_olympus',
        name: 'Larissa Machado Guedes',
        cpf: '84512900376',
        pin_password: '0376',
        phone: '11995567788',
        birth_date: '1996-12-03',
        medical_notes: 'Hipertrofia membros inferiores + core.',
        plan_id: 'plan_mensal',
        plan_name: 'Mensal Iron',
        plan_price: 149.9,
        plan_duration_days: 30,
        due_date: addDaysISO(today, 22), // EM DIA
        workout_request: false,
        streak_count: 31,
        last_workout_at: daysAgoISO(0),
        active: true,
      },
    ],

    payments: [
      {
        id: 'pay_1',
        academy_id: 'acad_olympus',
        student_id: 'stu_1',
        student_name: 'Gabriel Costa Almeida',
        description: 'Mensalidade (Mensal Iron) - Gabriel Costa Almeida',
        amount: 149.9,
        reference_due_date: today,
        month_key: currentMonthKey,
        payment_method: 'pix',
        paid_at: daysAgoISO(3),
      },
      {
        id: 'pay_2',
        academy_id: 'acad_olympus',
        student_id: 'stu_4',
        student_name: 'Fernanda Ribeiro Tavares',
        description: 'Renovação (Anual Olympus VIP) - Fernanda Ribeiro Tavares',
        amount: 1290.0,
        reference_due_date: today,
        month_key: currentMonthKey,
        payment_method: 'card',
        paid_at: daysAgoISO(5),
      },
      {
        id: 'pay_3',
        academy_id: 'acad_olympus',
        student_id: 'stu_7',
        student_name: 'Thiago Monteiro Neves',
        description: 'Mensalidade (Trimestral Titan) - Thiago Monteiro Neves',
        amount: 389.7,
        reference_due_date: today,
        month_key: currentMonthKey,
        payment_method: 'pix',
        paid_at: daysAgoISO(6),
      },
      {
        id: 'pay_4',
        academy_id: 'acad_olympus',
        student_id: 'stu_8',
        student_name: 'Larissa Machado Guedes',
        description: 'Mensalidade (Mensal Iron) - Larissa Machado Guedes',
        amount: 149.9,
        reference_due_date: today,
        month_key: currentMonthKey,
        payment_method: 'pix',
        paid_at: daysAgoISO(2),
      },
      {
        id: 'pay_5',
        academy_id: 'acad_olympus',
        student_id: null,
        student_name: 'Venda Balcão',
        description: 'Combo 2x Whey Isolado + Pré-Treino (Balcão)',
        amount: 420.0,
        reference_due_date: today,
        month_key: currentMonthKey,
        payment_method: 'pix',
        paid_at: daysAgoISO(1),
      },
      {
        id: 'pay_6',
        academy_id: 'acad_olympus',
        student_id: null,
        student_name: 'Venda Balcão',
        description: 'Pack Água Mineral + Isotônicos Recepção',
        amount: 96.0,
        reference_due_date: today,
        month_key: currentMonthKey,
        payment_method: 'cash',
        paid_at: daysAgoISO(0),
      },
    ],

    expenses: [
      {
        id: 'exp_1',
        academy_id: 'acad_olympus',
        title: 'Energia Elétrica & Climatização do Salão',
        category: 'fixed',
        amount: 680.0,
        month_key: currentMonthKey,
        paid_at: today,
      },
      {
        id: 'exp_2',
        academy_id: 'acad_olympus',
        title: 'Manutenção Preventiva Cabos de Aço & Polias',
        category: 'maintenance',
        amount: 340.0,
        month_key: currentMonthKey,
        paid_at: today,
      },
    ],

    exercises_catalog: buildExerciseCatalog(),
    catalog_version: CATALOG_VERSION,

    workout_sheets: [
      // Template 1 da Academia
      {
        id: 'tpl_hipertrofia_abcd',
        academy_id: 'acad_olympus',
        student_id: null,
        is_template: true,
        title: 'Protocolo Olímpico ABCD — Densidade & Força',
        goal: 'Hipertrofia Miofibrilar e Progressão de Carga',
        notes: 'Cadência controlada 3010. Descanso rigoroso pelo cronômetro do app.',
        divisions: {
          A: [
            {
              id: 'item_a1',
              exercise_name: 'Supino Inclinado com Halteres',
              muscle_group: 'Peitoral Superior',
              sets: 4,
              reps: '8 a 10',
              weight_kg: '32',
              rest_seconds: 90,
              notes: 'Escápulas firmes no banco a 30°',
            },
            {
              id: 'item_a2',
              exercise_name: 'Supino Reto com Barra Olímpica',
              muscle_group: 'Peitoral Médio',
              sets: 4,
              reps: '6 a 8',
              weight_kg: '80',
              rest_seconds: 120,
              notes: 'Toque controlado no esterno',
            },
            {
              id: 'item_a3',
              exercise_name: 'Crucifixo na Polia Alta (Crossover)',
              muscle_group: 'Peitoral Inferior',
              sets: 3,
              reps: '12 a 15',
              weight_kg: '25',
              rest_seconds: 60,
              notes: 'Pico de contração de 2s no final',
            },
            {
              id: 'item_a4',
              exercise_name: 'Tríceps Corda na Polia Alta',
              muscle_group: 'Tríceps',
              sets: 4,
              reps: '10 a 12',
              weight_kg: '35',
              rest_seconds: 60,
              notes: 'Cotovelos colados ao tronco',
            },
          ],
          B: [
            {
              id: 'item_b1',
              exercise_name: 'Puxada Alta Pronada Aberta',
              muscle_group: 'Dorsais',
              sets: 4,
              reps: '8 a 10',
              weight_kg: '75',
              rest_seconds: 90,
              notes: 'Iniciar movimento deprimindo as escápulas',
            },
            {
              id: 'item_b2',
              exercise_name: 'Remada Curvada Pronada com Barra',
              muscle_group: 'Dorsais / Espessura',
              sets: 4,
              reps: '8 a 10',
              weight_kg: '70',
              rest_seconds: 90,
              notes: 'Tronco estável a 45°',
            },
            {
              id: 'item_b3',
              exercise_name: 'Remada Baixa Triângulo',
              muscle_group: 'Dorsais',
              sets: 3,
              reps: '10 a 12',
              weight_kg: '65',
              rest_seconds: 75,
              notes: 'Alongar bem na fase excêntrica',
            },
            {
              id: 'item_b4',
              exercise_name: 'Rosca Direta na Barra W',
              muscle_group: 'Bíceps',
              sets: 4,
              reps: '10 a 12',
              weight_kg: '36',
              rest_seconds: 60,
              notes: 'Sem balanço lombar',
            },
          ],
          C: [
            {
              id: 'item_c1',
              exercise_name: 'Agachamento Livre na Gaiola Olímpica',
              muscle_group: 'Quadríceps & Core',
              sets: 4,
              reps: '6 a 8',
              weight_kg: '110',
              rest_seconds: 120,
              notes: 'Amplitude profunda abaixo de 90°',
            },
            {
              id: 'item_c2',
              exercise_name: 'Leg Press 45° Pesado',
              muscle_group: 'Quadríceps',
              sets: 4,
              reps: '10 a 12',
              weight_kg: '280',
              rest_seconds: 90,
              notes: 'Não travar os joelhos no topo',
            },
            {
              id: 'item_c3',
              exercise_name: 'Cadeira Extensora Unilateral',
              muscle_group: 'Quadríceps',
              sets: 3,
              reps: '12 a 15',
              weight_kg: '45',
              rest_seconds: 60,
              notes: 'Segurar 1s no topo de cada repetição',
            },
            {
              id: 'item_c4',
              exercise_name: 'Stiff com Barra Olímpica',
              muscle_group: 'Posteriores',
              sets: 4,
              reps: '8 a 10',
              weight_kg: '90',
              rest_seconds: 90,
              notes: 'Coluna neutra, projetar quadril para trás',
            },
          ],
          D: [
            {
              id: 'item_d1',
              exercise_name: 'Desenvolvimento Militar com Halteres',
              muscle_group: 'Deltoide Anterior',
              sets: 4,
              reps: '8 a 10',
              weight_kg: '28',
              rest_seconds: 90,
              notes: 'Descer até a linha das orelhas',
            },
            {
              id: 'item_d2',
              exercise_name: 'Elevação Lateral na Polia Baixa',
              muscle_group: 'Deltoide Lateral',
              sets: 4,
              reps: '12 a 15',
              weight_kg: '15',
              rest_seconds: 60,
              notes: 'Tensão contínua durante todo o arco',
            },
          ],
        },
        updated_at: new Date().toISOString(),
      },

      // Template 2 da Academia (Ênfase Inferior/Glúteos)
      {
        id: 'tpl_lower_sculpt',
        academy_id: 'acad_olympus',
        student_id: null,
        is_template: true,
        title: 'Escultura Inferior & Core ABC',
        goal: 'Ênfase em Glúteos, Posteriores e Estabilidade Articular',
        notes: 'Foco em conexão mente-músculo e cadência excêntrica lenta.',
        divisions: {
          A: [
            {
              id: 'item_la1',
              exercise_name: 'Elevação Pélvica na Máquina',
              muscle_group: 'Glúteos',
              sets: 4,
              reps: '8 a 10',
              weight_kg: '120',
              rest_seconds: 90,
              notes: 'Isometria de 2s no topo',
            },
            {
              id: 'item_la2',
              exercise_name: 'Stiff com Barra Olímpica',
              muscle_group: 'Posteriores',
              sets: 4,
              reps: '10 a 12',
              weight_kg: '65',
              rest_seconds: 90,
              notes: 'Alongamento máximo de isquiotibiais',
            },
            {
              id: 'item_la3',
              exercise_name: 'Mesa Flexora Deitada',
              muscle_group: 'Posteriores',
              sets: 4,
              reps: '12',
              weight_kg: '40',
              rest_seconds: 60,
              notes: 'Quadril colado no banco',
            },
          ],
          B: [
            {
              id: 'item_lb1',
              exercise_name: 'Puxada Alta Pronada Aberta',
              muscle_group: 'Dorsais',
              sets: 4,
              reps: '10 a 12',
              weight_kg: '45',
              rest_seconds: 60,
              notes: 'Postura escultural',
            },
            {
              id: 'item_lb2',
              exercise_name: 'Elevação Lateral na Polia Baixa',
              muscle_group: 'Ombros',
              sets: 4,
              reps: '12 a 15',
              weight_kg: '10',
              rest_seconds: 60,
              notes: 'Linha V-Taper',
            },
          ],
          C: [
            {
              id: 'item_lc1',
              exercise_name: 'Leg Press 45° Pesado',
              muscle_group: 'Quadríceps',
              sets: 4,
              reps: '10 a 12',
              weight_kg: '180',
              rest_seconds: 90,
              notes: 'Pés na largura dos ombros',
            },
          ],
        },
        updated_at: new Date().toISOString(),
      },
    ],

    assessments: [
      {
        id: 'ass_1',
        student_id: 'stu_1',
        weight_kg: 82.4,
        height_cm: 179,
        chest_cm: 106.5,
        waist_cm: 79.0,
        arm_cm: 40.2,
        thigh_cm: 61.0,
        assessed_at: '2026-08-10',
      },
      {
        id: 'ass_2',
        student_id: 'stu_1',
        weight_kg: 84.8,
        height_cm: 179,
        chest_cm: 109.2,
        waist_cm: 78.2,
        arm_cm: 41.8,
        thigh_cm: 63.4,
        assessed_at: '2026-11-01',
      },
    ],

    workout_logs: buildSeedWorkoutLogs('stu_1', 'Gabriel Costa Almeida', 'acad_olympus'),

    saas_invoices: buildSeedInvoices(academiesSeed, today),

    // aulas coletivas semanais (weekday: 0 = domingo)
    classes: [
      { id: 'cls_spin_seg', academy_id: 'acad_olympus', instructor_id: 'usr_instructor', name: 'Spinning', weekday: 1, start: '19:00', duration_min: 45, capacity: 20, instructor: 'Prof. Rodrigo', active: true },
      { id: 'cls_spin_qua', academy_id: 'acad_olympus', instructor_id: 'usr_instructor', name: 'Spinning', weekday: 3, start: '19:00', duration_min: 45, capacity: 20, instructor: 'Prof. Rodrigo', active: true },
      { id: 'cls_func_ter', academy_id: 'acad_olympus', name: 'Funcional', weekday: 2, start: '07:00', duration_min: 50, capacity: 15, instructor: 'Prof. Ana', active: true },
      { id: 'cls_func_qui', academy_id: 'acad_olympus', name: 'Funcional', weekday: 4, start: '07:00', duration_min: 50, capacity: 15, instructor: 'Prof. Ana', active: true },
      { id: 'cls_yoga_sab', academy_id: 'acad_olympus', name: 'Yoga', weekday: 6, start: '09:00', duration_min: 60, capacity: 12, instructor: 'Prof. Clara', active: true },
    ],
    class_bookings: [],
    checkins: [],

    // ranking do mês (demo): alunos que toparam aparecer
    ranking: [
      ['stu_3', 'Lucas M.', 15, 6],
      ['stu_6', 'Juliana L.', 13, 4],
      ['stu_2', 'Beatriz P.', 11, 3],
      ['stu_8', 'Larissa G.', 9, 2],
      ['stu_4', 'Fernanda T.', 6, 1],
      ['stu_7', 'Thiago N.', 4, 1],
    ].map(([id, name, workouts, streak]) => ({
      id, academy_id: 'acad_olympus', student_id: id, name, month_key: currentMonthKey, workouts, streak, opt_in: true, updated_at: daysAgoISO(1),
    })),

    // balcão: produtos e diária
    products: [
      { id: 'prd_agua', academy_id: 'acad_olympus', name: 'Água 500 ml', price: 4, category: 'drink', stock: 48, active: true },
      { id: 'prd_iso', academy_id: 'acad_olympus', name: 'Isotônico', price: 8, category: 'drink', stock: 24, active: true },
      { id: 'prd_barra', academy_id: 'acad_olympus', name: 'Barra de proteína', price: 12, category: 'food', stock: 30, active: true },
      { id: 'prd_whey', academy_id: 'acad_olympus', name: 'Dose de whey', price: 10, category: 'supplement', stock: null, active: true },
      { id: 'prd_diaria', academy_id: 'acad_olympus', name: 'Diária', price: 30, category: 'day_pass', stock: null, active: true },
    ],

    // cupons de matrícula
    coupons: [
      { id: 'cpn_bemvindo', academy_id: 'acad_olympus', code: 'BEMVINDO10', kind: 'percent', value: 10, max_uses: 0, uses: 0, expires_at: null, active: true },
    ],

    // pedidos de demonstração do site (funil de vendas do master)
    leads: [
      { id: 'lead_seed_1', name: 'Carla Menezes', gym_name: 'Força Total Fitness', city_state: 'Campinas/SP', students_count: '150 a 300', phone: '19987654321', plan_interest: 'Titan', status: 'new', created_at: daysAgoISO(1) },
      { id: 'lead_seed_2', name: 'Diego Ramos', gym_name: 'Box Ramos CrossTraining', city_state: 'Curitiba/PR', students_count: '50 a 150', phone: '41991234567', plan_interest: 'Spartan', status: 'contacted', created_at: daysAgoISO(6) },
      { id: 'lead_seed_3', name: 'Patrícia Lopes', gym_name: 'Academia Corpo em Ação', city_state: 'Recife/PE', students_count: '300 a 600', phone: '81988887777', plan_interest: 'Olympus', status: 'lost', lost_reason: 'Achou caro', created_at: daysAgoISO(21) },
    ],

    // comunicados do master para as academias
    announcements: [
      {
        id: 'ann_seed_1',
        title: 'Novo: Recepção com QR code',
        body: 'O aluno mostra o QR do app na entrada e a recepção vê na hora se está em dia. Abra Recepção no menu.',
        level: 'novidade',
        audience: 'all',
        active: true,
        created_at: daysAgoISO(1),
        expires_at: null,
      },
    ],

    // aviso de instabilidade (página de status)
    system_status: { level: 'ok', message: '', updated_at: null },
  };
  return withSeedLoads(seed);
}


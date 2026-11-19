# 🔥 HERACLES — Plano Mestre de Desenvolvimento (Arquitetura Firebase)

Este documento define o plano técnico executável para a construção do ecossistema **HERACLES** utilizando o **Google Firebase (Cloud Firestore + Firebase Auth + Cloud Storage + Transações Atômicas + Offline Persistence)** em conjunto com **React (Vite) + TailwindCSS + GSAP / Motion**.

---

## 1. Por Que Firebase é Ideal para o Ecossistema HERACLES

1. **Offline-First no Chão de Academia (`persistentLocalCache`):**
   * Academias frequentemente possuem pontos cegos de Wi-Fi/4G. Com o cache persistente do **Cloud Firestore**, o aluno abre sua ficha `A, B, C, D`, marca séries concluídas e edita cargas (`weight_kg`) com latência zero, sincronizando automaticamente em background.
2. **Ficha de Treino em 1 Leitura (Modelagem NoSQL Orientada a Documentos):**
   * Em vez de fazer múltiplos `JOINs` entre `workout_sheets`, `workout_items` e `exercises`, o documento `workout_sheets/{sheetId}` armazena o mapa das divisões (`A, B, C, D, E`) com seus itens embutidos. O celular do aluno carrega o treino inteiro em **1 única leitura de documento**.
3. **Desbloqueio e CMS em Tempo Real (`onSnapshot`):**
   * Quando a recepção clica em **`[ Confirmar PIX / Baixa ]`**, o listener `onSnapshot` no celular do aluno detecta a nova `due_date` no mesmo segundo e destrava a ficha na hora.
   * Quando o Super Admin edita um texto ou foto no CMS, a Landing Page atualiza ao vivo.
4. **Transações Atômicas (`runTransaction` & `writeBatch`):**
   * A **Baixa em 1 Clique** e o botão **Finalizar Treino de Hoje** rodam via `runTransaction` e `increment(1)` nativos do Firestore, garantindo consistência financeira entre o cadastro do aluno e o livro-caixa (`payments`).

---

## 2. Modelagem de Dados no Cloud Firestore (Multi-Tenant)

Estrutura de coleções e subcoleções projetada para isolamento Multi-Tenant, baixa contagem de leituras e alta velocidade nos filtros do Semáforo:

```text
firestore_root/
│
├── cms/
│   ├── settings (Documento Singleton)
│   │   ├── hero_badge: "SISTEMA OLÍMPICO ZERO CATRACA"
│   │   ├── hero_title: "ESCULPA O CAIXA E A RETENÇÃO DA SUA ACADEMIA."
│   │   ├── hero_subtitle: "..."
│   │   ├── hero_image_url: "https://..."
│   │   ├── promo_banner_text: "Condição de Lançamento: Implantação Gratuita"
│   │   ├── promo_banner_active: true
│   │   ├── price_spartan: 149.00
│   │   ├── price_titan: 249.00
│   │   ├── price_olympus: 399.00
│   │   └── updated_at: Timestamp
│   │
│   └── gallery/ (Subcoleção ou Coleção `cms_gallery/{photoId}`)
│       └── {photoId}: { title, category, image_url, display_order, created_at }
│
├── users/{uid} (Usuários Administrativos autenticados no Firebase Auth)
│   ├── uid: string
│   ├── academy_id: string | null   // null quando role == 'super_admin'
│   ├── name: string
│   ├── email: string
│   ├── role: "super_admin" | "gym_admin" | "instructor"
│   └── created_at: Timestamp
│
├── exercises_catalog/{exerciseId} (Biblioteca Global + Customizados)
│   ├── academy_id: string | null   // null = exercício padrão HERACLES
│   ├── name: "Supino Inclinado com Halteres"
│   ├── muscle_group: "Peitoral"
│   └── media_url: string | null
│
└── academies/{academyId} (Tenants do SaaS)
    ├── name: "Olympus Iron Club"
    ├── slug: "olympus-iron"
    ├── cnpj: "12.345.678/0001-90"
    ├── owner_name: "Marcos Aurelius"
    ├── owner_phone: "11999998888"
    ├── pix_key: "pix@olympusiron.com.br"
    ├── city_state: "São Paulo / SP"
    ├── saas_plan: "spartan" | "titan" | "olympus"
    ├── monthly_fee: 249.00
    ├── due_date: "2026-12-10"      // Formato ISO YYYY-MM-DD para comparação direta
    ├── tolerance_days: 3
    ├── status: "active" | "trial" | "overdue" | "suspended"
    ├── active_students_count: 142  // Atualizado via increment()
    ├── created_at: Timestamp
    │
    ├── plans/{planId} (Subcoleção)
    │   └── { name: "Mensal", duration_days: 30, price: 139.90, active: true }
    │
    ├── students/{studentId} (Subcoleção — Coração do Semáforo)
    │   ├── academy_id: string
    │   ├── name: "Gabriel Costa"
    │   ├── cpf: "12345678901"      // Somente dígitos para busca exata
    │   ├── pin_password: "8901"    // 4 últimos dígitos do CPF (ou hash/pin customizado)
    │   ├── phone: "11988887777"
    │   ├── birth_date: "1998-05-14"
    │   ├── medical_notes: "Condromalácia patelar leve no joelho direito"
    │   ├── plan_id: string
    │   ├── plan_name: "Mensal"
    │   ├── plan_price: 139.90
    │   ├── plan_duration_days: 30
    │   ├── due_date: "2026-11-09"  // YYYY-MM-DD
    │   ├── workout_request: false  // true = ⚡ Pediu Troca de Ficha
    │   ├── streak_count: 14        // 🔥 Contador de ofensiva
    │   ├── last_workout_at: Timestamp | null
    │   ├── active: true
    │   └── created_at: Timestamp
    │
    ├── payments/{paymentId} (Subcoleção — Entradas do DRE)
    │   ├── student_id: string | null // null para venda avulsa de balcão (Água/Whey)
    │   ├── student_name: string | null
    │   ├── description: "Mensalidade (Mensal) - Gabriel Costa"
    │   ├── amount: 139.90
    │   ├── reference_due_date: "2026-11-09"
    │   ├── month_key: "2026-11"    // Índice rápido para DRE do mês atual
    │   ├── payment_method: "pix" | "card" | "cash"
    │   ├── paid_at: Timestamp
    │   └── received_by: string
    │
    ├── expenses/{expenseId} (Subcoleção — Saídas do DRE)
    │   ├── title: "Manutenção Cabos Crossover"
    │   ├── category: "fixed" | "maintenance" | "personnel" | "other"
    │   ├── amount: 450.00
    │   ├── month_key: "2026-11"
    │   ├── paid_at: "2026-11-05"
    │   └── created_at: Timestamp
    │
    ├── workout_sheets/{sheetId} (Subcoleção — Fichas e Templates)
    │   ├── student_id: string | null // null quando is_template == true
    │   ├── is_template: boolean
    │   ├── title: "Hipertrofia Escultural ABCD"
    │   ├── goal: "Hipertrofia e Densidade Miofibrilar"
    │   ├── notes: "Cadência 3010 nos compostos."
    │   ├── divisions: {
    │   │     "A": [
    │   │       {
    │   │         id: "item_1",
    │   │         exercise_id: "ex_01",
    │   │         exercise_name: "Supino Inclinado com Halteres",
    │   │         muscle_group: "Peitoral",
    │   │         sets: 4,
    │   │         reps: "8-10",
    │   │         weight_kg: "34",
    │   │         rest_seconds: 90,
    │   │         notes: "Escápulas retraídas"
    │   │       }
    │   │     ],
    │   │     "B": [...],
    │   │     "C": [...],
    │   │     "D": [...]
    │   │   }
    │   └── updated_at: Timestamp
    │
    ├── workout_logs/{logId} (Subcoleção — Histórico de Presença)
    │   └── { student_id, student_name, division: "A", completed_at: Timestamp }
    │
    └── assessments/{assessmentId} (Subcoleção — Evolução Corporal)
        └── { student_id, weight_kg, height_cm, chest_cm, waist_cm, arm_cm, thigh_cm, assessed_at }
```

---

## 3. Operações Transacionais no Firebase (`src/services/firebaseOps.js`)

### A. Baixa em 1 Clique (`confirmStudentPayment`)
Executa via `runTransaction(db, async (tx) => ...)` garantindo que o caixa e o vencimento nunca fiquem dessincronizados:

```javascript
import { doc, collection, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';

export async function confirmStudentPayment(academyId, studentId, paymentMethod = 'pix', receivedBy = null) {
  const studentRef = doc(db, 'academies', academyId, 'students', studentId);
  const paymentRef = doc(collection(db, 'academies', academyId, 'payments'));

  return await runTransaction(db, async (tx) => {
    const studentSnap = await tx.get(studentRef);
    if (!studentSnap.exists()) throw new Error('Aluno não encontrado.');

    const student = studentSnap.data();
    const durationDays = Number(student.plan_duration_days || 30);
    const amount = Number(student.plan_price || 120);

    const today = new Date();
    const currentDue = new Date(`${student.due_date}T12:00:00`);
    const diffDays = Math.floor((today - currentDue) / (1000 * 60 * 60 * 24));

    // Regra de negócio: se atrasado > 15 dias, conta a partir de hoje; senão preserva o dia de vencimento
    const baseDate = diffDays > 15 ? today : currentDue;
    baseDate.setDate(baseDate.getDate() + durationDays);
    const newDueDate = baseDate.toISOString().slice(0, 10);
    const monthKey = today.toISOString().slice(0, 7);

    tx.update(studentRef, {
      due_date: newDueDate,
      active: true,
    });

    tx.set(paymentRef, {
      student_id: studentId,
      student_name: student.name,
      description: `Mensalidade (${student.plan_name || 'Mensal'}) - ${student.name}`,
      amount,
      reference_due_date: student.due_date,
      month_key: monthKey,
      payment_method: paymentMethod,
      paid_at: serverTimestamp(),
      received_by: receivedBy,
    });

    return { studentId, newDueDate, amount };
  });
}
```

### B. Finalizar Treino de Hoje (`finishStudentWorkout`)
Executa via `writeBatch` + `increment(1)` para funcionar instantaneamente mesmo com conexão instável no celular:

```javascript
import { doc, collection, writeBatch, increment, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';

export async function finishStudentWorkout(academyId, studentId, studentName, division) {
  const batch = writeBatch(db);
  const studentRef = doc(db, 'academies', academyId, 'students', studentId);
  const logRef = doc(collection(db, 'academies', academyId, 'workout_logs'));

  batch.update(studentRef, {
    streak_count: increment(1),
    last_workout_at: serverTimestamp(),
  });

  batch.set(logRef, {
    student_id: studentId,
    student_name: studentName,
    division,
    completed_at: serverTimestamp(),
  });

  await batch.commit();
}
```

---

## 4. Arquitetura de Pastas do Projeto (React + Vite + Firebase)

```text
HERACLES/
├── Docs/                                  # Documentação estratégica e arquitetural
├── public/
│   └── fonts/                             # KingExtraBoldRounded (.woff2 / .woff)
├── src/
│   ├── lib/
│   │   ├── firebase.js                    # Inicialização Firebase App + Firestore (persistentLocalCache) + Auth + Storage
│   │   └── seedFirestore.js               # Seeder em 1 clique com dados reais brasileiros
│   ├── services/
│   │   └── firebaseOps.js                 # Transações (Baixa 1-Clique, Streaks, DRE, CMS, Fichas)
│   ├── context/
│   │   └── AuthContext.jsx                # Sessão Firebase Auth (Gestão) + Sessão CPF (Aluno)
│   ├── components/
│   │   ├── ui/                            # Componentes Anti-IA + Skeletons espelhados (CLS = 0)
│   │   ├── layout/                        # Navegação rápida entre os 4 ambientes e seletor Demo
│   │   └── workouts/                      # Dock Cronômetro Flutuante, Inline Weight Editor
│   ├── pages/
│   │   ├── LandingPage.jsx                # Ambiente 1: Site Institucional Escultural (CMS Real-Time)
│   │   ├── MasterAdminPage.jsx            # Ambiente 2: Multi-Tenant SaaS, MRR e Editor CMS
│   │   ├── GymAdminPage.jsx               # Ambiente 3: DRE, Semáforo Zero Catraca, Baixa 1-Clique e Fichas
│   │   ├── StudentAppPage.jsx             # Ambiente 4: Web App Mobile (Trava PIX, Ficha A-E, Timer, Streak)
│   │   └── LoginPage.jsx                  # Portal de Acesso (Gestão por Email / Aluno por CPF)
│   ├── utils/
│   │   ├── formatters.js                  # Moeda BRL, CPF, Datas e gerador de link wa.me
│   │   └── semaphore.js                   # Cálculo derivado: Em Dia, Vencendo 3d, Atrasado, Sumido +10d
│   ├── index.css                          # Tokens #101010, #161616, #CCFF00 e tabular-nums
│   └── App.jsx                            # Roteamento principal
├── firestore.rules                        # Regras de Segurança Multi-Tenant do Cloud Firestore
├── .env.example                           # Variáveis VITE_FIREBASE_*
├── tailwind.config.js
├── vite.config.js
└── package.json
```

---

## 5. Roteiro de Execução em 4 Sprints (Firebase Edition)

### Sprint 1 — Fundação Visual, Firebase SDK, Seed Realista & Autenticação
* [x] Inicializar projeto **React + Vite + TailwindCSS + Lucide Icons + `firebase` + `gsap`**.
* [x] Configurar Design System **Brutalismo Escultural Olímpico** (`#101010`, `#161616`, `#FFFFFF`, `#CCFF00`, fonte `KingRounded` + `Plus Jakarta Sans`, `tabular-nums` obrigatório).
* [x] Configurar `src/lib/firebase.js` com suporte a cache offline (`persistentLocalCache`) e `src/lib/seedData.js` para popular automaticamente o Firestore caso o banco esteja vazio na primeira execução.
* [x] Criar `LoginPage.jsx` com acesso para **Super Admin**, **Direção da Academia** e **Web App do Aluno (CPF)**.

### Sprint 2 — Painel Operacional da Academia (`GymAdminPage`)
* [x] **Faixa Financeira e DRE em Tempo Real (`onSnapshot`):** Receita do Mês, Despesas da Unidade e Lucro Líquido em `#CCFF00` com `tabular-nums`, além de lançamento rápido de venda avulsa (Água/Suplementos) e despesas.
* [x] **Semáforo de Vencimentos (Zero Catraca):** Listagem densa com filtros instantâneos (*Em Dia*, *Vencendo 3d*, *Atrasados*, *Alunos Sumidos +10d* e *Pediu Troca de Ficha ⚡*).
* [x] **Baixa em 1 Clique (`runTransaction`):** Botão `[ Confirmar PIX / Baixa ]` que avança `due_date` e lança a entrada em `payments` instantaneamente.
* [x] **Cobrança e Retenção via WhatsApp:** Links `wa.me` automáticos com mensagem personalizada para inadimplentes (com chave PIX da unidade) e para alunos sumidos (+10 dias).

### Sprint 3 — Prescrição de Treinos & Web App Mobile do Aluno (`StudentAppPage`)
* [x] **Editor de Fichas (`A, B, C, D, E`) e Templates:** Montagem de treinos por divisão, clonagem de Templates prontos em 1 clique e baixa automática do alerta `workout_request`.
* [x] **Trava Inteligente de Inadimplência:** Exibição automática da tela de bloqueio com chave PIX copia-e-cola (`pix_key`) caso `due_date + tolerance_days < Hoje`, destravando em tempo real via `onSnapshot` assim que a recepção der baixa.
* [x] **Ficha Interativa no Celular:**
  * Check de série concluída com vibração tátil (`navigator.vibrate`).
  * Edição inline de carga (`weight_kg`) persistida no documento `workout_sheets`.
  * **Dock Flutuante de Cronômetro Regressivo** (`60s` / `90s` / `120s`) entre séries.
* [x] **Botão "Finalizar Treino de Hoje":** Executa `finishStudentWorkout` (`increment(1)` no 🔥 `streak_count` + registro em `workout_logs`).

### Sprint 4 — Painel Master Admin SaaS, CMS em Tempo Real & Site Institucional
* [x] **Painel Master Admin (`MasterAdminPage`):** Controle de academias clientes (*Spartan*, *Titan*, *Olympus*), cálculo de **MRR / ARR** e bloqueio/liberação de unidades em 1 clique.
* [x] **Editor CMS Visual ao Vivo:** Edição direta do documento `cms/settings` e da coleção `cms_gallery` refletindo sem reload na vitrine pública.
* [x] **Site Institucional Escultural (`LandingPage`):** Hero assimétrica em `KingRounded`, galeria de fotos escultural, demonstração interativa e tabela de preços sincronizada com o Firestore.
* [x] **Auditoria Multi-Viewport (`375x812` e `1440x900`):** Validação completa de Skeletons (`CLS = 0`), contraste e responsividade.



---

## 6. Protocolo Oficial Firebase CLI & Security Rules (`firebase-basics` & `firebase-firestore`)

Seguindo as skills oficiais do plugin Firebase instalado:

1. **Provisionamento via Firebase CLI (`npx -y firebase-tools@latest`):**
   * Seleção ou criação do projeto: `npx -y firebase-tools@latest use <PROJECT_ID>` ou `npx -y firebase-tools@latest projects:create`.
   * Inspeção da edição do banco: `npx -y firebase-tools@latest firestore:databases:list` (Standard vs Enterprise Edition).
   * Obtenção automática do `firebaseConfig` Web via CLI (`npx -y firebase-tools@latest apps:sdkconfig WEB`).
2. **Autoria de Regras de Segurança (`firestore.rules`):**
   * Toda criação ou modificação do arquivo `firestore.rules` será delegada obrigatoriamente ao subagente especialista **`firestore-rules-author`**, garantindo isolamento Multi-Tenant estrito por `academy_id`, proteção contra escalação de privilégio (`role`) e validação de schema nos documentos.
3. **Índices Compostos (`firestore.indexes.json`):**
   * Índices configurados para suportar filtros combinados do Semáforo (`active` + `due_date` + `last_workout_at`) e relatórios mensais do DRE (`month_key` + `paid_at DESC`).

---

## 7. Ambiente de Produção Ativo (Google Firebase)

* **Project ID:** `heracles-olympic-saas` (`HERACLES SaaS`)
* **Web App ID:** `1:960534177572:web:dc4c93dce88624a9eab5b1` (`heracles-web-app`)
* **Cloud Firestore Database:** `(default)` — Região `southamerica-east1` (São Paulo, Brasil)
* **URL Pública (Firebase Hosting CDN):** https://heracles-olympic-saas.web.app
* **Console do Projeto:** https://console.firebase.google.com/project/heracles-olympic-saas/overview


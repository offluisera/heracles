# 🔍 HERACLES — Análise Técnica, Arquitetura e Refinamento de Fluxos

Este documento consolida a auditoria técnica dos 8 documentos originais da pasta `Docs/`, registrando as decisões de stack, correções de modelagem do banco de dados (`MySQL 8.0+`), fluxos de autenticação Multi-Tenant, regras de negócio financeiras e arquitetura de software.

---

## 1. Decisões de Arquitetura Definidas

* **Stack Frontend:** React.js (Vite) + TailwindCSS + Lucide Icons + GSAP / Motion Primitives.
* **Stack Backend:** **Node.js (Express)** com API RESTful estruturada, conexão via pool (`mysql2/promise`) e validação de payloads.
* **Banco de Dados:** **MySQL 8.0+** (`heracles_db`) com suporte Multi-Tenant isolado por `academy_id`.
* **Autenticação:** JWT (`jsonwebtoken` + `bcryptjs`) com 2 fluxos distintos:
  1. **Gestão (`super_admin`, `gym_admin`, `instructor`):** Login via `email` + `senha`.
  2. **Web App do Aluno (`student`):** Login via `CPF` + `senha simples` (padrão inicial: 4 últimos dígitos do CPF), resolvendo o tenant pelo `slug` da academia ou seletor de unidade caso o mesmo CPF esteja matriculado em mais de uma academia.

---

## 2. Resumo Executivo dos 8 Documentos Originais

1. **`1_vis_o_geral_e_arquitetura_readme_md.md`:** Define a proposta de valor "Zero Catraca", substituindo bloqueios físicos por trava inteligente no Web App de treinos, Semáforo de Vencimentos na recepção, retenção gamificada (*streaks*) e painel Master Admin SaaS/CMS.
2. **`2_identidade_visual_e_ui_ux_design_system_md.md`:** Estabelece a estética **Brutalismo Escultural Olímpico** (`#101010` Carbon Black, `#161616` Card, `#FFFFFF` Texto Puro, `#CCFF00` Verde Neon Olímpico), tipografia display `King Extra Bold Rounded` e interface `Plus Jakarta Sans`/`Inter` com `tabular-nums` obrigatório.
3. **`3_banco_de_dados_sql_completo_database_schema_md.md`:** Script DDL contendo 13 tabelas divididas em 3 camadas:
   * **Camada 1 (SaaS & CMS):** `saas_academies`, `cms_settings`, `cms_gallery`.
   * **Camada 2 (Unidade):** `users`, `plans`, `students`, `payments`, `expenses`.
   * **Camada 3 (Treinos & Engajamento):** `exercises`, `workout_sheets`, `workout_items`, `workout_logs`, `assessments`.
4. **`4_roteiro_de_desenvolvimento_roadmap_mvp_md.md`:** Divide a entrega em 4 Sprints:
   * *Sprint 1:* Fundação Visual, Banco de Dados e Auth JWT.
   * *Sprint 2:* Painel Operacional da Academia (KPIs, Semáforo, Baixa 1 Clique, WhatsApp).
   * *Sprint 3:* Prescrição de Treinos (`A–E`, Templates) e Web App Mobile do Aluno (Trava PIX, Timer, Streaks).
   * *Sprint 4:* Painel Master Admin SaaS, CMS em Tempo Real, Landing Page e Testes E2E Playwright.
5. **`5_diretrizes_de_frontend_anti_ia_frontend_guidelines_md.md`:** Proíbe clichês de IA (gradientes roxos/azuis, Bento Grids vazios, dados "Lorem Ipsum", spinners circulares) e exige 5 estados por componente (`Default`, `Hover`, `Active`, `Focus-Visible`, `Skeleton`), física tátil (`active:scale-[0.98]`) e curvas rápidas (`140ms–200ms`).
6. **`6_pipeline_de_agentes_e_skills_skills_workflow_md.md`:** Organiza o processo em 4 fases: Concepção Visual, Arquitetura React/Skeletons (`CLS = 0`, estado derivado sem `useEffect` redundante), Física de Movimento (GPU-only, `stagger: 0.04`) e Auditoria Playwright (`375x812` e `1440x900`).
7. **`7_painel_master_admin_saas_cms_master_admin_saas_md.md`:** Detalha a governança Multi-Tenant (status `active`, `trial`, `overdue`, `suspended`), métricas de recorrência (MRR/ARR dos planos *Spartan* R$ 149, *Titan* R$ 249, *Olympus* R$ 399) e CMS Visual (Hero, Banner Promocional, Galeria e Preços).
8. **`8_painel_operacional_da_academia_gym_unit_admin_md.md`:** Especifica a operação de balcão: DRE (`Receita - Despesas = Lucro Líquido`), Semáforo de Vencimentos (4 filtros: *Em Dia*, *Vencendo 3d*, *Atrasados*, *Sumidos +10d*), baixa em 1 clique e alertas de troca de ficha (`workout_request = TRUE`).

---

## 3. Gaps Técnicos Identificados e Soluções Aprovadas

### 3.1. Chave PIX e Tolerância de Atraso por Academia (`saas_academies`)
* **Gap:** O Web App do aluno precisa exibir a chave PIX copia-e-cola da unidade quando bloqueado por inadimplência, e o Semáforo envia a chave PIX no WhatsApp, mas `saas_academies` não possuía coluna de PIX nem dias de tolerância.
* **Solução no Schema:**
  * Adicionar `pix_key VARCHAR(140) NULL` em `saas_academies`.
  * Adicionar `tolerance_days INT DEFAULT 0` em `saas_academies` para permitir que a academia configure quantos dias após `due_date` a ficha do aluno é bloqueada no celular.

### 3.2. Preços dos Planos SaaS no CMS (`cms_settings`)
* **Gap:** O Doc 7 exige edição ao vivo dos preços dos planos *Spartan*, *Titan* e *Olympus* exibidos na Landing Page, mas `cms_settings` só armazenava dados da Hero e do banner promocional.
* **Solução no Schema:**
  * Adicionar `price_spartan DECIMAL(10, 2) DEFAULT 149.00`, `price_titan DECIMAL(10, 2) DEFAULT 249.00` e `price_olympus DECIMAL(10, 2) DEFAULT 399.00` em `cms_settings`.

### 3.3. Performance no Filtro "Alunos Sumidos (+10 dias)" e Ofensivas (`students` & `workout_logs`)
* **Gap:** Calcular "Alunos Sumidos (+10 dias)" e a ofensiva atual (🔥 *streak*) via subquery em `workout_logs` para centenas de alunos a cada renderização da tabela gera gargalo de leitura.
* **Solução no Schema:**
  * Adicionar `last_workout_at DATETIME NULL` e `streak_count INT DEFAULT 0` diretamente em `students` (atualizados transacionalmente quando o aluno clica em *"Finalizar Treino de Hoje"*).
  * Criar índice composto `INDEX idx_student_completed (student_id, completed_at DESC)` em `workout_logs`.

### 3.4. Regra de Cálculo da Baixa em 1 Clique (`PATCH /api/students/:id/pay`)
* **Gap:** Ambiguidade sobre a data base ao avançar `+30`, `+90` ou `+365` dias.
* **Regra Definida:**
  * Se o aluno paga em dia ou com atraso dentro do ciclo atual (`DATEDIFF(CURDATE(), due_date) <= 15`), soma-se `duration_days` ao `due_date` atual (preservando o dia fixo de vencimento).
  * Se o aluno estava inativo/atrasado há mais de 15 dias (`DATEDIFF(CURDATE(), due_date) > 15`), soma-se `duration_days` a partir de `CURDATE()` (não cobrando retroativamente período não utilizado).
  * Toda baixa executa em **transação SQL (`BEGIN ... COMMIT`)**: insere registro em `payments` e atualiza `students.due_date`.

### 3.5. Resolução Multi-Tenant no Login do Aluno
* **Gap:** `students` possui `UNIQUE KEY unique_cpf_per_academy (academy_id, cpf)`.
* **Regra Definida:**
  * O endpoint `POST /api/auth/student/login` recebe `{ cpf, password, academy_slug? }`.
  * Caso o CPF exista em apenas 1 academia ativa, autentica diretamente e retorna o token JWT com `{ student_id, academy_id, role: 'student' }`.
  * Caso o CPF exista em mais de 1 academia e `academy_slug` não seja informado, a API retorna a lista de unidades vinculadas para seleção rápida em 1 toque.

---

## 4. Evolução do Schema SQL (`heracles_schema.sql` Refinado)

Abaixo estão os ajustes incrementais a serem consolidados na criação do banco de dados na Sprint 1:

```sql
-- Adições em saas_academies
ALTER TABLE saas_academies
  ADD COLUMN pix_key VARCHAR(140) NULL AFTER owner_phone,
  ADD COLUMN tolerance_days INT NOT NULL DEFAULT 0 AFTER due_date;

-- Adições em cms_settings
ALTER TABLE cms_settings
  ADD COLUMN price_spartan DECIMAL(10, 2) NOT NULL DEFAULT 149.00 AFTER promo_banner_active,
  ADD COLUMN price_titan DECIMAL(10, 2) NOT NULL DEFAULT 249.00 AFTER price_spartan,
  ADD COLUMN price_olympus DECIMAL(10, 2) NOT NULL DEFAULT 399.00 AFTER price_titan;

-- Adições em students
ALTER TABLE students
  ADD COLUMN streak_count INT NOT NULL DEFAULT 0 AFTER workout_request,
  ADD COLUMN last_workout_at DATETIME NULL AFTER streak_count;

-- Índices de alta performance para o Semáforo e Histórico
CREATE INDEX idx_students_semaphore ON students (academy_id, active, due_date, last_workout_at);
CREATE INDEX idx_payments_monthly ON payments (academy_id, paid_at);
CREATE INDEX idx_expenses_monthly ON expenses (academy_id, paid_at);
CREATE INDEX idx_workout_logs_student ON workout_logs (student_id, completed_at DESC);
```

---

## 5. Mapa de Endpoints da API REST (Node.js + Express)

### Autenticação (`/api/auth`)
* `POST /api/auth/login` — Login de `super_admin`, `gym_admin` e `instructor` (Email + Senha).
* `POST /api/auth/student-login` — Login do Aluno no Web App (CPF + Senha simples).
* `GET /api/auth/me` — Retorna sessão validada via JWT e dados do tenant atual.

### Camada 1: Master Admin SaaS & CMS (`/api/saas` & `/api/cms`)
* `GET /api/cms/public` — Dados públicos da Landing Page (`cms_settings` + `cms_gallery`).
* `PUT /api/cms/settings` — Atualiza textos da Hero, banner promocional e preços dos planos SaaS.
* `POST /api/cms/gallery` / `DELETE /api/cms/gallery/:id` — Gestão da galeria escultural.
* `GET /api/saas/dashboard` — KPIs globais (MRR, ARR, Academias Ativas, Total de Alunos) e listagem de tenants.
* `POST /api/saas/academies` — Cadastro de nova academia cliente + criação automática do usuário `gym_admin`.
* `PATCH /api/saas/academies/:id/status` — Alterna status (`active`, `trial`, `overdue`, `suspended`).

### Camada 2: Operação da Academia (`/api/gym`)
* `GET /api/gym/dashboard` — DRE do mês (`revenue`, `expenses`, `net_profit`), contadores do Semáforo e lista de alunos com status calculado (`ok`, `expiring`, `overdue`, `missing`).
* `POST /api/gym/students` / `PUT /api/gym/students/:id` — Matrícula e edição de alunos.
* `PATCH /api/gym/students/:id/pay` — **Baixa em 1 Clique** (registra em `payments` e avança `due_date`).
* `POST /api/gym/payments` — Lançamento de venda avulsa de balcão (água, suplementos).
* `POST /api/gym/expenses` / `DELETE /api/gym/expenses/:id` — Lançamento de despesas fixas/variáveis.
* `GET /api/gym/plans` / `POST /api/gym/plans` — Planos de matrícula da unidade.

### Camada 3: Prescrição de Treinos & Web App do Aluno (`/api/workouts` & `/api/student-app`)
* `GET /api/workouts/exercises` — Biblioteca global + exercícios da unidade.
* `GET /api/workouts/templates` / `POST /api/workouts/templates` — Templates prontos da academia.
* `GET /api/workouts/student/:studentId` / `PUT /api/workouts/student/:studentId` — Ficha de treino (`A–E`) do aluno e limpeza da flag `workout_request`.
* `GET /api/student-app/home` — Retorna status de adimplência (se `due_date + tolerance_days < CURDATE()`, retorna bloqueio + `pix_key`), ficha ativa (`A–E`), histórico de medidas (`assessments`) e ofensiva (`streak_count`).
* `PATCH /api/student-app/items/:itemId/weight` — Atualização inline de carga (`weight_kg`) pelo aluno.
* `POST /api/student-app/finish-workout` — Registra treino em `workout_logs`, atualiza `last_workout_at` e incrementa `streak_count`.
* `POST /api/student-app/request-sheet` — Marca `workout_request = TRUE` para alertar o instrutor.



---

## 6. Arquitetura de Pastas do Projeto (Monorepo Full-Stack)

```text
HERACLES/
├── Docs/                        # Documentação técnica e especificações
├── backend/                     # API RESTful Node.js + Express
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js            # Pool de conexão MySQL 8.0+ (mysql2/promise)
│   │   ├── middlewares/
│   │   │   ├── auth.js          # Validação JWT e injeção de req.user / req.academyId
│   │   │   └── roleGuard.js     # Controle de acesso (super_admin, gym_admin, instructor, student)
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── cms.routes.js
│   │   │   ├── saas.routes.js
│   │   │   ├── gym.routes.js
│   │   │   ├── workouts.routes.js
│   │   │   └── studentApp.routes.js
│   │   ├── database/
│   │   │   ├── schema.sql       # DDL completo MySQL 8.0+
│   │   │   └── seed.js          # Dados realistas brasileiros (Academias, Alunos, Exercícios, Treinos)
│   │   └── server.js            # Entrypoint Express
│   └── package.json
└── frontend/                    # Aplicação React (Vite + TailwindCSS + GSAP)
    ├── public/
    │   └── fonts/               # KingExtraBoldRounded (.woff2 / .woff)
    ├── src/
    │   ├── components/
    │   │   ├── ui/              # Primitivos com 5 estados + Skeletons espelhados (CLS = 0)
    │   │   ├── layout/          # Navegação e shells dos 4 ambientes
    │   │   └── workouts/        # Cronômetro flutuante, editor inline de carga, seletor A-E
    │   ├── pages/
    │   │   ├── LandingPage.jsx  # Ambiente 1: Vitrine Escultural integrada ao CMS
    │   │   ├── MasterAdmin.jsx  # Ambiente 2: Governança Multi-Tenant, MRR e Editor CMS
    │   │   ├── GymAdmin.jsx     # Ambiente 3: DRE, Semáforo Zero Catraca, Baixa 1-Clique e Fichas
    │   │   └── StudentApp.jsx   # Ambiente 4: PWA Mobile-First com Trava PIX, Treino e Streaks
    │   ├── services/
    │   │   └── api.js           # Cliente HTTP com interceptor JWT
    │   ├── index.css            # Tokens CSS, @font-face e utilitários tabular-nums
    │   └── App.jsx              # Roteamento e proteção de rotas por role
    └── package.json
```

---

## 7. Direção de Arte & Anatomia de Interface (`frontend-design`)

Seguindo as diretrizes de `frontend-design` e o Manifesto Anti-IA ([5_diretrizes_de_frontend_anti_ia_frontend_guidelines_md.md](file:///c:/xampp/htdocs/AluraProjects/HERACLES/Docs/5_diretrizes_de_frontend_anti_ia_frontend_guidelines_md.md)):

1. **Assinatura Visual Única ("Placar Olímpico de Precisão"):**
   * A interface opera como um cronógrafo suíço de levantamento olímpico: grades divididas por linhas de `1px` (`rgba(255, 255, 255, 0.08)`), números monoespaçados (`tabular-nums`) em alta legibilidade e o contraste seco entre o fundo carbono `#101010` e o bloco sólido `#CCFF00` com texto `#101010` em `font-extrabold`.
2. **Composição Assimétrica na Vitrine Institucional:**
   * Coluna esquerda (7 colunas): Manifesto monumental em `KingRounded`, métricas operacionais ao vivo e CTA direto.
   * Coluna direita (5 colunas): Fotografia escultural P&B de alto contraste com sobreposição de telemetria real (exemplo interativo da Ficha Mobile + Semáforo Financeiro).
3. **Alta Densidade Operacional nos Painéis (`GymAdmin` & `MasterAdmin`):**
   * Substituição de cards inchados por uma **Faixa Superior de Telemetria Financeira (DRE)** colada diretamente na **Tabela de Comando do Semáforo**.
   * Filtros instantâneos com contadores em tempo real (*Todos*, *Em Dia*, *Vencendo 3d*, *Atrasados*, *Sumidos +10d*, *Pediu Ficha ⚡*).
   * Ações de linha diretas: `[ Confirmar PIX ]`, `[ WhatsApp ]` e `[ Editar Ficha ]` visíveis sem necessidade de abrir submenus ocultos.
4. **Ergonomia de Polegar no Web App do Aluno (`375px`):**
   * Áreas de toque mínimas de `48x48px` para uso com frequência cardíaca alta entre séries.
   * Edição inline de carga (`weight_kg`) diretamente na linha do exercício.
   * Ao marcar uma série como concluída, o **Dock Flutuante do Cronômetro** inicia automaticamente a contagem regressiva (`60s` / `90s`) na base da tela sem bloquear a leitura do próximo exercício.

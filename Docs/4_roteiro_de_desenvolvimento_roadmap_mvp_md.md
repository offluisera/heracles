# 🚀 HERACLES — Roteiro de Desenvolvimento do MVP (4 Sprints)

Este roadmap organiza a construção da plataforma **HERACLES** em 4 etapas enxutas, priorizando o que gera valor imediato para vender o SaaS às academias e engajar os alunos.

---

## Sprint 1: Fundação Visual, Banco de Dados & Autenticação
* [x] Definição da marca **HERACLES.**, paleta (`#101010`, `#FFFFFF`, `#CCFF00`) e fonte *King Extra Bold Rounded*.
* [x] Modelagem do banco de dados Multi-Tenant (`DATABASE_SCHEMA.md` & Cloud Firestore).
* [x] Configuração do ambiente Frontend (React + Vite + TailwindCSS) com sistema de **Skeletons** padronizado.
* [x] Criação do Sistema de Autenticação Multi-Perfil:
  * Login do Super Admin e Direção (`email` + `senha`).
  * Login simplificado do Aluno no Web App (`CPF` + 4 últimos dígitos no primeiro acesso).

---

## Sprint 2: Painel Operacional da Academia (O Coração Financeiro)
* [x] **Faixa de KPIs com `tabular-nums`:** Receita do Mês, Despesas, Lucro Líquido e Inadimplentes.
* [x] **Semáforo de Vencimentos:** Listagem de alta densidade com filtros instantâneos (*Em Dia*, *Vencendo em 3 dias*, *Atrasados* e *Alunos Sumidos +10 dias*).
* [x] **Baixa em 1 Clique:** Transação `confirmStudentPayment` que registra a entrada em `payments` e avança o `due_date` do aluno (+30, +90 ou +365 dias).
* [x] **Cobrança e Retenção via WhatsApp:** Geração automática de links `wa.me` com mensagem amigável personalizada para vencimentos e alunos ausentes.

---

## Sprint 3: Prescrição de Treinos & Web App Mobile do Aluno
* [x] **Editor de Fichas (`A, B, C, D, E`):** Montagem rápida de treinos pela direção/instrutor e opção de clonar *Templates*.
* [x] **Trava Inteligente de Inadimplência:** No Web App do aluno, exibir tela de renovação com chave PIX copia-e-cola caso `due_date` esteja atrasado.
* [x] **Ficha Interativa no Celular:**
  * Check de exercício concluído com feedback tátil (`navigator.vibrate`).
  * Edição inline da carga (`weight_kg`) pelo próprio aluno.
  * **Cronômetro Flutuante de Descanso:** Timer regressivo entre séries.
* [x] **Botão "Finalizar Treino de Hoje":** Salva registro em `workout_logs`, incrementa o contador de ofensiva (🔥) e atualiza a data de última presença do aluno.

---

## Sprint 4: Painel Master Admin SaaS, CMS & Site Institucional
* [x] **Site Institucional Escultural:** Landing Page de alta conversão com estética Olímpica Dark/Neon.
* [x] **CMS Visual Integrado:** Tela no Master Admin para alterar textos da Hero, adicionar/remover fotos da galeria e controlar preços dos planos em tempo real.
* [x] **Gestão de Academias Assinantes (Tenants):** Cadastro de novas unidades, controle de MRR e botão de bloqueio/liberação de licença.
* [x] **Validação Multi-Viewport:** Validação mobile (`375px`) e desktop (`1440px`) garantindo zero quebra de layout.
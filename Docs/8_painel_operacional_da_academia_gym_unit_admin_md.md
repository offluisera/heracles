# 🏋️‍♂️ HERACLES Gym Admin — Painel Operacional da Academia

Este documento detalha o painel utilizado diariamente pelo **Dono da Academia, Recepcionista e Instrutores** de uma unidade assinante da **HERACLES**. O foco é **velocidade no balcão, redução drástica da inadimplência e retenção de alunos sem necessidade de catraca**.

---

## 1. Funcionalidades Operacionais da Academia

### A. Faixa Financeira e DRE em Tempo Real
* **Receita do Mês:** Soma automática de todas as mensalidades quitadas e vendas avulsas de balcão (água, isotônico, suplementos).
* **Despesas da Unidade:** Registro simples de contas fixas e variáveis (aluguel, energia elétrica, manutenção de equipamentos, equipe).
* **Lucro Líquido Real:** `Receita - Despesas` exibido com destaque em **Verde Neon (`#CCFF00`)** e alinhamento `tabular-nums`.

### B. O Semáforo de Vencimentos (Controle Zero Catraca)
Em vez de depender de bloqueios físicos caros, a recepção opera com 4 filtros inteligentes na lista de alunos:
1. 🟢 **Em Dia:** Mensalidade válida (`due_date >= Hoje`). O aluno tem acesso completo à sua ficha de treino no celular.
2. 🟡 **Vencendo (Próximos 3 dias):** Lista preventiva com botão **`[ Cobrar no WhatsApp ]`** que já abre a conversa com mensagem amigável e chave PIX da academia.
3. 🔴 **Atrasados (Inadimplentes):** Mensalidade vencida (`due_date < Hoje`). O Web App do aluno bloqueia a visualização da ficha de treino automaticamente até a regularização.
4. 👻 **Alunos Sumidos (+10 dias sem treinar):** Alunos que estão com o pagamento em dia, mas não clicaram em *"Finalizar Treino"* no Web App há mais de 10 dias — permitindo que a academia chame o aluno no WhatsApp antes que ele cancele a matrícula.

### C. Baixa de Pagamento em 1 Clique
* Ao receber o pagamento (PIX, Cartão ou Dinheiro), a recepção clica em **`[ Confirmar PIX / Baixa ]`** na linha do aluno.
* O sistema lança o valor no caixa do mês, avança a data de vencimento (`due_date`) em **+30 dias** (ou conforme o plano) e libera o Web App do aluno no mesmo instante.

### D. Gestão de Fichas de Treino & Alertas de Troca
* **Alerta de Solicitação:** Quando o aluno pede uma ficha nova pelo celular, um aviso **⚡ Pediu Troca de Ficha** aparece para o instrutor.
* **Prescrição Rápida (`A, B, C, D`):** Definição de exercícios, séries, repetições, carga sugerida (`kg`), tempo de descanso para o cronômetro (`60s`, `90s`) e observações técnicas.
* **Templates Prontos:** Aplicação de treinos-base em 1 clique para agilizar o atendimento de novos matriculados.
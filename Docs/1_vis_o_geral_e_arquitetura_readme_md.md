# ⚡ HERACLES — Gestão Olímpica de Academias & Web App Escultural

Sistema web SaaS moderno (ERP Multi-Tenant + PWA Mobile-First) voltado para academias, estúdios e centros de treinamento de alta performance. O foco da **HERACLES** é **eliminar burocracias de hardware (zero catraca/QR Code)**, automatizar o **controle de vencimentos pela direção** e **reter alunos** através de uma ficha de treino interativa e gamificada no celular.

---

## 🎯 Proposta de Valor

1. **Zero Atrito na Recepção:** Sem necessidade de instalar catracas caras ou leitores ópticos. O bloqueio e controle são feitos diretamente pelo status da mensalidade e acesso ao Web App de treinos.
2. **Foco no Caixa Real:** A direção bate o olho em um "Semáforo de Vencimentos", cobra inadimplentes com 1 clique via WhatsApp e controla entradas (mensalidades + vendas avulsas) vs. saídas (despesas fixas).
3. **Retenção e Engajamento ("Os 12 Trabalhos"):** O aluno abandona a ficha de papel, acompanha sua evolução de medidas corporais, usa cronômetro de descanso integrado e acumula ofensivas (*streaks* de treinos concluídos), enquanto a direção recebe alertas de "Alunos Sumidos" (+10 dias sem treinar).
4. **Governança SaaS & CMS:** Painel Master Admin exclusivo para o proprietário do software gerenciar academias clientes, controlar mensalidades do SaaS (MRR) e editar textos/fotos do Site Institucional em tempo real.

---

## 🛠️ Stack Tecnológica Recomendada

* **Frontend:** React.js (Vite) + TailwindCSS + Lucide Icons + GSAP / Motion Primitives.
* **Backend:** Node.js (Express) ou PHP 8.2+ (API RESTful).
* **Banco de Dados:** MySQL 8.0+.
* **Autenticação:** JWT (JSON Web Token) — Email/Senha para Super Admin e Direção; CPF/Senha simples para Alunos.

---

## 🧩 Os 4 Ambientes do Ecossistema HERACLES

### 1. Site Institucional (Vitrine SaaS)
* Estética **"Brutalismo Escultural Olímpico"** (`#101010`, `#FFFFFF`, `#CCFF00` e tipografia *King Extra Bold Rounded*).
* Galeria de imagens, textos da Hero e preços gerenciados ao vivo pelo CMS do Master Admin.

### 2. Painel Master Admin (Proprietário do SaaS)
* Gestão Multi-Tenant de academias assinantes (Ativar, bloquear por atraso, monitorar quantidade de alunos).
* Controle de Receita Recorrente Mensal (MRR) dos planos *Spartan*, *Titan* e *Olympus*.
* Editor CMS Visual para atualizar fotos e chamadas do site institucional sem mexer no código.

### 3. Painel da Academia (Direção & Instrutores)
* **Dashboard Financeiro & Retenção:** Receita do Mês vs. Despesas = Lucro Líquido em `tabular-nums`.
* **Semáforo de Alunos:** *Em dia*, *Vencendo nos próximos 3 dias*, *Atrasados* e *Alunos Sumidos (+10 dias)*.
* **Baixa em 1 Clique:** Confirmação de PIX/Cartão/Dinheiro que avança o vencimento (`due_date`) automaticamente (+30, +90 ou +365 dias).
* **Prescrição de Treinos com Templates:** Montagem de fichas (`A, B, C, D, E`), clonagem de modelos prontos e alerta de alunos que pediram troca de treino.

### 4. Web App do Aluno (Mobile-First / PWA)
* **Bloqueio Inteligente por Inadimplência:** Oculta a ficha caso a mensalidade esteja vencida além da tolerância, exibindo a chave PIX da unidade para renovação rápida.
* **Ficha Interativa & Cronômetro:** Marcação de séries concluídas, edição de carga (`kg`) pelo próprio aluno e timer regressivo flutuante entre séries.
* **Frequência Orgânica:** Botão *"Finalizar Treino de Hoje"* que alimenta o contador de constância (🔥) e o relatório de presença da academia.
# 👑 HERACLES Master Admin — Governança SaaS, Multi-Tenant & CMS Visual

Este documento especifica o painel exclusivo do **Proprietário da Plataforma HERACLES** (Super Admin). Através dele, você gerencia todas as academias clientes que assinam o seu sistema, controla as mensalidades do SaaS e edita o Site Institucional em tempo real.

---

## 1. Módulos do Painel Master Admin

### A. Gestão de Academias Clientes (Multi-Tenant)
* **Cadastro de Novas Academias:** Nome da academia, cidade/UF, CNPJ, nome do proprietário, WhatsApp da diretoria, slug de acesso (ex: `heracles.app/iron-temple`) e plano contratado.
* **Controle de Licenciamento e Status:**
  * 🟢 `Ativa`: Academia com mensalidade do software em dia.
  * 🔵 `Trial`: Período de avaliação gratuita para novos clientes.
  * 🔴 `Atrasada / Suspensa`: Permite bloquear temporariamente o acesso administrativo da academia inadimplente com 1 clique ou enviar lembrete de cobrança via WhatsApp.
* **Monitoramento de Escala:** Visualização de quantos alunos ativos cada academia possui dentro da plataforma.

### B. Faturamento SaaS & Métricas de Recorrência (MRR)
* **Planos Comerciais da HERACLES:**
  * **Plano Spartan (`R$ 149/mês`):** Até 150 alunos ativos + Semáforo Financeiro + Web App de Treinos.
  * **Plano Titan (`R$ 249/mês`):** Até 500 alunos ativos + Alerta de Alunos Sumidos + Evolução Corporal + Templates.
  * **Plano Olympus (`R$ 399/mês`):** Alunos ilimitados + Multi-Unidades + Relatórios DRE Avançados.
* **KPIs do SaaS:** Cálculo automático de **MRR (Receita Recorrente Mensal)**, **ARR (Receita Anualizada)**, **Total de Academias Ativas** e **Total de Alunos no Ecossistema**.

### C. CMS Visual do Site Institucional (Sem Tocar no Código)
O Super Admin pode alterar a vitrine pública da **HERACLES** a qualquer momento:
* **Editor da Seção Hero:** Alterar o Badge superior, o Título Principal (*Headline*), o Subtítulo explicativo e a Foto Escultural de Destaque (via URL de imagem com preview imediato).
* **Banner Promocional Global:** Ativar/desativar e editar a faixa de aviso no topo do site (ex: *"Condição de Lançamento: Implantação Gratuita para novas academias este mês"*).
* **Galeria Visual Escultural:** Adicionar novas fotos (com título, categoria e link da imagem) ou remover fotos existentes da vitrine pública.
* **Tabela de Preços Pública:** Reajustar o valor mensal dos planos *Spartan*, *Titan* e *Olympus* exibidos na Landing Page.
# HERACLES. — Resumão Executivo do Projeto

> **O que é:** SaaS B2B Multi-Tenant para gestão de academias integrado a um Web App Mobile-First (PWA) de treinos para alunos.  
> **Proposta Central:** Substituir catracas físicas caras (`R$ 8.500–R$ 18.000`) e fichas de papel por controle inteligente de acesso, cobrança PIX e retenção direto no celular do aluno.  
> **URL em Produção:** https://heraclesfit.com.br (VPS própria; o antigo heracles-olympic-saas.web.app só redireciona)  

---

## 1. A Ideia Central (`Zero Catraca Física`)

Ninguém treina hoje sem olhar o celular entre as séries. O **HERACLES.** transforma a própria **ficha digital de treino** na trava de inadimplência e no radar de retenção da academia:

1. **Aluno em Dia (`🟢`):** Abre o Web App no celular (sem precisar baixar nada na App Store / Google Play), visualiza sua ficha `A–E`, edita cargas em `kg`, usa o cronômetro regressivo de descanso e soma dias na sua ofensiva (`🔥 Streak`).
2. **Aluno Atrasado (`🔴`):** Assim que a mensalidade vence além da tolerância da unidade, o Web App **bloqueia a ficha de treino automaticamente** e exibe uma tela de renovação com a **Chave PIX Copia-e-Cola** da academia + botão para enviar o comprovante no WhatsApp da recepção.
3. **Baixa em 1 Clique no Balcão:** O operador da recepção clica em `[Confirmar PIX]`. No mesmo segundo:
   - O valor entra no **DRE Financeiro do mês** (Receita Bruta e Lucro Líquido).
   - O vencimento do aluno avança automaticamente (`+30`, `+90` ou `+365` dias).
   - A ficha de treino destrava na hora no celular do aluno.
4. **Radar Anti-Evasão (`👻 Sumidos +10 dias`):** Se um aluno está pagando em dia, mas fica mais de 10 dias sem finalizar treino no aplicativo, ele entra automaticamente no alerta de retenção da recepção para disparo de mensagem de acolhimento via WhatsApp antes que desanime e cancele.

---

## 2. Os 5 Ambientes do Sistema

| Rota | Arquivo Principal | Quem Utiliza | O que Entrega |
| :--- | :--- | :--- | :--- |
| **`/`** | `src/pages/LandingPage.jsx` | Visitantes e Donos de Academia | Página institucional completa com demonstração interativa de baixa PIX na Hero, matriz comparativa (*Catraca Física vs. HERACLES*), calculadora de impacto financeiro, anatomia interativa dos 3 pilares, galeria de unidades, planos (`Spartan`, `Titan`, `Olympus`), FAQ e assinatura monumental `HERACLES.`. |
| **`/gym`** | `src/pages/GymAdminPage.jsx` | Recepção, Diretor e Head Coach da Academia | **Semáforo de Vencimentos** (`🟢 Em Dia`, `🟡 Vencendo 3d`, `🔴 Atrasados`, `👻 Sumidos +10d`, `⚡ Pediu Ficha`), **DRE Financeiro em Tempo Real** com barra de margem líquida, vendas avulsas de balcão, despesas fixas, avaliação de medidas corporais e **Editor de Fichas A–E** com clonagem de templates em 1 clique. |
| **`/app`** | `src/pages/StudentAppPage.jsx` | Aluno (Mobile-First PWA no salão de musculação) | Ficha interativa por divisão (`Treino A / B / C / D / E`), barra de progresso da sessão, checkboxes táteis que acionam o **Cronômetro Flutuante de Descanso** (`60s`, `90s`, `120s`), edição inline de carga (`kg`), histórico de evolução corporal e trava automática com PIX Copia-e-Cola quando inadimplente. |
| **`/master`** | `src/pages/MasterAdminPage.jsx` | Dono do SaaS (`Super Admin Master`) | **Centro de Comando Global com 5 Módulos:**<br>1. **Tenants & Unidades:** Gestão de academias clientes, filtros B2B, edição de contrato e botão `[Operar Unidade]` (*Impersonation*).<br>2. **Faturamento B2B & MRR:** Receita recorrente por plano (`Olympus`, `Titan`, `Spartan`) e confirmação de faturas SaaS (`+30d`).<br>3. **Credenciais & Staff (RBAC):** Criação de logins de Diretores/Head Coaches e login rápido em 1 clique (`[Entrar como]`).<br>4. **Matriz Biomecânica Global:** Catálogo oficial de exercícios e distribuição de templates A–E entre academias.<br>5. **Studio CMS Ao Vivo:** Edição em tempo real de textos da Hero, banner promocional, preços dos planos e galeria com reordenação (`↑`/`↓`). |
| **`/login`** | `src/pages/LoginPage.jsx` | Alunos e Equipe Administrativa | Portal de autenticação dupla: **Área do Aluno** (CPF + 4 últimos dígitos) e **Direção & Staff** (E-mail corporativo + senha administrativa). |

---

## 3. Identidade Visual & Engenharia Kinetic

- **Direção de Arte:** **Brutalismo Escultural Olímpico** — estética de placar esportivo de alta precisão com fundo obsidiana (`#101010`, `#161616`, `#1F1F1F`), bordas estruturais de `1px`, zero cantos arredondados genéricos (`0px`), acento em **Verde Neon Olímpico (`#CCFF00`)** e alinhamento numérico vertical rigoroso (`tabular-nums`).
- **Sistema Kinetic (`60fps`):** Construído com **GSAP 3 + ScrollTrigger** (`src/components/ui/KineticComponents.jsx`), incluindo ticker sensível à velocidade do scroll (`KineticMarquee`), revelação tipográfica por palavra (`KineticText`), contadores digitais interpolados (`KineticNumber`), pílulas deslizantes (`translate3d`) e botões arquitetônicos com cortina interna + *Slot-Roll* (`KineticSlotLabel`).

---

## 4. Stack Tecnológica & Infraestrutura em Nuvem

- **Frontend:** `React 19` + `Vite 6` + `TailwindCSS` + `React Router v7` + `Lucide Icons`.
- **Motion:** `GSAP 3` + `ScrollTrigger`.
- **Backend Serverless & Cloud (Google Firebase):**
  - **Projeto GCP/Firebase:** `heracles-olympic-saas`
  - **Banco de Dados:** `Cloud Firestore` provisionado em `southamerica-east1` (São Paulo, Brasil) com cache offline multi-aba (`persistentLocalCache`) para funcionamento sem falhas mesmo quando o Wi-Fi/4G oscila no salão de musculação.
  - **Segurança:** Regras Multi-Tenant e RBAC implantadas em `firestore.rules` + índices compostos em `firestore.indexes.json`.
  - **Hospedagem:** VPS própria (Nginx/aaPanel) em https://heraclesfit.com.br; o Firebase Hosting antigo só redireciona para lá.


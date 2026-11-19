# HERACLES. — Resumo Geral do Projeto e Entregas Executadas

> **Status do Projeto:** Concluído e Publicado em Produção  
> **URL Pública (Firebase Hosting):** https://heracles-olympic-saas.web.app  
> **Projeto Google Cloud / Firebase:** `heracles-olympic-saas` (`southamerica-east1` — São Paulo)  
> **Direção de Arte:** Brutalismo Escultural Olímpico & Engenharia Kinetic 60fps

---

## 1. Visão Geral do Produto

**HERACLES.** é uma plataforma **SaaS B2B Multi-Tenant para Academias e Centros de Treinamento** combinada a um **Web App Mobile-First (PWA) para Alunos**, projetada em torno da tese operacional **Zero Catraca Física**.

Em vez de exigir R$ 8.500 a R$ 18.000 em catracas biométricas e manutenção mecânica, o sistema transfere o controle de acesso e retenção para o smartphone do próprio aluno:
- **Se o aluno está em dia:** sua ficha interativa A–E (séries, cargas editáveis em `kg` e cronômetro regressivo de descanso) fica liberada e incrementa seu contador de ofensivas (`🔥 Streak`) a cada treino finalizado.
- **Se a mensalidade vence além da tolerância da unidade:** o Web App oculta os exercícios automaticamente e exibe uma tela de renovação rápida com **Chave PIX Copia-e-Cola** e envio de comprovante em 1 clique para a recepção.
- **Se o aluno está adimplente mas ausente há +10 dias:** o **Radar Anti-Evasão** destaca o aluno na fila preventiva da recepção (`👻 Sumidos +10d`) para disparo de mensagem de acolhimento via WhatsApp antes que ocorra o cancelamento.

---

## 2. Direção de Arte & Sistema Visual (Brutalismo Escultural Olímpico)

O projeto rejeita templates SaaS genéricos (gradientes roxos/azuis, glassmorphism decorativo ou cards arredondados) e adota uma estética inspirada em placares olímpicos de cronometragem e arquitetura em aço/concreto:

| Token / Especificação | Valor / Implementação | Propósito no Produto |
| :--- | :--- | :--- |
| **Canvas Principal** | `#101010` (Obsidiana Olímpica) | Conforto visual em salões de musculação e economia de bateria em telas OLED |
| **Superfície / Bloco** | `#161616` e `#1F1F1F` | Elevação arquitetônica sem sombras difusas |
| **Bordas Estruturais** | `1px solid rgba(255, 255, 255, 0.08)` | Grid geométrico rigoroso (`0px` border-radius) |
| **Acento Primário** | `#CCFF00` (Verde Neon Olímpico) | Ações primárias, foco de teclado (`:focus-visible`), indicadores deslizantes e destaques de lucro/ofensiva |
| **Cores Semânticas do Semáforo** | `#10B981` (Em Dia), `#F59E0B` (Vencendo 3d / Sumido +10d), `#EF4444` (Atrasado / App Bloqueado) | Leitura de recepção em menos de 1 segundo |
| **Tipografia Display** | `KingRounded` / `Plus Jakarta Sans ExtraBold` (`800`, `-0.035em`) | Títulos monumentais sem estouro horizontal de viewport |
| **Tipografia Numérica** | `.num-tabular` (`font-variant-numeric: tabular-nums`) | Alinhamento vertical cirúrgico em valores em R$, CPF, datas, cargas em `kg` e cronômetros |

---

## 3. Engenharia de Motion Kinetic (GSAP 3 + ScrollTrigger em 60fps)

Centralizada em `src/components/ui/KineticComponents.jsx` e `src/index.css`, respeitando `prefers-reduced-motion: reduce`:

1. **`KineticMarquee`:** Ticker horizontal contínuo que reage em tempo real à velocidade e direção do scroll (`ScrollTrigger.getVelocity()`).
2. **`KineticText`:** Revelação tipográfica com máscara vertical palavra por palavra (`yPercent: 112 -> 0`, `rotateZ: 2 -> 0`, `power4.out`).
3. **`KineticMonumentalWordmark`:** Assinatura escultural gigante **`HERACLES.`** posicionada acima do rodapé institucional, com revelação por caractere via ScrollTrigger e compressão elástica (`scaleY`) + acento `#CCFF00` no hover individual de cada letra.
4. **`KineticNumber`:** Interpolação numérica 60fps estilo placar digital para valores financeiros (DRE, MRR, ARR, Simulador de Economia) e contadores de ofensiva (`🔥 Streak`).
5. **Botões Arquitetônicos Ancorados (`.btn-kinetic-primary`, `.btn-kinetic-secondary` + `KineticSlotLabel`):**
   - Mantêm a caixa do botão 100% travada no eixo do grid (sem oscilação magnética fora de alinhamento).
   - Executam varredura de cortina interna (`::before` com `scaleY` / `scaleX`) combinada com rolagem vertical dupla da tipografia (*Slot-Roll*) e deslocamento diagonal de ícone.
6. **Segmented Controls com Pílula Cinética Deslizante (`translate3d`):**
   - Implementados na vitrine de anatomia do sistema (`#arquitetura`), no login (`/login`), no Web App do Aluno (`/app` — abas e divisões A–E) e no Master Admin (`/master`), acompanhados de transições coreografadas em GSAP (`gsap.timeline` / `gsap.fromTo`) que eliminam trocas secas de estado.

---

## 4. Arquitetura Funcional das 4 Camadas Implementadas

### 4.1. Página Institucional Completa (`/`) — `src/pages/LandingPage.jsx`
- **Hero Assimétrica (7/5 Colunas):** Headline monumental editável via CMS, CTAs cinéticos, especificações em `tabular-nums` (`ZERO CATRACA`, `1 CLIQUE`, `+10 DIAS`) e **Placar Interativo ao Vivo** onde o visitante pode testar o botão `[Confirmar PIX]` e observar a receita e o lucro líquido subirem instantaneamente.
- **Seção 01 (`#tese`) — Matriz Comparativa & Calculadora de Caixa:** Tabela comparando *Catraca Física & Papel* vs. *Padrão Olímpico HERACLES*, seguida do simulador interativo de impacto financeiro (100, 250, 500 e 800 alunos).
- **Seção 02 (`#arquitetura`) — Anatomia do Ecossistema (1, 2 e 3):** Segmented control com pílula deslizante `#CCFF00` e transição coreografada GSAP entre:
  - *01. Semáforo & DRE Financeiro*
  - *02. Web App & Trava PIX* (com alternância ao vivo entre *Estado 1: Em Dia* e *Estado 2: Inadimplente*)
  - *03. Prescrição A–E & Retenção*
- **Seção 03 (`#fluxo`) — Ciclo Operacional em 4 Etapas:** Detecção Preventiva, Trava Inteligente no App, Baixa em 1 Clique e Desbloqueio Instantâneo.
- **Seção 04 (`#unidades`) — Galeria Escultural de Unidades Licenciadas:** Vitrine gerenciada pelo CMS em tempo real.
- **Seção 05 (`#planos`) — Licenciamento SaaS Transparente:** Planos **SPARTAN** (`R$ 149/mês`), **TITAN** (`R$ 249/mês` — Recomendado) e **OLYMPUS** (`R$ 399/mês`), com valores sincronizados com o CMS.
- **Seção 06 (`#faq`) — Perguntas Frequentes da Diretoria:** Acordeão técnico sobre operação sem catraca, PWA, funcionamento offline e retenção.
- **Assinatura Monumental `HERACLES.` + Rodapé Institucional Completo.**

### 4.2. Painel Operacional da Academia (`/gym`) — `src/pages/GymAdminPage.jsx`
- **Faixa de Telemetria DRE em Tempo Real:** Receita Bruta do Mês, Despesas da Unidade, Lucro Líquido Real e Atenção Imediata (Atrasados + Sumidos +10d), acompanhada da **Barra Cinética de Proporção Financeira (Margem Líquida vs. Comprometimento com Despesas)**.
- **Semáforo de Vencimentos & Retenção:** Filtros instantâneos (`Todos`, `🟢 Em Dia`, `🟡 Vencendo 3d`, `🔴 Atrasados`, `👻 Sumidos +10d`, `⚡ Pediu Troca de Ficha`) e busca por nome, CPF ou telefone.
- **Ações Operacionais em 1 Clique:**
  - `[Confirmar PIX]`: Lança a entrada no livro-caixa, avança a data de vencimento do aluno e destrava o Web App automaticamente.
  - `[WhatsApp]`: Abre conversa com mensagem personalizada de acordo com o status do aluno (cobrança preventiva, renovação com chave PIX ou acolhimento de aluno ausente).
  - `[Ficha]`: Abre o **Modal de Prescrição Biomecânica A–E** com clonagem de templates da academia em 1 clique.
  - `[Medidas]`: Registra avaliação antropométrica (peso, altura, peitoral, cintura, braço e coxa).
- **Modais com Entrada Cinética GSAP:** Nova Matrícula, Venda Avulsa de Balcão, Lançamento de Despesa, Prescrição de Ficha e Biometria.

### 4.3. Web App Mobile-First do Aluno (`/app`) — `src/pages/StudentAppPage.jsx`
- **Ergonomia de Polegar (`max-w-[460px]`):** Projetado para uso com uma mão no salão de musculação.
- **Trava Inteligente de Inadimplência:** Exibe alerta de mensalidade vencida, valor do plano, **Chave PIX Copia-e-Cola** da academia e botão direto para enviar comprovante na recepção.
- **Ficha do Dia Interativa:**
  - Pílula deslizante entre `Ficha do Dia` e `Medidas & Evolução`.
  - Seletor deslizante de divisões `TREINO A / B / C / D / E`.
  - Barra de progresso da sessão em tempo real.
  - Checkboxes táteis (`44x44px` mín.) que disparam automaticamente o **Cronômetro Flutuante de Descanso** (`60s`, `90s`, `120s`) com feedback vibratório (`navigator.vibrate`).
  - Edição inline de **Carga (`kg`)** salva instantaneamente.
  - Botão monumental `Finalizar Treino de Hoje` que incrementa a ofensiva (`🔥 Streak`) e atualiza a presença.
- **Histórico de Medidas & Evolução:** Comparativo automático de ganho de peso, peitoral e braço contraído entre avaliações.

### 4.4. Governança SaaS Multi-Tenant & CMS Visual (`/master`) — `src/pages/MasterAdminPage.jsx`
- **Métricas de Governança SaaS:** Cálculo automático de **MRR** (Receita Recorrente Mensal), **ARR** (Receita Anualizada), Academias Ativas e Total de Alunos no Ecossistema.
- **Gestão de Academias Clientes (Tenants):** Provisionamento de novas academias, controle de status (`🟢 Ativa`, `🔵 Trial`, `🟡 Atrasada`, `🔴 Suspensa`), liberação/suspensão em 1 clique e cobrança B2B via WhatsApp.
- **Editor CMS Visual Sem Código:** Edição ao vivo da Headline, Subtítulo, Badge, Foto Principal, Banner Promocional Global, Preços dos Planos (`Spartan`, `Titan`, `Olympus`) e Galeria Pública de Fotos.

### 4.5. Portal de Autenticação (`/login`) — `src/pages/LoginPage.jsx`
- Seletor com pílula deslizante entre **Área do Aluno** (CPF + 4 últimos dígitos) e **Direção & Staff** (E-mail corporativo + senha administrativa).

---

## 5. Infraestrutura Google Firebase Provisionada e Publicada

| Recurso Firebase | Identificador / Configuração | Status |
| :--- | :--- | :--- |
| **GCP / Firebase Project ID** | `heracles-olympic-saas` (`HERACLES SaaS`) | Ativo |
| **Firebase Web App** | `heracles-web-app` (`1:960534177572:web:dc4c93dce88624a9eab5b1`) | Registrado e configurado em `.env` |
| **Cloud Firestore Database** | `(default)` em `southamerica-east1` (São Paulo, Brasil) | Provisionado com persistência offline multi-aba |
| **Firestore Security Rules** | `firestore.rules` (Isolamento Multi-Tenant + RBAC) | Compilado e implantado |
| **Firestore Composite Indexes** | `firestore.indexes.json` (`students`, `payments`, `expenses`, `workout_sheets`) | Implantado |
| **Firebase Hosting** | `https://heracles-olympic-saas.web.app` | Build de produção publicado com cache imutável e rewrite SPA |

---

## 6. Estrutura de Arquivos Principais do Projeto

- **Documentação Técnica e Arquitetura:**
  - `Docs/9_analise_arquitetura_e_fluxos.md` — Análise completa das 4 camadas, modelo de dados e fluxos operacionais.
  - `Docs/10_plano_de_desenvolvimento_firebase.md` — Plano de engenharia e registro da implantação Firebase.
  - `Docs/11_resumo_geral_do_projeto_e_entregas.md` — Este documento consolidado.
- **Configuração Cloud & PWA:**
  - `firebase.json`, `.firebaserc`, `firestore.rules`, `firestore.indexes.json`, `.env`, `.env.example`
  - `public/manifest.webmanifest`, `public/heracles-icon.svg`
- **Código-Fonte (`src/`):**
  - `src/lib/firebase.js` — Inicialização resiliente do Firebase SDK + cache offline multi-aba (`persistentLocalCache`).
  - `src/lib/seedData.js` — Base de dados realista inicial para demonstração imediata.
  - `src/context/HeraclesContext.jsx` — Motor reativo Multi-Tenant com transações atômicas (`runTransaction` e `writeBatch`) e sincronização em tempo real (`onSnapshot`).
  - `src/components/ui/KineticComponents.jsx` — Biblioteca de componentes Kinetic (`KineticMarquee`, `KineticText`, `KineticMonumentalWordmark`, `KineticNumber`, `KineticSlotLabel`).
  - `src/components/layout/TopCommandBar.jsx` — Barra superior de comando e telemetria Cloud Sync.
  - `src/pages/LandingPage.jsx` — Página institucional completa.
  - `src/pages/GymAdminPage.jsx` — Painel operacional da academia (Semáforo, DRE e Prescrição A–E).
  - `src/pages/StudentAppPage.jsx` — Web App Mobile-First do aluno (Ficha interativa, Timer e Trava PIX).
  - `src/pages/MasterAdminPage.jsx` — Governança SaaS Multi-Tenant e CMS Visual.
  - `src/pages/LoginPage.jsx` — Portal de acesso criptografado.

---

## 7. Comandos Rápidos de Manutenção e Deploy

```powershell
# 1. Rodar servidor de desenvolvimento local (http://localhost:5173)
npm run dev

# 2. Gerar bundle otimizado de produção em dist/
npm run build

# 3. Publicar atualização no Firebase Hosting + Regras do Firestore
npx firebase-tools@latest deploy --only hosting,firestore:rules,firestore:indexes --project heracles-olympic-saas
```


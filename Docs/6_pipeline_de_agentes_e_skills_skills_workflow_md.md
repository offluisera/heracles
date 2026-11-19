# 🧠 HERACLES — Pipeline de Skills & Engenharia de Design

Este documento estabelece o protocolo obrigatório de uso das **Agent Skills (`skills.sh`)** para que cada tela do ecossistema **HERACLES** seja construída com direção de arte autoral, performance de nível Vercel e física de animação refinada.

---

## 🔗 Encadeamento Oficial das Skills (As 4 Fases de Execução)

Todo novo componente, página ou funcionalidade deve passar sequencialmente pelas 4 fases abaixo:

### Fase 1: Concepção Visual & Direção de Arte
**Skills Ativas:**
* `design-taste-frontend` (`https://www.skills.sh/leonxlnx/taste-skill/design-taste-frontend` | `https://www.tasteskill.dev/`)
* `impeccable-design` (`https://www.skills.sh/majinmagros/magros.ai-skills/impeccable-design`)
* `frontend-design` (`https://www.skills.sh/anthropics/skills/frontend-design`)

**Regras de Execução na Fase 1:**
1. **Tensão Assimétrica e Hierarquia:** No site institucional da **HERACLES**, usar tipografia monumental à esquerda contrabalançada por dados técnicos, métricas em `tabular-nums` e fotografia escultural de alto contraste à direita.
2. **Textura e Profundidade Sutil:** Utilizar bordas ultrafinas de `1px` (`rgba(255,255,255,0.07)`), superfícies em camadas (`#101010` $\rightarrow$ `#161616` $\rightarrow$ `#1F1F1F`) e iluminação direcional no topo dos cards (`border-t border-white/15`).
3. **Uso Cirúrgico do Verde Neon (`#CCFF00`):** Reservado para ações primárias, indicadores de status positivo e detalhes de identidade visual.

---

### Fase 2: Arquitetura de Componentes, Skeletons & Performance React
**Skills Ativas:**
* `ui-skills` (`https://www.ui-skills.com/`)
* `vercel-react-best-practices` (`https://www.skills.sh/vercel-labs/agent-skills/vercel-react-best-practices`)

**Regras de Execução na Fase 2:**
1. **Skeletons Obrigatórios (Zero Layout Shift / CLS = 0):**
   * Nunca exibir telas em branco ou spinners circulares isolados.
   * Cada card de KPI, linha de tabela de alunos, galeria de fotos do CMS e ficha de treino deve possuir um **Skeleton Espelhado** com as mesmas dimensões exatas do conteúdo real (`animate-pulse bg-white/[0.05]`).
2. **Prevenção de Waterfalls e Re-renders:**
   * Estado derivado calculado diretamente durante o render (somatório de DRE, cálculo de MRR do SaaS e filtros do Semáforo de Vencimentos) sem `useEffect` desnecessário.
3. **Acessibilidade e Ergonomia (`ui-skills`):**
   * Navegação por teclado fluida, estados `:focus-visible` nítidos em `#CCFF00` e áreas de toque mínimas de `44x44px` no Web App Mobile do aluno.

---

### Fase 3: Polimento, Física Tátil & Coreografia de Movimento
**Skills Ativas:**
* `emil-design-eng` (`https://www.skills.sh/emilkowalski/skills/emil-design-eng`)
* `gsap-best-practices` (`https://www.skills.sh/jackkkonggg/config/gsap-best-practices`)

**Regras de Execução na Fase 3:**
1. **Princípios de Emil Kowalski (`emil-design-eng`):**
   * **Frequência Determina Velocidade:** Interações repetidas dezenas de vezes ao dia (confirmar PIX, trocar de Treino A para B, marcar série concluída) devem ser **ultra-rápidas (`140ms–180ms`)** com curva `cubic-bezier(0.22, 1, 0.36, 1)`.
   * **Feedback Tátil:** Todo botão interativo comprime sutilmente no clique (`active:scale-[0.98]`).
2. **Diretrizes GSAP (`gsap-best-practices`):**
   * Animações exclusivas em propriedades aceleradas por GPU (`transform: translate3d`, `scale`, `opacity`) e uso de `stagger: 0.04` na revelação pós-Skeleton.

---

### Fase 4: Validação Automatizada e Auditoria Visual
**Skill Ativa:**
* `playwright-cli` (`https://www.skills.sh/microsoft/playwright-cli/playwright-cli`)

**Checklist de Validação via Playwright CLI:**
1. **Teste Multi-Viewport:** Validar `375x812` (Web App do Aluno em uso na academia) e `1440x900` (Painel da Recepção e Master Admin).
2. **Auditoria de Skeletons:** Simular latência de rede para garantir transição suave entre Skeleton e dados reais sem deslocamento de layout.
3. **Fluxo E2E Completo:** Edição no CMS do Master Admin refletindo na Landing Page + Baixa de mensalidade na Academia desbloqueando o Web App do Aluno.
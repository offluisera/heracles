# HERACLES. — Redesenho da página `/master`

> **Objetivo:** transformar o "Master Command" de um painel decorativo e misturado em uma **ferramenta de trabalho** para o dono do SaaS: ver a saúde do negócio em 5 segundos, achar um cliente em 2 cliques e agir sem medo de clicar errado.
>
> **Base desta análise:** print da aba `01 Tenants & Unidades` (única tela que vi renderizada) + leitura do código de `MasterAdminPage.jsx` (2.313 linhas, 5 módulos em um único componente, ~25 `useState`). As abas 02–05 foram avaliadas só pelo código. **Antes de implementar, vale tirar prints delas** para confirmar os pontos da seção 2.5.

---

## 1. Diagnóstico: por que parece "feio e bagunçado"

O visual (obsidiana + verde neon + bordas retas) é bom e tem identidade. O problema **não é estético, é de hierarquia e de informação**. Pontos concretos vistos no print:

### 1.1 A primeira tela não mostra dado nenhum
Em 686 px de altura, a tabela de academias só começa quase no rodapé. Tudo acima dela é "casca": barra superior, título gigante, 4 botões, 4 KPIs, barra de planos, 5 abas, filtros. **O dono abre a página e não vê um único cliente.**

### 1.2 Tudo grita ao mesmo tempo (sem hierarquia)
- O verde neon aparece em **8 lugares** na mesma tela: eyebrow, botão "Provisionar", aba ativa, valor do MRR, ícones, ponto do "cache local", pontinhos da legenda, barra de planos. Quando tudo é destaque, nada é.
- Quase todo texto está em **CAIXA ALTA com espaçamento largo** (abas, cabeçalhos, botões, labels). Maiúsculas em excesso cansam e reduzem a leitura.
- O título "HERACLES MASTER COMMAND." ocupa 2 linhas em fonte enorme só para repetir o que o menu já diz.

### 1.3 Ações perigosas ao lado de ações inofensivas
`Restaurar Seed` (apaga e recria todos os dados) está na mesma linha, com o mesmo peso visual, de `Ver Site Público` e `Exportar Backup`. Um clique errado destrói a base. Não há separação nem confirmação visível.

### 1.4 Navegação misturada
- A barra superior mistura **ambientes diferentes** como se fossem iguais: `Painel da Academia`, `Web App do Aluno` e `Governança SaaS`.
- O selo **"2"** em "Painel da Academia" é a contagem de pedidos de ficha de **alunos de uma academia**. Isso não é informação do dono do SaaS; é ruído.
- `Cache local ativo` é um estado técnico exibido como botão de destaque no topo.
- `Site Institucional` e `Encerrar Sessão` têm um estilo de botão diferente (maiores, texto em 2 linhas) do resto da barra.

### 1.5 Cinco assuntos diferentes na mesma tela
As abas `01–05` misturam **três domínios** que têm usuários e frequência de uso diferentes:

| Domínio | Abas | Frequência |
|---|---|---|
| **Operação de clientes** | 01 Tenants, 02 Faturamento B2B | Diária |
| **Acesso e segurança** | 03 Credenciais & Staff | Eventual |
| **Produto e conteúdo** | 04 Matriz Biomecânica, 05 Studio CMS | Raro |

Tudo vive em uma única página, um único componente e uma única barra de abas com rótulo truncado (`FATURAMENTO B2B & ...`).

### 1.6 KPIs que não ajudam a decidir
- **MRR e ARR** lado a lado: ARR é só MRR × 12 (redundante).
- **"Ecossistema Global: 802"** mistura alunos, exercícios e operadores no mesmo card.
- **"Saúde das licenças: 2/4"** é o KPI mais útil, mas é o mais discreto, e não diz **quanto dinheiro está em risco**.
- A barra de distribuição por plano está solta, longe dos números a que se refere.

### 1.7 A tabela tenta dizer tudo
7 colunas, cada uma com dois assuntos (`Plano & Mensalidade`, `Base & Tolerância`, `Proprietário & Cidade`...). Dados de cadastro (CNPJ, slug, tolerância) disputam espaço com dados de decisão (vencimento, status).

---

## 2. Princípios do novo design

1. **Dado primeiro, enfeite depois.** A primeira dobra deve mostrar KPIs úteis **e as primeiras linhas da tabela**.
2. **Uma cor de ação.** Verde neon só para: botão primário, item ativo do menu e foco. Status usa cores semânticas próprias (verde/âmbar/vermelho/azul).
3. **Um assunto por tela.** Cada módulo vira uma rota própria.
4. **Detalhe sob demanda.** Linha da tabela mostra o essencial; o resto abre num painel lateral.
5. **Perigo isolado.** Ações destrutivas ficam fora do caminho, com confirmação explícita.
6. **Maiúsculas só em micro-rótulos.** Títulos, botões e tabela em caixa normal.
7. **Mantém a identidade:** `#101010 / #161616 / #1F1F1F`, bordas de 1 px, cantos retos, acento `#CCFF00`, `tabular-nums`, fonte display só em título e números grandes.

---

## 3. Nova arquitetura de informação

### 3.1 Estrutura de rotas

```
/master                 → redireciona para /master/visao-geral
/master/visao-geral     → resumo do negócio (KPIs + alertas)
/master/academias       → lista de tenants (ex-aba 01)
/master/faturamento     → MRR, faturas B2B (ex-aba 02)
/master/equipe          → credenciais & RBAC (ex-aba 03)
/master/catalogo        → matriz biomecânica (ex-aba 04)
/master/site            → studio CMS (ex-aba 05)
/master/configuracoes   → backup, restaurar seed (zona de perigo)
```

> **Atenção técnico:** em `App.jsx`, a rota precisa virar `path="/master/*"` (com `ProtectedRoute` mantido) e o `MasterAdminPage` passa a usar `<Routes>` aninhadas.

### 3.2 Layout: menu lateral fixo no lugar das abas

Desktop (≥ 1024 px):

```
┌──────────────┬──────────────────────────────────────────────────────┐
│ HERACLES.    │  Academias                          [+ Nova academia]│
│ Master       │  ───────────────────────────────────────────────────  │
│              │  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐         │
│ ▸ Visão geral│  │ MRR    │ │ Em     │ │ Vencem │ │ Alunos │         │
│ ● Academias  │  │ 797,00 │ │ risco  │ │ em 7d  │ │  802   │         │
│   Faturamento│  │        │ │ 249,00 │ │   1    │ │        │         │
│   Equipe     │  └────────┘ └────────┘ └────────┘ └────────┘         │
│   Catálogo   │                                                      │
│   Site       │  [Todas 4] [Ativas 2] [Trial 1] [Atrasadas 1]  🔍 ... │
│              │  ───────────────────────────────────────────────────  │
│ ───────────  │  Academia          Plano      Alunos  Vence   Status  │
│   Config.    │  Olympus Iron      Olympus     312    em 12d  ● Ativa │
│   Sair       │  Titan Gym         Titan       180    há 5d   ● Atras.│
│              │  …                                                   │
└──────────────┴──────────────────────────────────────────────────────┘
```

Mobile (< 1024 px): menu vira barra inferior com 5 ícones + "Mais"; tabela vira lista de cards.

### 3.3 Barra superior: só o essencial
- **Esquerda:** nome da seção atual (ex.: "Academias").
- **Direita:** botão primário da seção (ex.: `+ Nova academia`) e menu de usuário.
- **Removidos da barra:** selo "2", `Painel da Academia` e `Web App do Aluno` como itens de navegação.
- **`Cache local ativo`** vira um pontinho de status discreto com tooltip no rodapé do menu lateral ("Sincronizado" / "Offline — alterações pendentes").
- **`Site institucional`/`Ver site público`** vira um link simples no rodapé do menu.

### 3.4 Operar uma unidade (impersonation) com contexto claro
Hoje o botão `[Operar Unidade]` troca a sessão sem deixar claro **em que contexto** o usuário está. Novo comportamento:

- Ao operar uma academia, mostrar uma **faixa fixa no topo** (âmbar): `Você está operando: Olympus Iron · Voltar ao Master`.
- `Painel da Academia` e `Web App do Aluno` só aparecem **dentro** desse contexto (viram atalhos da faixa).
- Registrar quem operou qual unidade e quando (log simples; vira auditoria real quando houver Firebase Auth).

---

## 4. Especificação por tela

### 4.1 Visão geral (nova) — "como está o negócio hoje?"

KPIs (4 cards compactos, altura ~96 px):

| Card | Valor | Texto de apoio |
|---|---|---|
| **MRR** | `R$ 797,00` (único número em verde) | "ARR projetado: R$ 9.564" (como apoio, não card) |
| **Receita em risco** | soma das mensalidades das licenças atrasadas/suspensas | "1 academia atrasada" |
| **Vencem em 7 dias** | contagem de licenças | link "Ver lista" |
| **Alunos na plataforma** | total | "em 4 academias" |

Abaixo, **uma lista de "Atenção agora"** (máx. 5 itens), ordenada por urgência:

```
● Titan Gym — licença vencida há 5 dias · R$ 249,00     [Cobrar] [Abrir]
● Spartan Box — vence em 2 dias                        [Abrir]
● Trial: CrossFit Norte — termina em 3 dias             [Abrir]
```

> `Exportar backup` e `Restaurar seed` **não aparecem aqui.**

### 4.2 Academias (ex-aba 01) — a tabela de trabalho

**Colunas (de 7 para 6):**

| Coluna | Conteúdo | Observação |
|---|---|---|
| Academia | Nome (peso 600) + cidade em texto secundário | Clique abre o painel de detalhes |
| Plano | Badge do plano + valor mensal | Ex.: `Titan · R$ 249` |
| Alunos | Número, alinhado à direita, `tabular-nums` | |
| Vencimento | Data + **relativo** ("em 12 dias", "há 5 dias") | Relativo em âmbar/vermelho conforme risco |
| Status | Badge semântico (Ativa / Trial / Atrasada / Suspensa) | Ponto colorido + texto |
| Ações | Botão `Operar` + menu `⋯` | Menu: Editar, Renovar licença, Suspender, Excluir |

**Vão para o painel de detalhes:** CNPJ, slug, proprietário, tolerância, histórico de faturas, usuários da unidade.

**Filtros:** manter pílulas de status + busca; trocar o seletor "Todos os planos" por um chip ao lado. Contagens ficam, mas em texto pequeno.

**Ordenação padrão:** atrasadas primeiro, depois por vencimento mais próximo (hoje a ordem é a do cadastro).

**Painel lateral (drawer, 480 px) ao clicar na linha:**
```
Titan Gym                                   ✕
● Atrasada há 5 dias
────────────────────────────────────────────
[Operar unidade]  [Renovar +30d]  [⋯]

Contrato   Plano Titan · R$ 249,00/mês
Vence em   03/11/2026   Tolerância: 5 dias
Proprietário  João Silva · Resende/MG
CNPJ  00.000.000/0001-00     Slug  titan-gym

Faturas recentes (3)   ›
Operadores da unidade (2)   ›
Zona de perigo   ›  (suspender · excluir)
```

### 4.3 Faturamento B2B (ex-aba 02)
- **Topo:** MRR, distribuição por plano (a barra de planos **mora aqui**, junto da legenda) e inadimplência.
- **Corpo:** tabela de faturas (data, academia, plano, valor, nova data de vencimento) com busca e filtro por período.
- **Ação principal:** `Confirmar fatura` (hoje `renewSaasAcademyLicense`) com resumo: "Renovar Titan Gym até 03/12/2026 · R$ 249,00?".
- ARR aparece **uma vez**, como texto de apoio.

### 4.4 Equipe (ex-aba 03)
- Tabela de operadores: nome, e-mail, perfil (badge), academia, último acesso.
- Criação em modal curto (nome, e-mail, perfil, academia). **Senha: gerar link de convite/redefinição, não digitar senha em texto** (hoje o padrão é `heracles123`).
- `Entrar como` (impersonation) fica no menu `⋯`, com a faixa de contexto da seção 3.4.

### 4.5 Catálogo (ex-aba 04) e Site (ex-aba 05)
Telas separadas, com visual de "ferramenta de edição":
- **Catálogo:** lista de exercícios com filtro por grupo muscular e busca; "distribuir template para academia" em modal próprio.
- **Site (CMS):** formulário à esquerda, **pré-visualização ao vivo à direita** (iframe/preview da hero e dos planos). Botão `Publicar` só habilita se houver alteração. Galeria com arrastar-e-soltar (hoje são botões ↑/↓).

### 4.6 Configurações (zona de perigo)
- `Exportar backup JSON` (ação segura, botão secundário).
- `Restaurar seed` **somente com `IS_DEMO` ligado**, dentro de um bloco vermelho "Zona de perigo", exigindo digitar `RESTAURAR` para confirmar.
- Excluir academia: mesmo padrão, exigindo digitar o nome da unidade.

---

## 5. Sistema visual (ajustes, sem mudar a identidade)

### 5.1 Cor
| Uso | Token | Valor |
|---|---|---|
| Fundo | `--bg` | `#101010` |
| Superfície | `--surface` | `#161616` |
| Superfície elevada | `--surface-2` | `#1F1F1F` |
| Borda | `--border` | `rgba(255,255,255,.08)` |
| Texto | `--text` / `--text-muted` | `#FFFFFF` / `#8E8E93` |
| **Ação (única)** | `--accent` | `#CCFF00` |
| Sucesso | `--ok` | `#22C55E` |
| Atenção | `--warn` | `#F59E0B` |
| Risco | `--danger` | `#EF4444` |
| Info/Trial | `--info` | `#3B82F6` |

**Regra:** `--accent` só em (a) botão primário, (b) item ativo do menu, (c) anel de foco, (d) no máximo **um** número destacado por tela.

### 5.2 Tipografia
- Fonte display: só em título da página (24–28 px) e números de KPI (28–32 px).
- Corpo e tabela: fonte de texto, 14 px (13 px em tabela densa).
- Caixa alta: somente micro-rótulos de 10–11 px (ex.: "MRR"), com `tracking` moderado (`0.08em`, não `0.2em`).
- Botões e abas em **Caixa de frase** ("Nova academia").

### 5.3 Espaçamento e densidade
- Escala 4/8/12/16/24/32. Hoje há muito espaço vazio nos cards e pouco ritmo entre blocos.
- KPI: altura máxima ~96 px. Linha da tabela: 56 px. Toque mínimo: 44 px no mobile.

### 5.4 Componentes base (criar uma vez, reutilizar)
`KpiCard` · `StatusBadge` · `PlanBadge` · `DataTable` · `Drawer` · `ConfirmDialog` (com "digite para confirmar") · `EmptyState` · `FilterChips` · `SectionHeader`

### 5.5 Estados que hoje faltam
- **Vazio** (nenhuma academia no filtro): mensagem + ação ("Limpar filtros").
- **Carregando:** manter os esqueletos que já existem (`Skeleton.jsx`).
- **Erro de sincronização:** usar o toast vermelho já adicionado.
- **Sucesso destrutivo:** toast com `Desfazer` por 6 s (exclusão e suspensão).

---

## 6. Refatoração técnica

### 6.1 Estrutura de arquivos sugerida

```
src/pages/master/
  MasterLayout.jsx            # sidebar + header + <Outlet/>
  OverviewPage.jsx
  TenantsPage.jsx
  BillingPage.jsx
  StaffPage.jsx
  CatalogPage.jsx
  SitePage.jsx
  SettingsPage.jsx
  components/
    KpiCard.jsx
    TenantTable.jsx
    TenantDrawer.jsx
    NewTenantModal.jsx
    EditTenantModal.jsx
    StatusBadge.jsx
    ConfirmDialog.jsx
  hooks/
    useTenantFilters.js       # status, plano, busca, ordenação
    useMasterMetrics.js       # MRR, receita em risco, vencendo em 7d (useMemo)
```

### 6.2 Regras
- **Não alterar a API do `HeraclesContext`** nesta fase: só reorganizar a interface.
- Cálculos de MRR/risco/ordenação em `useMemo`.
- Remover a animação de "pílula deslizante" das abas (some com o menu lateral) e manter GSAP só onde agrega (entrada de KPIs, contador).
- Respeitar `prefers-reduced-motion` (os componentes Kinetic já respeitam).
- Cada página em `lazy()`, para o Master não carregar 100 KB de uma vez.

### 6.3 Acessibilidade
- Menu lateral com `<nav aria-label>` e `aria-current="page"` no item ativo.
- Tabela com `<th scope>` e linha clicável também acessível por teclado (`Enter`).
- Drawer com foco preso (focus trap), `Esc` para fechar e `aria-modal`.
- Badges de status com **texto**, nunca só cor.
- Contraste mínimo 4.5:1 (o cinza `#8E8E93` sobre `#101010` passa).

---

## 7. Plano de implementação

| Fase | Entrega | Esforço | Risco | Critério de pronto |
|---|---|---|---|---|
| **1. Limpeza rápida** | Remover selo "2" e atalhos de ambiente da barra no Master; mover `Restaurar seed` (só demo) e `Exportar` para um menu `⋯`; título menor; `Cache local` vira indicador discreto | Baixo | Baixo | Primeira dobra mostra ≥ 3 linhas da tabela |
| **2. Tabela e drawer** | Tabela de 6 colunas, vencimento relativo, ordenação por urgência, drawer com detalhes, menu `⋯` por linha | Médio | Baixo | Dá para renovar/operar uma academia sem abrir modal de edição |
| **3. KPIs e Visão geral** | 4 KPIs novos (MRR, em risco, vencem em 7d, alunos) + lista "Atenção agora" | Médio | Baixo | Receita em risco bate com a soma manual |
| **4. Menu lateral e rotas** | `/master/*` com rotas aninhadas, sidebar, divisão em páginas | Alto | Médio | Cada módulo abre em rota própria; link direto funciona |
| **5. Perigo e confirmações** | `ConfirmDialog` "digite para confirmar", `Desfazer`, zona de perigo | Baixo | Baixo | Nenhuma ação destrutiva em 1 clique |
| **6. CMS com preview ao vivo** | Preview lateral, galeria arrastável | Médio | Médio | Editar um texto reflete no preview sem salvar |
| **7. Mobile** | Barra inferior, tabela → cards | Médio | Baixo | Usável em 375 px sem rolagem horizontal |

**Ordem recomendada:** 1 → 2 → 3 → 5 → 4 → 7 → 6. As fases 1–3 e 5 já resolvem a maior parte da "bagunça" sem mexer na arquitetura.

---

## 8. Checklist de aceitação

- [ ] Em 1366×768, a primeira tela mostra KPIs **e** pelo menos 3 academias.
- [ ] O verde neon aparece em no máximo 3 elementos por tela.
- [ ] Nenhum rótulo truncado (`...`) na navegação.
- [ ] `Restaurar seed` não existe fora do modo demo e exige confirmação digitada.
- [ ] Excluir/suspender academia exige confirmação e oferece `Desfazer`.
- [ ] Ao operar uma unidade, há uma faixa fixa indicando o contexto e como voltar.
- [ ] O selo de "pedidos de ficha" não aparece para o Master.
- [ ] Cada módulo tem URL própria e funciona com recarregar a página (F5).
- [ ] Tabela utilizável só com teclado; drawer fecha com `Esc`.
- [ ] Nenhum valor de MRR/risco calculado fora de `useMemo`/hook dedicado.

---

## 9. O que NÃO mudar agora
- Identidade (cores, fonte display, cantos retos, `#CCFF00`).
- Funções do `HeraclesContext` (`renewSaasAcademyLicense`, `updateSaasAcademy`, `impersonateStaffUser`...): só a interface muda.
- Modo demo e dados de seed.

## 10. Segurança (fora do escopo visual, mas relacionado)
Impersonation, exclusão de academia e criação de credenciais continuam sendo **ações de cliente**: qualquer pessoa com o DevTools consegue executá-las. O redesenho não resolve isso. A correção real é migrar para **Firebase Auth + custom claims + Cloud Functions** para as ações do Master. Até lá, o site publicado deve ser tratado como vitrine de demonstração.

---

## 11. Prompt pronto para colar na sua ferramenta de IA (fase a fase)

```
Contexto: projeto React 19 + Vite + Tailwind + React Router v7 + GSAP (HERACLES, SaaS
multi-tenant para academias). Arquivo alvo: src/pages/MasterAdminPage.jsx (2.313 linhas, 5
módulos por abas). Identidade: fundo #101010/#161616/#1F1F1F, bordas 1px rgba(255,255,255,.08),
cantos retos, acento #CCFF00, tabular-nums. NÃO altere a API do HeraclesContext.

Tarefa (FASE 1 + 2 do documento MASTER_REDESIGN.md):
1. Na barra superior, quando session.role === 'super_admin' e não estiver operando uma
   unidade, remova o selo de pedidos de ficha e os itens "Painel da Academia" e "Web App
   do Aluno". Transforme "Cache local ativo" em um indicador pequeno (ponto + tooltip).
2. No cabeçalho da página Master: título "Governança SaaS" em 28px (uma linha), sem eyebrow
   verde, com UM botão primário "Nova academia" e um menu "⋯" contendo "Exportar backup
   JSON", "Ver site público" e, SOMENTE se IS_DEMO, "Restaurar seed" com ConfirmDialog em
   que o usuário digita RESTAURAR.
3. Aba Tenants: tabela com 6 colunas (Academia+cidade, Plano+valor, Alunos, Vencimento com
   texto relativo, Status com StatusBadge, Ações), ordenada por urgência (atrasadas primeiro,
   depois vencimento mais próximo). CNPJ, slug, proprietário e tolerância vão para um Drawer
   de 480px aberto ao clicar na linha (acessível por teclado, Esc fecha, focus trap).
4. Remova o verde neon de elementos decorativos; mantenha-o só no botão primário, item ativo
   e foco. Rótulos e botões em caixa de frase; caixa alta só em micro-rótulos de 10-11px.
5. Crie componentes reutilizáveis KpiCard, StatusBadge, PlanBadge, Drawer, ConfirmDialog.
Critério: em 1366x768 a primeira tela mostra os KPIs e ≥ 3 linhas da tabela. Não quebre
filtros, busca, criação/edição/renovação de unidade nem o botão "Operar".
```

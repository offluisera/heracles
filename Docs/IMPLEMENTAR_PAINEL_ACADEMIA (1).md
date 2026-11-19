# HERACLES. — Guia de implementação: novo painel da academia (`/gym`)

> **Objetivo:** substituir o visual de `src/pages/GymAdminPage.jsx` (1.445 linhas, estilo brutalista escuro) por um painel com a **estrutura, os componentes e o movimento** do vídeo de referência ("Dashboard V28": frame colorido, barra lateral com pílula deslizante, cartões arredondados, gráficos suaves, animações GSAP), **na paleta do sistema HERACLES** (obsidiana `#101010/#161616/#1F1F1F` + neon `#CCFF00`; o verde do vídeo **não** é usado), **mantendo toda a lógica e os dados que já existem** no `HeraclesContext`.
>
> **Regra de cor:** a paleta é a do sistema. Do vídeo copiamos **layout, formas e animações**; as cores vêm do HERACLES (seção 3).
>
> **Protótipo funcional (fonte da verdade visual e de movimento):** https://claude.ai/artifact/Dj5fFqi92c9qTZJc6a8G9E · arquivo `heracles-painel-academia.html`. Abra lado a lado e compare tela por tela.
>
> **Escopo:** só a área `/gym` (Painel, Alunos, Mensalidades e as telas já existentes: caixa/DRE, treinos A–E, avaliações, venda avulsa, despesas). Landing, `/login`, `/app` e `/master` **não mudam** nesta etapa.

---

## 0. Decisões que precisam da sua confirmação antes de começar

| # | Decisão | Padrão proposto |
|---|---|---|
| 1 | O painel mantém a **paleta do sistema** (escura, neon), mas com **cantos arredondados** do vídeo, enquanto a landing usa cantos retos. Aceitável? | Sim. Isolar no painel com a classe `gym-theme`. Se quiser cantos retos, zere os 3 raios (`--g-radius-*`) |
| 2 | A barra global `TopCommandBar` fica ou sai em `/gym`? | **Sai** em `/gym/*`: o painel tem a própria barra lateral (o `Sair` e o indicador de nuvem migram para ela) |
| 3 | Rotas: tela única com filtros (como hoje) ou uma rota por tela? | **Uma rota por tela** (`/gym/painel`, `/gym/alunos`, `/gym/mensalidades`, `/gym/caixa`, `/gym/treinos`) |
| 4 | Perfil `instructor` (Head Coach) vê tudo? | Vê Painel, Alunos e Treinos. **Não** vê Mensalidades nem Caixa (financeiro) |
| 5 | Frame e barra lateral em **neon** (fiel ao vídeo) ou em **obsidiana** com detalhes neon? | **Neon** é o padrão do protótipo. Variante obsidiana: trocar 3 tokens (ver 3.1) |

---

## 1. Referência visual (o que copiar do vídeo)

Extraído de 4 telas do vídeo (Dashboard, Insights, Loan files, Tokenization):

**Estrutura**
- **Frame externo colorido** (no vídeo é verde; **aqui é neon** `#DBFF3D → #CCFF00 → #B4E600`), raio ~36 px, margem de 12 px da janela.
- **Barra lateral** na mesma cor do frame (232 px), **texto obsidiana**: logo, grupos com rótulo pequeno em caixa alta, itens com ícone, badges (contagem e vermelho para alerta), cartão de meta (progresso) e perfil no rodapé.
- **Item ativo = pílula** que desliza entre os itens (no vídeo é branca; **aqui é obsidiana com texto neon**).
- **Painel principal** escuro (`#161616`), raio ~28 px, padding 28 px, com cartões `#1F1F1F` (raio 20 px, sombra suave escura).

**Componentes**
- Título 28 px/800 + subtítulo cinza; à direita busca (com atalho `/`), botão primário **neon com texto obsidiana** e botões `#1F1F1F`.
- **KPI:** ícone em quadrado tingido, rótulo, pílula de variação, valor 26 px/800 e **sparkline** colorida (neon, branco-giz, aço, âmbar).
- **Gráfico de linhas** (receita neon × despesas aço) com área em degradê, pontos brancos com borda e alternância **Linha/Barras**; barras em pílula (raio total).
- **Rosca** com extremidades arredondadas e número no centro; legenda com valores. Fatias usam as cores do **semáforo** (estado), não o neon.
- **Tabela em "faixas"**: cada linha é uma pílula arredondada, com zebra em tinta neon discreta.
- **Cartão de aluno em forma de pasta** (aba no canto superior esquerdo); **âmbar escuro** (`#2B2214`) para "atrasado".
- Pílulas de status (verde / âmbar / vermelho do semáforo), barras de progresso finas em neon, **dica clara** (tooltip) em gráficos.

**Movimento**
- Abertura: reveal em **círculo** crescendo do canto superior esquerdo.
- Troca de tela: conteúdo some com **blur + fade**, entra com **blur→nítido + subida**, cartões em fila (`stagger`).
- Números **sobem** (contagem), linhas **se desenham**, rosca **enche**, barras **crescem**, barras de progresso **se estendem**.
- Pílula da barra lateral desliza com leve "mola" (`back.out`).
- Toast "pousa" levemente inclinado (rotação −2° → 0).

---

## 2. Arquitetura de arquivos

```
src/
  pages/
    gym/
      GymLayout.jsx            # frame neon + sidebar + <Outlet/> + toast + transição
      OverviewPage.jsx         # /gym/painel
      StudentsPage.jsx         # /gym/alunos
      PaymentsPage.jsx         # /gym/mensalidades
      CashflowPage.jsx         # /gym/caixa      (DRE existente, reestilizado)
      WorkoutsPage.jsx         # /gym/treinos    (editor A–E existente, reestilizado)
  components/gym/
    Sidebar.jsx  KpiCard.jsx  Sparkline.jsx  LineBarChart.jsx  DonutChart.jsx
    StatusPill.jsx  Avatar.jsx  StudentFolderCard.jsx  StudentsTable.jsx
    SegmentedTabs.jsx  SearchField.jsx  EmptyState.jsx  ChartTooltip.jsx
    modals/ NewStudentModal.jsx  SaleModal.jsx  ExpenseModal.jsx  AssessmentModal.jsx
  hooks/
    useGymMetrics.js           # todos os cálculos (useMemo)
    useGymMotion.js            # animações GSAP (seção 6)
  styles/gym-theme.css         # tokens + classes utilitárias (seção 3)
```

**Migração segura (sem quebrar `/gym` durante o trabalho):**
1. Criar as novas páginas **ao lado** da antiga.
2. Apontar `/gym/*` para o novo `GymLayout` só quando Painel, Alunos e Mensalidades estiverem prontos.
3. Mover os formulários/modais e o editor A–E do `GymAdminPage.jsx` **sem mudar a lógica** (copiar `useState` e handlers; só trocar o JSX/classes).
4. Remover o arquivo antigo no fim.

**Rotas (`App.jsx`)**
```jsx
const GymLayout = lazy(() => import('./pages/gym/GymLayout'));
// ...
<Route
  path="/gym"
  element={
    <ProtectedRoute roles={['gym_admin', 'instructor', 'super_admin']}>
      <GymLayout />
    </ProtectedRoute>
  }
>
  <Route index element={<Navigate to="painel" replace />} />
  <Route path="painel" element={<OverviewPage />} />
  <Route path="alunos" element={<StudentsPage />} />
  <Route path="treinos" element={<WorkoutsPage />} />
  <Route
    path="mensalidades"
    element={<ProtectedRoute roles={['gym_admin', 'super_admin']}><PaymentsPage /></ProtectedRoute>}
  />
  <Route
    path="caixa"
    element={<ProtectedRoute roles={['gym_admin', 'super_admin']}><CashflowPage /></ProtectedRoute>}
  />
</Route>
```
E no `App.jsx`, esconder a barra global nessa área:
```jsx
const { pathname } = useLocation();
const hideTopBar = pathname.startsWith('/gym');
// ...
{!hideTopBar && <TopCommandBar />}
```
> Lembre: com `HeraclesProvider` acima, o `toast` do contexto é renderizado hoje pela `TopCommandBar`. Ao escondê-la, **renderize o toast no `GymLayout`** (seção 5.3).

---

## 3. Tokens de design (`src/styles/gym-theme.css`)

Importe em `main.jsx` (`import './styles/gym-theme.css'`). Tudo fica sob `.gym-theme`, então nada vaza.

```css
.gym-theme {
  /* superfícies = paleta do sistema */
  --g-page:#101010; --g-bg:#161616; --g-card:#1F1F1F;
  --g-ink:#F4F4F0; --g-mut:#A1A1A6; --g-line:rgba(255,255,255,.09);
  /* marca */
  --g-neon:#CCFF00; --g-obs:#101010;
  --g-frame:linear-gradient(155deg,#DBFF3D,#CCFF00 55%,#B4E600);
  --g-side-ink:#101010;            /* texto da barra lateral (sobre o frame neon) */
  /* semáforo: SÓ para estado (em dia / vencendo / atrasado) */
  --g-ok:#22C55E; --g-warn:#F59E0B; --g-bad:#EF4444; --g-warn-bg:#2B2214;
  --g-series-2:#A1A1A6;            /* despesas / segunda série */
  --g-shadow:0 8px 24px rgba(0,0,0,.35);
  --g-radius-card:20px; --g-radius-panel:28px; --g-radius-frame:36px;
  --g-focus:#CCFF00;
  color-scheme:dark;
  font-family:'Montserrat', system-ui, sans-serif;
  color:var(--g-ink);
}
.gym-frame{background:var(--g-frame);border-radius:var(--g-radius-frame)}
.gym-card{background:var(--g-card);border-radius:var(--g-radius-card);box-shadow:var(--g-shadow);padding:18px 20px}
.gym-theme :focus-visible{outline:2px solid var(--g-focus);outline-offset:2px}
.gym-side :focus-visible{outline-color:var(--g-obs)}   /* foco neon some sobre o frame neon */
```

### 3.1 Variante com barra lateral obsidiana (alternativa)
Se o bloco neon grande ficar pesado, troque só estes tokens (o resto do código não muda):
```css
--g-frame:#161616;          /* frame e barra lateral escuros */
--g-side-ink:#F4F4F0;       /* texto claro na barra */
/* pílula ativa: fundo --g-neon com texto --g-obs; badges e meta em neon */
```

**Fonte:** Montserrat 500/600/700/800. **Hospede** o arquivo (`@fontsource/montserrat` ou `woff2` em `public/fonts` com `@font-face { src:url() }`), não use `local()` (problema que já derrubou a fonte de display da landing).

**Tailwind:** reutilize os tokens que o projeto já tem (`#CCFF00`, `#101010`, `#161616`, `#1F1F1F`) e use as variáveis via valores arbitrários (`bg-[var(--g-card)]`) ou estenda o tema. Se o projeto estiver no Tailwind v4, declare no `@theme`; se v3, em `tailwind.config.js > theme.extend.colors`. Evite misturar com as classes brutalistas antigas (`surface-card`, `btn-tactile`) dentro de `.gym-theme`.

**Regras de uso**
- **Neon `--g-neon`:** só ação e destaque de marca: botão primário (**Novo aluno**, **Confirmar PIX**, texto obsidiana), aba/pílula ativa, série principal (receita), barras de progresso, foco.
- **Semáforo** (`--g-ok`, `--g-warn`, `--g-bad`): **apenas estado** do aluno. Nunca use neon para "em dia", senão ele se confunde com a cor de ação.
- **Aço `--g-series-2`:** despesas e segunda série; branco-giz para a terceira.
- Texto sobre neon é **sempre obsidiana** (`#101010`, contraste ~16:1); nunca branco.
- Sem emoji na interface (use ícones `lucide-react` e pílulas de texto).
- Texto mínimo 11 px; contraste ≥ 4,5:1 (confira o cinza `--g-mut` sobre o fundo escuro).

---

## 4. Mapa de dados: do contexto para a tela

O `HeraclesContext` já entrega tudo. **Não altere o formato de `store`.**

| Tela/elemento | Fonte | Observação |
|---|---|---|
| Alunos da academia | `store.students.filter(s => s.academy_id === session.academyId)` | Campos usados: `name`, `plan_name`, `plan_price`, `plan_duration_days`, `due_date`, `last_workout_at`, `streak_count`, `phone`, `workout_request`, `active` |
| Situação (Em dia / Vencendo / Atrasado) | `evaluateStudentSemaphore(student, academy.tolerance_days)` → `paymentStatus` (`ok`/`expiring`/`overdue`) | Mapeie `expiring` → "Vencendo", `overdue` → "Atrasado" |
| Sumidos (+10 dias) | mesmo retorno: `isMissing10d`, `daysSinceWorkout` | Alimenta o cartão "Alunos sumidos" |
| Ficha bloqueada | `isWorkoutBlocked` | Selo "Ficha bloqueada" no cartão/linha |
| Receita do mês | `store.payments` com `academy_id` e `month_key === getTodayISO().slice(0,7)`; somar `amount` | Inclui mensalidades **e** vendas avulsas |
| Despesas do mês | `store.expenses` com mesmo filtro; somar `amount` | Campos: `title`, `category`, `amount`, `month_key`, `paid_at` |
| Lucro líquido | receita − despesas | |
| Série semanal | agrupar `payments`/`expenses` por semana de `paid_at` | Código na seção 4.1 |
| Planos | `store.plans.filter(p => p.academy_id === academyId)` | Alimenta "Por plano" |
| Meta de receita (sidebar) | **novo campo** `academy.monthly_goal` | Se não existir, usar valor padrão e criar o campo no cadastro da academia (Master) |

### 4.1 Hook `useGymMetrics` (centraliza tudo em `useMemo`)

```jsx
// src/hooks/useGymMetrics.js
import { useMemo } from 'react';
import { useHeracles } from '../context/HeraclesContext';
import { evaluateStudentSemaphore } from '../utils/semaphore';
import { getTodayISO } from '../utils/formatters';

const weekOfMonth = (iso) => Math.min(3, Math.floor((new Date(iso).getDate() - 1) / 7)); // 0..3

export function useGymMetrics() {
  const { store, session } = useHeracles();

  return useMemo(() => {
    const academyId = session?.academyId;
    const academy = store.academies.find((a) => a.id === academyId);
    const tolerance = Number(academy?.tolerance_days ?? 0);
    const monthKey = getTodayISO().slice(0, 7);

    const students = store.students
      .filter((s) => s.academy_id === academyId && s.active !== false)
      .map((s) => ({ ...s, sem: evaluateStudentSemaphore(s, tolerance) }));

    const pays = store.payments.filter((p) => p.academy_id === academyId && p.month_key === monthKey);
    const exps = store.expenses.filter((e) => e.academy_id === academyId && e.month_key === monthKey);

    const weeklyRevenue = [0, 0, 0, 0];
    const weeklyExpenses = [0, 0, 0, 0];
    pays.forEach((p) => { weeklyRevenue[weekOfMonth(p.paid_at)] += Number(p.amount || 0); });
    exps.forEach((e) => { weeklyExpenses[weekOfMonth(e.paid_at)] += Number(e.amount || 0); });

    const revenue = weeklyRevenue.reduce((a, b) => a + b, 0);
    const expenses = weeklyExpenses.reduce((a, b) => a + b, 0);
    const by = (k) => students.filter((s) => s.sem.paymentStatus === k);
    const sum = (arr) => arr.reduce((a, s) => a + Number(s.plan_price || 0), 0);

    return {
      academy, students,
      revenue, expenses, profit: revenue - expenses,
      weeklyRevenue, weeklyExpenses,
      counts: { all: students.length, ok: by('ok').length, expiring: by('expiring').length, overdue: by('overdue').length },
      amounts: { overdue: sum(by('overdue')), expiring: sum(by('expiring')) },
      missing: students.filter((s) => s.sem.isMissing10d).sort((a, b) => b.sem.daysSinceWorkout - a.sem.daysSinceWorkout),
      goal: Number(academy?.monthly_goal || 42000),
    };
  }, [store.students, store.payments, store.expenses, store.academies, session?.academyId]);
}
```

> **Variações (+12,4% etc.):** o protótipo usa valores fixos. Em produção, calcule o mês anterior com `month_key` anterior; se não houver histórico, **não mostre** a pílula de variação (não invente número).

---

## 5. Telas

### 5.1 `GymLayout.jsx` (frame + barra lateral)

- Container: `<div className="gym-theme min-h-screen bg-[var(--g-page)]"><div className="gym-frame grid grid-cols-[232px_1fr] m-3 p-2.5 pl-0 min-h-[calc(100vh-24px)]">…`
- **Sidebar:** logo; grupo `PRINCIPAL` (Painel, Alunos, Treinos) e `FINANCEIRO` (Mensalidades, Caixa) conforme perfil; cartão de meta (`revenue / goal`); perfil (`session.name`, `academy.name`) + botão **Sair** (`logout`) + indicador de nuvem (`firebaseConnected`: "Sincronizado" / "Modo local").
- Badges: Alunos = total; Mensalidades = `counts.overdue` (vermelho).
- **Pílula deslizante:** um `<div ref={pillRef}>` absoluto dentro do `<nav>`; ao mudar a rota, `gsap.to(pill, { y: activeItem.offsetTop, duration: .55, ease: 'back.out(1.5)' })`. Use `NavLink` e leia o item ativo com `useLocation`.
- **Mobile (< 820 px):** barra lateral vira faixa horizontal no topo, sem pílula (o item ativo ganha fundo branco). Frame sem raio e sem margem.
- `<main>` com `<Outlet />` dentro de um wrapper com `ref` para a transição de rota (seção 6.3).

### 5.2 `OverviewPage.jsx` (Painel)

Grade (desktop): `KPIs ×4` → `[Gráfico 2fr | Rosca 1fr]` → `[Vencimentos 2fr | Sumidos 1fr]`.

| Bloco | Conteúdo | Ações |
|---|---|---|
| Cabeçalho | "Painel" + "{academy.name} · resumo de {mês}"; busca; **Novo aluno** | Busca com `Enter` leva a `/gym/alunos?q=…`; atalho `/` foca a busca |
| KPI Receita | `revenue` + sparkline | |
| KPI Lucro | `profit` + sparkline | |
| KPI Ativos | `counts.ok + counts.expiring` | |
| KPI Em atraso | `counts.overdue` + pílula com `amounts.overdue` | clique abre `/gym/alunos?f=overdue` |
| Gráfico | Receita × despesas por semana, toggle Linha/Barras | dica ao passar o mouse |
| Rosca | `ok / expiring / overdue`, total no centro | |
| Vencimentos | alunos atrasados + vencendo (máx. 6, ordenados por `due_date`) | **Confirmar PIX** → `confirmStudentPayment(id, 'pix')`; **Cobrar** → `buildWhatsAppUrl(phone, buildStudentWhatsAppMessage(...))` em nova aba |
| Sumidos | `missing` com anel (dias/30) | **Chamar** → WhatsApp (mesma função) |

Estados vazios: "Nenhum vencimento por perto. Tudo em dia." / "Ninguém sumiu. Boa retenção."

### 5.3 Toast (substitui o da barra global)

O contexto já expõe `toast` e `showToast`. No `GymLayout`:
```jsx
const { toast } = useHeracles();
useEffect(() => {
  if (!toast || !toastRef.current) return;
  gsap.fromTo(toastRef.current, { opacity: 0, y: 20, rotate: -2 },
    { opacity: 1, y: 0, rotate: 0, duration: .45, ease: 'back.out(1.6)' });
}, [toast?.id]);
// ... <div ref={toastRef} role={toast?.type === 'error' ? 'alert' : 'status'} aria-live="polite">{toast?.message}</div>
```
Mantenha o estilo de erro (borda vermelha) para `type: 'error'`, já usado pelo aviso de falha de sincronização.

### 5.4 `StudentsPage.jsx` (Alunos)

- Cabeçalho: "Alunos" + "{n} cadastrados · {m} atrasados"; botão **Novo aluno**.
- Barra: abas segmentadas (`Todos`, `Em dia`, `Vencendo`, `Atrasados` com contagem; **manter** os filtros `missing` e `request` do código atual como abas adicionais "Sumidos" e "Pediram ficha"), busca, ordenação (`Vencimento` | `Nome`).
- Grade de **cartões em pasta** (`StudentFolderCard`): plano + pílula de status; nome; "Vence {data} · em/há N d"; barra de progresso do ciclo; valor + "Treinou há N d"; botão **Confirmar PIX** quando não está em dia. Atrasado = fundo pêssego.
- Coluna direita (290 px): rosca "Situação" + barras "Por plano".
- Clique no cartão abre **gaveta** (drawer) com dados do aluno, avaliação e ficha (reaproveitando `AssessmentModal` e o editor A–E).
- Sincronize filtro/busca/ordem com a URL (`?f=overdue&q=ana&s=nome`) para o link direto funcionar.

### 5.5 `PaymentsPage.jsx` (Mensalidades)

- KPIs: **Recebido no mês**, **A receber (3 dias)** (`amounts.expiring`), **Em atraso** (`amounts.overdue`), **% em dia**.
- Tabela em faixas: Aluno · Plano · Valor · Vencimento (data + relativo) · Situação · Ação.
- Botões: **Confirmar PIX** (`confirmStudentPayment`), **Cobrar** (WhatsApp), e no cabeçalho **Cobrar atrasados** (abre um modal com a lista e um link por aluno; **não** abra dezenas de abas de uma vez).
- Botão **Venda avulsa** → `SaleModal` → `registerCounterSale({ description, amount, payment_method })`.

### 5.6 `CashflowPage.jsx` e `WorkoutsPage.jsx`

Mover o conteúdo atual (`activeSubView === 'cashflow'` e o editor A–E) para páginas próprias, trocando só o visual (cartões brancos, pílulas, tabela em faixas). **Sem alterar** `registerExpense`, `saveStudentWorkoutSheet`, `duplicateGlobalTemplateToAcademy`, `addStudentAssessment`.

### 5.7 Modais

`NewStudentModal`, `SaleModal`, `ExpenseModal`, `AssessmentModal`: usar `<dialog>` (foco preso e `Esc` nativos) ou o padrão atual, com o visual do protótipo (raio 22 px, fundo desfocado). **Corrija ao migrar:**

- `createStudent(payload)` hoje **não registra o primeiro pagamento** e **não retorna** o aluno criado. Para a opção "Primeiro pagamento recebido" do protótipo, altere o contexto: aceitar `payload.first_payment_received` e, nesse caso, no mesmo `setStore`, criar o `payment` e ajustar `due_date` (hoje usa `addDaysISO(hoje, duration)` e marca `workout_request: true`). Sem isso, o aluno entra como "vence hoje" sem receita lançada.
- Validar CPF (`cleanCPF`, 11 dígitos) e telefone antes de enviar.

---

## 6. Animações com GSAP (React)

> GSAP já está no projeto (`gsap` e `ScrollTrigger`). **Não precisa de ScrollTrigger neste painel**; o `KineticComponents.jsx` pode continuar na landing.

### 6.1 Regras
- Sempre dentro de `gsap.context()` com `ctx.revert()` no cleanup (evita animação duplicada no `StrictMode`).
- `useLayoutEffect` para evitar piscar antes da animação.
- Respeitar `prefers-reduced-motion`: use `gsap.matchMedia()`; no modo reduzido, aplique só o estado final.
- Animar **`transform` e `opacity`** (e `filter` só na troca de tela). Nada de animar `width`/`height`: use `scaleX` com `transformOrigin: '0 50%'` nas barras.

### 6.2 Hook `useGymMotion`

```jsx
// src/hooks/useGymMotion.js
import { useLayoutEffect } from 'react';
import gsap from 'gsap';

export function useGymMotion(scopeRef, deps = [], { soft = false } = {}) {
  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        if (!soft) {
          gsap.from('[data-in]', {
            opacity: 0, y: 20, filter: 'blur(10px)', duration: .6,
            ease: 'power3.out', stagger: .07, clearProps: 'all',
          });
        }
        // contadores
        gsap.utils.toArray('[data-count]').forEach((el) => {
          const to = Number(el.dataset.count), fmt = el.dataset.format || 'int', o = { v: 0 };
          const f = { brl: (v) => `R$ ${Math.round(v).toLocaleString('pt-BR')}`, int: (v) => Math.round(v), pct: (v) => `${Math.round(v)}%` }[fmt];
          gsap.to(o, { v: to, duration: soft ? .5 : 1.2, ease: 'power2.out', onUpdate: () => { el.textContent = f(o.v); } });
        });
        // linhas e sparklines (SVG path com data-draw)
        gsap.utils.toArray('[data-draw]').forEach((p) => {
          const len = p.getTotalLength();
          gsap.fromTo(p, { strokeDasharray: len, strokeDashoffset: len },
            { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut', onComplete: () => { p.style.strokeDasharray = 'none'; } });
        });
        gsap.from('[data-area]', { opacity: 0, duration: 1.2 });
        gsap.from('[data-point]', { scale: 0, transformOrigin: '50% 50%', duration: .4, delay: .8, stagger: .06 });
        gsap.from('[data-bar]', { scaleY: 0, transformOrigin: '50% 100%', duration: .8, ease: 'back.out(1.2)', stagger: .06 });
        gsap.from('[data-progress]', { scaleX: 0, transformOrigin: '0 50%', duration: .9, ease: 'power2.out', stagger: .04 });
        // rosca
        gsap.utils.toArray('[data-donut]').forEach((c) =>
          gsap.from(c, { attr: { 'stroke-dasharray': `0 ${c.dataset.circ}` }, duration: 1.1, ease: 'power2.out' }));
      }, scopeRef);
      return () => ctx.revert();
    });
    return () => mm.revert();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
```
Marque os elementos com os atributos: `data-in` (cartões), `data-count` + `data-format`, `data-draw` (paths), `data-area`, `data-point`, `data-bar`, `data-progress`, `data-donut` + `data-circ="263.9"`.

**Atenção em `data-count`:** renderize o valor **final** no JSX (texto já correto) e deixe o GSAP apenas "subir" de 0. Assim, sem JS ou em movimento reduzido, o número certo aparece.

### 6.3 Abertura e troca de tela (`GymLayout`)

```jsx
// abertura (uma vez, ao montar o layout)
useLayoutEffect(() => {
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.fromTo(frameRef.current,
      { clipPath: 'circle(0% at 14% 10%)' },
      { clipPath: 'circle(150% at 14% 10%)', duration: 1.1, ease: 'power3.inOut', clearProps: 'clipPath' });
    gsap.from('[data-side] ', { opacity: 0, x: -14, duration: .5, ease: 'power2.out', stagger: .05, delay: .5 });
  });
  return () => mm.revert();
}, []);
```

**Troca de rota (blur → nítido):** mantenha a página atual até a animação de saída terminar.
- Opção simples: `key={pathname}` no wrapper do `<Outlet />` e só animar a **entrada** (o `useGymMotion` já faz o blur→nítido + stagger).
- Opção completa (saída + entrada): use `useNavigate` com um helper `goTo(path)` que faz `gsap.to(wrapper, { opacity: 0, filter: 'blur(8px)', y: 8, duration: .2, onComplete: () => navigate(path) })`. Evite se complicar o foco/histórico: a opção simples já entrega 90% do efeito.

### 6.4 Pílula e dica (tooltip)
- Pílula: ver 5.1.
- Dica: **um** elemento fixo `<div ref={tipRef}>`; em `onPointerEnter` de pontos/barras/fatias, `gsap.set(tip, { x: rect.left + rect.width/2, y: rect.top, xPercent: -50, yPercent: -130 })` e `gsap.to(tip, { opacity: 1, duration: .15 })`. Faça também aparecer no **foco por teclado** (`tabIndex={0}` nos pontos).

### 6.5 Gráficos
Escrever em **SVG próprio** (como no protótipo, ~60 linhas) em vez de uma biblioteca, para manter o controle das animações e do bundle. Curvas: `sm(points)` com Bézier cúbica de pontos médios (código do protótipo). Se preferir biblioteca, `recharts` serve para os dados, mas as animações do vídeo (linha se desenhando, barras em pílula, rosca arredondada) exigem muita customização.

### 6.6 Orçamento de movimento
Entrada de tela (1 sequência) + respostas a cliques/dados. **Não** adicionar: marquee, fade-in em cada seção, hover animado em todo cartão (o `translateY(-2px)` do CSS basta), partículas ou parallax.

---

## 7. Acessibilidade e qualidade (piso)

- `nav` com `aria-label`; item ativo com `aria-current="page"`.
- Tabelas: `<th scope="col">`; ações com rótulo ("Confirmar PIX de {nome}").
- Status **com texto** (pílula), nunca só cor.
- Gráficos com `role="img"` e `aria-label` descritivo; os mesmos dados disponíveis em tabela/legenda.
- Toast com `role="status"` (erros: `role="alert"`).
- Foco visível em tudo; modais prendem o foco e fecham com `Esc`.
- Contraste ≥ 4,5:1 (checar o cinza `--g-mut` e as pílulas âmbar/vermelha sobre `#1F1F1F`; texto escuro sobre o frame neon).
- Responsivo: 360, 768, 1024, 1440 px. Tabelas com `overflow-x:auto` dentro do cartão.
- `lazy()` por página; sem imagens externas.

---

## 8. Plano de implementação

| Fase | Entrega | Esforço | Pronto quando |
|---|---|---|---|
| **1. Base** | `gym-theme.css`, fonte hospedada, `GymLayout` (frame + sidebar + pílula), rotas, `TopCommandBar` oculta em `/gym`, toast no layout | Médio | `/gym` abre no novo frame e navega entre rotas |
| **2. Dados** | `useGymMetrics` + testes manuais com o seed | Baixo | Números batem com a tela antiga |
| **3. Painel** | KPIs, sparkline, gráfico, rosca, vencimentos, sumidos | Alto | Igual ao protótipo; `Confirmar PIX` atualiza tudo |
| **4. Alunos** | Abas, busca, ordenação, cartões em pasta, coluna lateral, URL com filtros | Médio | Filtros funcionam e persistem na URL |
| **5. Mensalidades** | KPIs, tabela em faixas, venda avulsa, cobrança | Médio | Baixa e venda refletem no Painel |
| **6. Modais** | Novo aluno (com primeiro pagamento), despesa, avaliação | Médio | Cadastro lança receita e aluno aparece animado |
| **7. Caixa e Treinos** | Migrar DRE e editor A–E para o novo visual | Alto | Nenhuma função antiga perdida |
| **8. Movimento** | `useGymMotion`, abertura, transição, dica, `prefers-reduced-motion` | Médio | Sem animação duplicada; modo reduzido estático |
| **9. Limpeza** | Remover `GymAdminPage.jsx` antigo e CSS morto | Baixo | Build sem avisos |

**Ordem recomendada:** 1 → 2 → 3 → 5 → 4 → 6 → 8 → 7 → 9.

---

## 9. Critérios de aceite

- [ ] `/gym` abre no frame neon com barra lateral e pílula que desliza; `TopCommandBar` não aparece.
- [ ] Painel, Alunos e Mensalidades visualmente iguais ao protótipo (cores, raios, tipografia, gráficos).
- [ ] Receita, despesas, lucro, contagens e listas **batem** com o `store` (conferir 3 alunos manualmente).
- [ ] `Confirmar PIX` atualiza: vencimento do aluno, receita do mês, contagem de atrasados, meta da barra lateral e toast, tudo no mesmo clique.
- [ ] Cadastrar aluno (com e sem primeiro pagamento) funciona e o cartão novo aparece destacado.
- [ ] Perfil `instructor` não acessa Mensalidades nem Caixa (nem pela URL).
- [ ] Animações: abertura em círculo, blur→nítido na troca de tela, contadores, linhas, rosca, barras; **nenhuma animação duplicada** em `StrictMode`.
- [ ] Com `prefers-reduced-motion`, tudo aparece no estado final e sem movimento.
- [ ] Teclado: navegar, abrir modal, confirmar baixa e fechar com `Esc` sem mouse.
- [ ] Sem emoji; status com texto; contraste conferido (texto escuro no neon, semáforo sobre `#1F1F1F`).
- [ ] **Nenhum verde do vídeo** (`#58B35F`, `#3D9648`) no código; só neon `#CCFF00` e semáforo `#22C55E`.
- [ ] 360 px sem rolagem horizontal fora das tabelas.
- [ ] Nada de `localStorage` para dados de negócio (o contexto já cuida da persistência).

---

## 10. Armadilhas conhecidas

1. **`createStudent` não retorna o aluno nem lança pagamento**: ajuste no contexto (seção 5.7) antes de ligar o modal novo.
2. **`confirmStudentPayment` reinicia o ciclo a partir de hoje só se atrasado > 15 dias**; caso contrário preserva o dia de vencimento. O protótipo usa "atrasado: a partir de hoje". **Siga a regra do contexto**, não a do protótipo.
3. **`toast` vem do contexto**: ao ocultar a `TopCommandBar`, ninguém mais o renderiza (seção 5.3).
4. **`month_key` em `payments`/`expenses`** é a base do mês atual: no virar do mês, "Receita do mês" zera (comportamento correto; mostrar mês anterior como comparação).
5. **Semáforo depende de `tolerance_days`** da academia; sem ele, "Atrasado" começa no dia seguinte ao vencimento.
6. **Dados reais do Firestore**: o listener de alunos está fixo em `academies/acad_olympus/students`. Em outra academia a lista chega vazia. Corrija antes de testar com um segundo cliente.
7. **Autenticação**: o painel segue protegido só no cliente. Isso **não** é segurança real (ver análise anterior); migrar para Firebase Auth com claims antes de colocar dados de clientes.
8. **Fonte**: hospedar Montserrat; não depender de `local()`.
9. **Cores do tema não vazam**: tudo sob `.gym-theme`.

---

## 11. Prompt pronto para sua ferramenta de IA (Fase 1 a 3)

```
Contexto: React 19 + Vite + Tailwind + React Router v7 + GSAP + lucide-react (projeto HERACLES).
Contexto de dados: src/context/HeraclesContext.jsx (NÃO alterar o formato de `store`).
Tarefa: criar o novo painel da academia em /gym no estilo do protótipo
https://claude.ai/artifact/Dj5fFqi92c9qTZJc6a8G9E (arquivo heracles-painel-academia.html), seguindo
IMPLEMENTAR_PAINEL_ACADEMIA.md, FASES 1 a 3:

1. Criar src/styles/gym-theme.css com os tokens da seção 3 (escopo .gym-theme) e hospedar Montserrat.
   PALETA OBRIGATÓRIA: obsidiana #101010/#161616/#1F1F1F, neon #CCFF00, semáforo #22C55E/#F59E0B/#EF4444.
   NÃO usar o verde do vídeo. Texto sobre neon sempre #101010.
2. Criar src/pages/gym/GymLayout.jsx: frame neon (gradiente, raio 36px), barra lateral com texto escuro, barra lateral de 232px com
   logo, grupos PRINCIPAL/FINANCEIRO, itens com ícone e badge, cartão de meta, perfil + Sair, e uma
   pílula obsidiana (texto neon) que desliza (gsap, back.out) até o item ativo. Renderizar o toast do contexto aqui.
3. Ajustar App.jsx: rotas aninhadas /gym/painel|alunos|mensalidades|caixa|treinos com
   ProtectedRoute (instructor sem Mensalidades/Caixa); ocultar TopCommandBar em /gym/*.
4. Criar src/hooks/useGymMetrics.js (seção 4.1) e src/hooks/useGymMotion.js (seção 6.2).
5. Criar OverviewPage.jsx com 4 KpiCard (sparkline), gráfico Linha/Barras em SVG, rosca,
   tabela de vencimentos com "Confirmar PIX" (confirmStudentPayment) e cartão "Alunos sumidos".
6. Sem emoji, status sempre com texto, foco visível, prefers-reduced-motion respeitado,
   cleanup com gsap.context().revert().
Critério: números batem com o store; Confirmar PIX atualiza receita, atrasados, meta e toast.
Não remova o GymAdminPage.jsx antigo ainda.
```

---

## 12. Limites desta especificação

- O vídeo mostra 4 telas (Painel, Insights, Arquivos, Tokenização). **Alunos e Mensalidades são adaptações** dessas telas ao domínio da academia; Caixa/DRE, Treinos A–E e Avaliações **não aparecem no vídeo**: devem herdar os mesmos componentes e tokens.
- O protótipo foi validado quanto à sintaxe de JavaScript, mas não foi visto em um navegador por quem o escreveu; confira cores, espaçamentos e animações contra o vídeo.
- As variações percentuais dos KPIs no protótipo são ilustrativas.

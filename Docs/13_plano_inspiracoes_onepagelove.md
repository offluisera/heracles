# 13 — Plano de implementação: inspirações do One Page Love

> Data: 14/11/2026 · Escopo: landing pública (`src/pages/LandingPage.jsx` e `src/components/landing/*`)

## 0. Regras deste plano

- **Paleta não muda.** Fundo `#101010`, cartão `#161616`, elevado `#1F1F1F`, destaque `#CCFF00`, texto `#FFFFFF`, apoio `#8E8E93`. Verde `#22C55E`, âmbar `#F59E0B` e vermelho `#EF4444` só no semáforo.
- **Fontes não mudam.** Big Shoulders Display nos títulos, Instrument Sans no texto.
- **Notebook (`NotebookScroll`) e celular (`PhoneScroll`) ficam.** As ideias abaixo enfeitam e reforçam as duas cenas, sem trocar nenhuma delas.
- **Hero fica como está.** A troca do hero já foi testada e recusada. Aqui só entram melhorias opcionais, fora do hero (item 3.4).
- **Nada inventado.** Sem selo de prêmio, depoimento, logo de cliente ou número que não exista. Onde a referência usa prova social que não temos, a troca é por um fato real do produto.
- **Nada copiado.** Pegamos o padrão (a ideia de layout ou movimento), nunca código, texto, imagem ou efeito de assinatura dos sites.
- **Movimento com freio.** Tudo respeita `prefers-reduced-motion` (fica parado e visível) e usa só `transform` e `opacity`.

## 1. Sites analisados

| Site | Por que importa para nós | O que pegamos |
|---|---|---|
| [Dropset](https://onepagelove.com/dropset) | App de treino, escuro, com celular como peça central. É o mais perto do HERACLES. | Celular com **rótulos ligados por linhas** às partes da tela · **título grande em dois tons** entre seções · **cartões de recurso com recorte real da UI** · **botão de CTA fixo** |
| [Midnight](https://onepagelove.com/midnight-2) | Página atmosférica de produto, com texto controlado pelo scroll. | **Frase que acende palavra por palavra** no scroll · **brilho borrado** suave atrás das peças · demo em loop |
| [Wowww studio](https://onepagelove.com/wowww-studio) | Estúdio com letra 3D cromada, partículas e contato divertido. | **Wordmark do rodapé que reage** (opcional) · **CTA final com "conversa" animada** no lugar de um formulário seco |
| [XFit Workshop](https://onepagelove.com/xfit-workshop) | Página escura de crossfit. | **Linha do tempo que acende com o scroll** |
| [Congrue](https://onepagelove.com/congrue) | Escuro industrial com destaque limão (a nossa paleta). | **Rótulos em fonte mono** pequena · demo interativa do produto · CTA limão sempre à vista |
| [Flashform](https://onepagelove.com/flashform) | Limão ácido sobre quase-preto, tipografia gigante e fragmentada. | **Tipografia gigante quebrada** no CTA final e no rodapé |
| [Clips](https://onepagelove.com/clips) | Escuro, alto contraste, limão, grade de demos animadas. | **Grade modular de mini demos em loop** |
| [Playback](https://onepagelove.com/playback) | Demo do produto contada pelo scroll. | Confirma o caminho que já seguimos com o notebook e o celular. Nada novo a copiar. |

O conector MCP do One Page Love (`https://api.onepagelove.com/mcp`) não foi instalado. A pesquisa foi feita direto no site.

## 2. Mapa da página hoje

```
Faixa promo → Hero (painel recepção) → Faixa que corre → #comparativo → #calculadora
→ #como-funciona (NOTEBOOK, 4 passos) → #aluno-app (CELULAR, 4 passos)
→ #planos (Olympus com "Visão do dono da rede") → #faq → #demonstracao → Wordmark → Rodapé
```

## 3. Ideias por seção (com prioridade)

Legenda de esforço: **P** = até meio dia · **M** = 1 a 2 dias · **G** = 3 dias ou mais.

### 3.1 Celular com rótulos ligados (Dropset) — prioridade 1 · esforço M

**Onde:** `PhoneScroll` (cena desktop, depois do dock).

**Ideia:** cada passo da direita ganha uma linha fina limão até a parte da tela que ele explica: 01 → card "Treino de hoje", 02 → campo "Carga", 03 → barra "Descanso", 04 → cartão do PIX. Só a linha do passo ativo aparece forte; as outras ficam em 15%.

**Como:**
- Já temos a matriz que leva o app (390×851) para a tela do vídeo (`homography` em `phoneStage.js`). Com ela, um ponto do app (ex.: centro do campo "Carga") vira um ponto na tela.
- O ponto de cada alvo vem do iframe: `iframe.contentDocument.querySelector(alvo).getBoundingClientRect()` (mesma origem, já funciona).
- A linha é um `<svg>` por cima de tudo (`pointer-events:none`): `path` do bullet do passo até o ponto, com uma bolinha limão pulsando no ponto. Ela é desenhada com `stroke-dashoffset` (GSAP, 0,5 s) ao trocar de passo.
- A posição é recalculada no `tick` só quando o frame ou o passo mudam. Depois do dock o celular para, então custa pouco.

**Aceite:** a linha nunca atravessa o texto; some em telas abaixo de 1100px (não há espaço); com reduced-motion aparece pronta, sem desenhar.

### 3.2 Rail que acende com o scroll (XFit) — prioridade 1 · esforço P

**Onde:** a lista de passos do notebook (`.nbs-rail`) e do celular (`.ph-rail`).

**Ideia:** hoje o rail é uma linha cinza e o passo ativo muda de uma vez. Ela passa a ter um preenchimento limão que cresce junto com o progresso dentro dos 4 passos, e o número do passo acende quando o preenchimento chega nele.

**Como:** um `<i class="rail-fill">` com `transform: scaleY(var(--fill))`. O `--fill` sai do mesmo `p` que já calcula o passo ativo: `(p - P_STEPS) / (P_STEP_LEN * 4)`, limitado a 0..1.

**Aceite:** o preenchimento acompanha o scroll nos dois sentidos, sem pulo; 60 fps (só `transform`).

### 3.3 Título grande em dois tons entre as cenas (Dropset) — prioridade 1 · esforço P

**Onde:** no respiro entre o notebook e o celular (hoje é uma faixa vazia de `h-16 sm:h-24`) e antes dos planos.

**Ideia:** um "momento de tipografia" de uma tela só, com duas linhas em Big Shoulders gigante (`clamp(64px, 12vw, 200px)`):
- Antes do celular: `NA RECEPÇÃO,` (branco) / `E NO BOLSO.` (`#8E8E93`, recuada para a direita). Faz a ponte "painel da academia → app do aluno".
- Antes dos planos: `SEM CATRACA.` / `SEM PLANILHA.`

**Como:** componente `TypeMoment` com duas linhas. A segunda entra deslizando 6% na horizontal quando a seção chega a 60% da tela (ScrollTrigger, uma vez só).

**Aceite:** uma ideia por tela, nada além das duas linhas; em 390px cada linha cabe sem quebrar.

### 3.4 Frase que acende no scroll (Midnight) — prioridade 2 · esforço P

**Onde:** abertura do `#comparativo`, no lugar do parágrafo cinza da direita.

**Ideia:** uma frase manifesto em tamanho grande (32–44px) começa toda em `#8E8E93/35%`, e cada palavra vai ficando branca conforme o scroll passa pela seção. As palavras-chave ("R$ 0", "celular", "PIX") acendem em limão.

**Texto proposto:** "Catraca custa de R$ 8.500 a R$ 18.000, quebra no horário de pico e mesmo assim deixa quem não pagou entrar. O HERACLES troca isso por R$ 0 em hardware e uma ficha que só abre com o PIX em dia."

**Como:** dividir em `<span>` por palavra e usar ScrollTrigger com `scrub` em `opacity`/`color`. O texto completo fica num `aria-label` no bloco, e os spans recebem `aria-hidden`.

**Aceite:** legível do começo ao fim; com reduced-motion já aparece toda branca.

### 3.5 Brilho borrado atrás das peças (Midnight) — prioridade 2 · esforço P

**Onde:** atrás do notebook e do celular (`.nbs-glow`, `.ph-glow`) e no CTA final.

**Ideia:** trocar o radial fixo por duas manchas grandes e borradas (limão 10% e verde 6%) que derivam bem devagar (ciclo de 18 s). O fundo ganha profundidade sem nova cor.

**Como:** dois `div` com `filter: blur(80px)` e `@keyframes` de `transform`. Ficam parados com reduced-motion e são pausados quando a seção sai da tela (o `IntersectionObserver` já existe nas cenas).

**Aceite:** sem queda de fps no notebook (medir no DevTools > Performance, abaixo de 2 ms por frame a mais).

### 3.6 Cartões de recurso com recorte real da UI (Dropset + Clips) — prioridade 2 · esforço M

**Onde:** nova seção curta `#recursos`, logo depois do celular e antes dos planos. Ela substitui a faixa que corre embaixo do hero, que só lista recursos em texto.

**Ideia:** uma grade bento 3×2 em que cada cartão mostra um pedaço real do produto, vivo e em loop curto (2,5–4 s):

| Cartão | Recorte real | Loop |
|---|---|---|
| Semáforo | 3 linhas de aluno (verde, âmbar, vermelho) do painel | a linha âmbar vira verde |
| Baixa PIX | botão "Confirmar PIX" + valor do caixa | o caixa sobe R$ 149,90 |
| Radar anti-evasão | aluno "sumido há 12 dias" + botão WhatsApp | o selo pisca 1× |
| DRE de balcão | mini barras de receita × despesa | as barras crescem |
| Ficha no celular | card "Treino de hoje" do app | troca A → B |
| Offline | ícone de nuvem cortada + "Sincroniza quando voltar" | a nuvem reconecta |

**Como:** reaproveitar as peças que já existem (`HeraclesDashboardMock`, `StatusPill`, `StudentHome`) em escala reduzida, sem iframe. O loop roda com CSS `@keyframes` e pausa fora da tela. O título de cada cartão tem uma linha só, com um substantivo.

**Aceite:** nenhuma informação nova inventada; cada cartão cabe em 1 tela em 390px (empilhados).

### 3.7 CTA fixo no celular (Dropset "Sticky CTA") — prioridade 1 · esforço P

**Onde:** global da landing, só abaixo de 768px.

**Ideia:** depois que o hero sai da tela, aparece uma barra fina no rodapé com "Agendar demonstração" (limão, 48px). Ela some quando o `#demonstracao` ou o rodapé entram na tela, para não repetir o botão.

**Como:** `IntersectionObserver` no hero e no `#demonstracao`; `transform: translateY` para mostrar e esconder; `padding-bottom: env(safe-area-inset-bottom)`.

**Aceite:** nunca cobre o botão "Confirmar PIX" nem o rodapé; tem foco pelo teclado; o mesmo botão não aparece duas vezes na mesma tela.

### 3.8 Rótulos em fonte mono (Congrue) — prioridade 3 · esforço P

**Onde:** sobretítulos (`COMO FUNCIONA`, `PLANOS TRANSPARENTES`…), números de passos e dados técnicos do rodapé.

**Ideia:** trocar os sobretítulos em Instrument Sans bold por uma mono pequena (11px, `letter-spacing: .08em`), com um prefixo de índice: `[02] COMO FUNCIONA`. Dá o ar "sistema operacional de academia" sem mexer na paleta.

**Como:** carregar `JetBrains Mono` 500 (um peso só) do Google Fonts e criar a classe `.eyebrow` em `index.css`. As 8–10 ocorrências passam a usar essa classe.

**Aceite:** só uma fonte nova, com `font-display: swap`; nenhuma mudança de layout ao trocar.

### 3.9 CTA final como conversa no WhatsApp (Wowww "contato divertido") — prioridade 3 · esforço M

**Onde:** `#demonstracao`.

**Ideia:** do lado direito do CTA, uma bolha de WhatsApp vai sendo "digitada": "Oi! Tenho uma academia com 250 alunos e quero ver o HERACLES funcionando." O número de alunos vem da calculadora, se a pessoa usou. O botão leva para o mesmo `LeadModal` de hoje.

**Como:** efeito de digitação com `steps()` (CSS) ou GSAP `TextPlugin`; o estado da calculadora sobe para `LandingPage`, onde já fica.

**Aceite:** é o mesmo fluxo de lead de hoje; nada é enviado sem clique.

### 3.10 Wordmark do rodapé que reage (Wowww + Flashform) — prioridade 3 · esforço M

**Onde:** `KineticMonumentalWordmark`.

**Ideia:** as letras de `HERACLES.` entram quebradas (deslocadas e com recorte, ao estilo Flashform) quando o rodapé aparece. No hover, cada letra ganha um brilho metálico que segue o mouse (gradiente cinza → branco → cinza recortado no texto). Isso imita o cromado do Wowww sem WebGL.

**Como:** `background-clip: text` com gradiente animado por `--mx` (posição do mouse). A entrada usa `clip-path` por letra com GSAP stagger.

**Aceite:** sem WebGL e sem partículas (custo alto para pouco ganho); com reduced-motion fica estático.

## 4. O que fica de fora (e por quê)

- **Selo de prêmio sob o título (Dropset):** não temos prêmio. Inventar quebra a regra "nada inventado".
- **Depoimentos girando (Wowww):** não temos depoimentos reais. Se surgirem, voltam como uma seção nova.
- **Letras 3D e partículas WebGL (Wowww):** pesam muito para uma landing que já tem duas cenas pesadas (os frames do notebook e do celular, mais o iframe).
- **Fundo creme (Midnight):** muda a paleta.
- **Mexer no hero:** decisão já tomada (voltou ao original).

## 5. Ordem de execução

| Fase | Itens | Esforço total | Resultado |
|---|---|---|---|
| **1 — Ganho rápido** | 3.2 rail que acende · 3.3 títulos em dois tons · 3.7 CTA fixo no celular | ~1,5 dia | As cenas ficam mais "lidas", e a conversão no celular melhora |
| **2 — Peças de destaque** | 3.1 celular com rótulos ligados · 3.4 frase que acende · 3.5 brilho borrado | ~3 dias | O celular vira a peça premium da página; o comparativo ganha força |
| **3 — Conteúdo novo** | 3.6 bento com UI real (e saída da faixa que corre) | ~2 dias | Recursos mostrados com o produto, não com texto |
| **4 — Acabamento** | 3.8 rótulos mono · 3.9 CTA WhatsApp · 3.10 wordmark | ~2,5 dias | Identidade mais própria, final da página memorável |

Cada fase fecha com:
1. `npx vite build` sem erro.
2. Conferência visual em 1440×900, 1361×669, 1024×768, 768×1024 e 390×844.
3. Teste com `prefers-reduced-motion: reduce` (nada some, nada se mexe).
4. Lighthouse mobile: Performance ≥ 80, Acessibilidade ≥ 95, CLS < 0,05.

## 6. Arquivos que vão mudar

| Arquivo | Itens |
|---|---|
| `src/components/landing/PhoneScroll.jsx` + `phone-scroll.css` | 3.1, 3.2, 3.5 |
| `src/components/landing/NotebookScroll.jsx` + `notebook-scroll.css` | 3.2, 3.5 |
| `src/components/landing/TypeMoment.jsx` (novo) | 3.3 |
| `src/components/landing/ScrollLitText.jsx` (novo) | 3.4 |
| `src/components/landing/FeatureBento.jsx` (novo) | 3.6 |
| `src/components/landing/MobileStickyCta.jsx` (novo) | 3.7 |
| `src/pages/LandingPage.jsx` | 3.3, 3.4, 3.6, 3.7, 3.9 |
| `src/index.css` + `index.html` (fonte mono) | 3.8 |
| `src/components/ui/KineticComponents.jsx` | 3.10 |

## 7. Decisões pendentes

1. **Bento (3.6):** a faixa que corre embaixo do hero sai, ou fica junto?
2. **Fonte mono (3.8):** pode entrar uma fonte nova, ou fica só com as atuais?
3. **Textos dos títulos em dois tons (3.3) e da frase que acende (3.4):** aprovar ou ajustar antes de codar.

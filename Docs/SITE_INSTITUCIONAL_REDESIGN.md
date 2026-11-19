# HERACLES. — Análise e redesenho do site institucional (`/`)

> **Escopo:** `src/pages/LandingPage.jsx` (1.589 linhas), `src/index.css`, `src/components/ui/KineticComponents.jsx` e os textos do CMS em `src/lib/seedData.js`.
> **Método:** leitura do código + contagem de padrões de estilo + **11 prints da página publicada** (desktop, ~1366 px de largura). A seção 3.7 lista o que os prints confirmaram ou corrigiu. **Mobile continua não verificado** (nenhum print de celular até agora); onde algo depende disso, está marcado como *(verificar)*.
> **Referência de processo:** guia de *frontend design* (plano de tokens → revisão contra o brief → implementação → autocrítica).

---

## 0. Resumo em 30 segundos

1. **A identidade escolhida é válida** (obsidiana, neon `#CCFF00`, cantos retos, brutalismo esportivo) e está fixada no seu resumo do projeto, então ela **fica**. Mas essa combinação (fundo quase preto + um verde-ácido + zero raio + bordas finas) é também um dos visuais mais repetidos em páginas geradas por IA. **A paleta sozinha não diferencia a marca; o conteúdo do universo da academia é que precisa diferenciar.**
2. **O melhor ativo do produto está escondido:** o ciclo *aluno atrasado → ficha trava → recepção confirma PIX → ficha destrava* é visual, é único e dura 5 segundos. Nos prints, o demo fica **abaixo de uma foto de academia e fora da primeira tela** (em ~1366×670 só se vê a foto e os números). **Ele deve ser o herói da página.**
3. **A página não tem como converter.** Não há WhatsApp, formulário ou e-mail em lugar nenhum. Todos os CTAs levam a `/gym` ou `/app` (áreas internas). Um dono de academia interessado **não tem como falar com você**.
4. **A fonte de display provavelmente não está carregando, nem na sua máquina.** `@font-face` usa só `local('King Extra Bold Rounded')` / `local('Syne ExtraBold')`. Nos prints os títulos aparecem numa sans geométrica comum (cara de Plus Jakarta Sans 800), **não** na arredondada "King Rounded" nem na larga Syne. Ou seja, o fallback já é o que o seu navegador mostra, e é o que todo visitante vê. Para fechar a dúvida, confira no DevTools (Network > Font, ou Computed > Rendered Fonts).
5. **O texto fala da engenharia do sistema, não do resultado para o dono**: "engrenagem", "arquitetura multi-tenant", "padrão de engenharia", e até o rodapé descreve o próprio design ("Estética Brutalismo Escultural Olímpico • Alinhamento numérico").

---

## 1. Quem fala com quem

| Item | Definição |
|---|---|
| **Produto** | Sistema de gestão de academia (cobrança, semáforo de vencimentos, DRE) + web app de treino no celular do aluno |
| **Público da página** | Dono/gerente de academia pequena e média, no Brasil, hoje com catraca e/ou ficha de papel e planilha |
| **Trabalho principal da página** | Fazer o dono entender em segundos o que o sistema faz e **marcar uma demonstração** |
| **Objeção nº 1** | "Se não tem catraca, quem não pagou entra e treina do mesmo jeito?" |
| **Prova que ele quer** | Funciona no celular dos alunos? Funciona sem sinal? Quanto custa? Quanto tempo para migrar? |

> **Ponto de honestidade do produto:** pelo código, o sistema bloqueia a **ficha digital** e avisa a recepção; ele **não trava a porta**. A página precisa dizer isso com clareza (ver seção 5.7), porque o dono vai perguntar em 3 segundos.

---

## 2. O que funciona e deve ser preservado

- Contraste forte, foco visível em neon (`*:focus-visible`), `prefers-reduced-motion` respeitado nos componentes Kinetic.
- A **calculadora de impacto** e a **matriz "catraca vs. HERACLES"**: argumentos concretos para o dono.
- Os **4 passos operacionais**: aqui a numeração `01–04` é legítima, porque é uma sequência real.
- Hero com `h1` semântico, imagem com `alt`, marquee marcado `aria-hidden`.
- Números em `tabular-nums` (combina com a ideia de placar).
- Preços e textos editáveis pelo CMS (mantém a agilidade do dono do SaaS).

---

## 3. Diagnóstico

### 3.1 Conversão (o mais urgente)

| Problema | Evidência | Impacto |
|---|---|---|
| Sem canal de contato | Nenhum `wa.me`, `mailto`, `<form>` ou `<input>` em `LandingPage.jsx` | Zero leads |
| CTAs apontam para áreas internas | `to="/gym"` (linhas 543, 848, 1383, 1481), `to="/app"` (983, 1491) | Visitante cai no painel ou no login (com as guardas de rota, cai no `/login` fora do modo demo) |
| CTA principal é "Ver Planos & Licenciamento" | Hero, linha ~340 | Pede decisão de preço antes de entender o valor |
| CTA final manda "acessar o Painel Operacional" | Linha ~1470 | Linguagem de quem já é cliente |

### 3.2 Tipografia

| Problema | Evidência |
|---|---|
| Fonte de display não é baixada | `index.css`: `src: local(...)` sem `url()` |
| Display **arredondada** num sistema **brutalista de cantos retos** | "King Rounded" contradiz a geometria do resto da interface |
| Excesso de caixa alta | 91 usos de `uppercase`; todos os títulos em maiúsculas, inclusive frases longas ("CATRACAS FÍSICAS SÃO UM IMPOSTO INÚTIL SOBRE O SEU CAIXA.") |
| Texto minúsculo demais | 51 usos de `text-[10px]`/`text-[11px]` em rótulos e legendas; cinza `#8E8E93` nesse tamanho cansa a leitura |
| Espaçamento de letras largo em tudo | 43 usos de `tracking-wider/widest/[0.1x–0.2em]` |
| Sem escala tipográfica definida | tamanhos soltos (`text-3xl sm:text-5xl`, `text-2xl`, `text-[66px]`…) |

### 3.3 "Marcas de template" (padrões repetidos que denunciam página genérica)

- **Eyebrow em caixa alta e numerado acima de todo título**: `01 / TESE DE ENGENHARIA OPERACIONAL`, `02 / ANATOMIA…`, `03 / …`, até `06`. Seções de uma landing **não são uma sequência**; a numeração não informa nada.
- **Textos com pontos médios** (15 ocorrências de `•`): `ENGENHARIA OLÍMPICA • ZERO CATRACA & RETENÇÃO REAL`, `OLYMPUS • MULTI-UNIDADES ILIMITADO`, `Sem taxa de implantação • Sem fidelidade forçada • Migração inclusa`.
- **Rótulos "PALAVRA — fragmento"**: `Semáforo de Vencimentos — Unidade Olympus Iron`.
- **Selo com marcador quadrado neon + caixa alta** no topo do hero.
- **Hero com "número grande + rótulo pequeno"** ×3 (`ZERO CATRACA`, `1 CLIQUE`, `+10 DIAS`): é o tratamento padrão de SaaS.
- **Neon em tudo**: `#CCFF00` aparece 63 vezes. Quando tudo brilha, nada é prioridade.
- **Meta-texto sobre o próprio design** exibido ao visitante: `BRUTALISMO ESCULTURAL OLÍMPICO • KINETIC TYPOGRAPHY SYSTEM • 60FPS` (wordmark) e `Estética Brutalismo Escultural Olímpico • Persistência Offline-First` (rodapé). O dono da academia não compra "60 fps".

### 3.4 Movimento

Há movimento **em todo lugar**, e todo ele sem ação do usuário:
marquee infinito + `KineticText` palavra-a-palavra em 7 títulos + `ScrollTrigger` em cada seção + contadores + wordmark letra-a-letra com hover + botões "slot-roll" em todos os CTAs.
Quando tudo se mexe, o olho não sabe para onde ir; e o único movimento que **responde a uma ação** (o demo de baixa PIX) fica sem destaque.

### 3.5 Conteúdo e credibilidade

- **Vocabulário de engenharia** no lugar de vocabulário do dono: "engrenagem", "arquitetura SaaS multi-tenant", "dimensão operacional", "padrão olímpico", "esculpa o caixa".
- **Sem prova social**: nenhum cliente, depoimento, número real ou caso. O "Olympus Iron" aparece como unidade fictícia (seed).
- **Fotos genéricas de academia** (Unsplash, `grayscale contrast-125`): servem a qualquer academia ou a qualquer concorrente, e **não mostram o produto**. A seção "Ambientes de Alta Performance" não ajuda a vender software.
- **Números sem fonte**: faixa de catraca R$ 8.500–18.000 e ticket R$ 149,90 fixo na calculadora. *(Se o dono duvidar de um número, desconfia do resto.)*
- **Objeção principal enterrada**: a pergunta sobre aluno inadimplente aparece como 1ª do FAQ, mas só no fim da página.

### 3.6 Performance e acessibilidade

- `LandingPage.jsx` tem ~74 KB num único arquivo; GSAP + ScrollTrigger carregados já na entrada. Cortando o movimento decorativo, o ScrollTrigger pode sair do bundle da landing.
- Imagens do Unsplash por URL externa, sem `width`/`height` (risco de salto de layout) e sem otimização própria.
- Status do semáforo por emoji (🟢🟡🔴) e cor: precisa também de texto.
- Textos de 10–11 px.
- `aria-live` ausente no demo (quem usa leitor de tela não percebe a mudança de estado).

---

### 3.7 Confirmado (e corrigido) pelos prints do site publicado

**O que funciona bem e deve ser preservado** (visto nos prints): a **tabela comparativa** catraca × HERACLES (clara e escaneável), os **4 passos** com numerais grandes (a numeração é legítima aqui), o **mock do semáforo** na seção "Anatomia" (fala a língua da recepção: "Em dia (142) · Vencendo (9) · Atrasados (4)", botão *Confirmar PIX*), os **cards de plano** legíveis e o ritmo geral de espaçamento.

| # | Onde | O que o print mostra | Correção |
|---|---|---|---|
| 1 | Todos os títulos | Fonte de display = sans geométrica comum (fallback). Confirma o achado do `@font-face` com `local()` | Hospedar a fonte (seção 4.2) |
| 2 | Títulos e marquees | **Espaço entre palavras muito apertado** ("CALCULE O IMPACTO ANUAL NA SUA" quase vira uma palavra só; marquee "DRE EM TEMPO REAL TABULAR-NUMS" idem). Causa: `tracking` negativo (`-0.035em`) em caixa alta | `letter-spacing` ≥ `-0.01em` em títulos, `word-spacing: 0.08em`, e caixa de frase |
| 3 | Hero | Na 1ª tela (~1366×670) aparecem selo, título de 3 linhas, subtítulo e a **foto de academia**; o demo "Experimente clicar em [Confirmar PIX]" e os botões do hero ficam **cortados/abaixo da dobra** | Demo como herói, sem foto acima dele (seção 5.1) |
| 4 | Topo e CTA final | Botões do topo: **App do aluno** e **Painel da academia**; CTA final: **Abrir painel da academia** / **Abrir web app do aluno**. Não existe "falar com a gente" em nenhuma tela | Seção 9 |
| 5 | Faixa neon no topo | Banner neon de largura total + selo neon + CTA neon + rótulos neon, tudo na 1ª tela. O banner usa emoji (⚡) e caixa alta | Neon só no CTA; banner em fundo Grafite com texto normal e data de término |
| 6 | Entre seções | **Dois** marquees (um escuro, outro neon com "TITAN • ATÉ 500 ALUNOS ◆ OLYMPUS…"). O 2º repete a seção de planos logo acima do próprio bloco de planos | Remover os dois |
| 7 | Calculadora | (a) "**+10 / mês**" de alunos retidos, mas a receita anual R$ 17.988 = 10 alunos × 12 meses × R$ 149,90: **o rótulo e a conta não batem**; (b) "Economia em catracas R$ 14.800" aparece **sem subtrair a assinatura** (Titan = R$ 249 × 12 = R$ 2.988/ano) e sem mostrar de onde vem o número; (c) ticket e % de retenção fixos e escondidos | Mostrar premissas editáveis, **economia líquida** (economia − assinatura), plano recomendado para o porte escolhido, e corrigir o rótulo |
| 8 | Planos | **Colunas desalinhadas**: o selo "Recomendado" empurra o título, o preço e a lista do Titan ~30 px abaixo dos outros. Também há emoji quebrando linha sozinho ("Contador de Ofensivas (🔥)") | Reservar o espaço do selo em todas as colunas (ou posicioná-lo de forma absoluta); remover emoji de itens de lista |
| 9 | Galeria "Ambientes" | Fotos P&B de banco de imagens com **numeração 01–04** (não é sequência), rótulos neon em caixa alta e legendas com nome de **cliente fictício** ("Olympus Iron Club") como se fosse real; "Ficha Digital no Chão de Treino (Zero Papel)" ilustrada por foto de um homem fazendo rosca, **sem nenhum app visível** | Remover ou trocar por capturas reais; nunca apresentar unidade fictícia como cliente (marcar "unidade de demonstração") |
| 10 | 4 passos | Rodapé idêntico nos 4 cards ("FLUXO AUTOMATIZADO" + "HERACLES OS"). Não informa nada. E "HERACLES **OS**" é um nome de produto que não aparece em mais lugar nenhum | Remover; padronizar o nome (HERACLES.) |
| 11 | Rodapé / wordmark | No logotipo gigante, o **R e o A se sobrepõem** (tracking `-0.045em` em ~215 px) e o "H" aparece num branco amarelado (provável estado de hover/transição no momento do print). Linhas "BRUTALISMO ESCULTURAL OLÍMPICO", "KINETIC TYPOGRAPHY SYSTEM • 60FPS" e "PADRÃO DE ENGENHARIA… `tabular-nums`" (em fonte monoespaçada neon) estão **visíveis ao público** | Tracking ≥ `-0.02em` (ou fonte condensada, que resolve a colisão); remover os textos de meta-design |
| 12 | Rodapé | Links públicos para "**Governança Master Admin & CMS**" e "Portal de Autenticação" | Só "Entrar" para clientes |
| 13 | Menu superior | `Zero catraca · Plataforma · Operação · Unidades · Planos · FAQ`. "Unidades" leva à galeria de fotos (soa como lista de filiais) | `Como funciona · Quanto economiza · Planos · Dúvidas` |
| 14 | Seção "Anatomia" | Subtítulo em caixa alta cinza pequena ("SELECIONE UMA ENGRENAGEM ABAIXO…") e rótulo "PAINEL DA DIREÇÃO & RECEPÇÃO" em caixa alta neon | Frase normal, 15–17 px |

---

## 4. Plano de design (tokens)

### 4.1 Cor — mantém a direção do brief, com regra de uso

| Nome | Hex | Papel |
|---|---|---|
| Obsidiana | `#101010` | Fundo da página |
| Grafite | `#161616` | Superfícies (cards, demo) |
| Aço | `#A1A1A6` | Texto secundário (um pouco mais claro que `#8E8E93` para tamanhos pequenos) |
| Giz | `#F4F4F0` | Texto principal (levemente quente, em vez de branco puro) |
| **Neon olímpico** | `#CCFF00` | **Somente ação** (CTA primário, link ativo, foco) + **um** número por tela |
| Semáforo | `#22C55E` · `#F59E0B` · `#EF4444` | **Só como dado** (em dia / vencendo / atrasado), nunca decoração |

**Regra central:** o neon é a cor do **botão**; o semáforo é a cor do **estado**. Hoje as duas misturam e o tom verde do semáforo disputa com o neon. Separar os papéis faz o demo do hero ficar legível.

### 4.2 Tipografia — onde está a liberdade do brief

| Papel | Proposta | Por quê |
|---|---|---|
| **Display** | **Big Shoulders Display** (800–900), condensada de sinalização esportiva/industrial | Tem cara de placar e estádio, combina com cantos retos e substitui a display arredondada. Gratuita (Google Fonts), com `font-display: swap` |
| **Texto** | **Instrument Sans** (400/500/600), 17 px base | Sai do padrão Plus Jakarta/Inter dos SaaS; boa leitura em tela pequena |
| **Números do placar** | Display com `tabular-nums` | *(validar tabulares na fonte escolhida; se não houver, usar `font-variant-numeric` e testar)* |

> Se preferir manter a família atual, **hospede o arquivo** (`woff2` em `public/fonts` + `@font-face { src: url(...) }`). Qualquer que seja a escolha, a fonte precisa ser **baixada**, não `local()`.

**Escala (razão 1,25, base 17 px, fluida com `clamp()`):**
`13 · 17 · 21 · 27 · 33 · 42 · 53 · 66 · 83`
Tamanho mínimo de qualquer texto: **13 px**. Linhas de texto corrido: **≤ 65 caracteres**.

**Caixa alta:** só no logotipo **HERACLES.** (e, se testado, no `h1` quando tiver ≤ 8 palavras). Títulos de seção, botões, abas e rótulos: **caixa de frase**.

### 4.3 Forma
- Cantos retos e bordas de 1 px **mantidos** (é a assinatura).
- Hierarquia por **espessura de borda e escala**, não por mais caixas: o demo do hero ganha borda de 2 px em Aço; o resto fica com 1 px.
- Sem gradientes decorativos nem sombras suaves.

### 4.4 Princípios
1. **Um momento memorável:** o demo ao vivo da baixa de PIX no hero.
2. **Falar como o dono fala:** caixa, mensalidade, inadimplência, aluno que sumiu.
3. **Estrutura que informa:** numeração só nos 4 passos; bordas só onde separam coisas diferentes.
4. **Movimento que responde ao clique**, não que enfeita.
5. **Toda alegação com origem** ou suavizada.

---

## 5. Layout proposto, seção por seção

### 5.1 Hero: o demo é o herói

```
┌──────────────────────────────────────────────────────────────────────┐
│ HERACLES.             Como funciona   Planos   Dúvidas  [Agendar demo]│
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  Quem não pagou não abre            ┌─ Recepção ─────┐  ┌─ Celular ─┐│
│  a ficha. Sem catraca.              │ Gabriel Costa  │  │   🔒      ││
│                                     │ ● Atrasado 6d  │  │ Mensalidade│
│  O HERACLES trava a ficha de        │ [Confirmar PIX]│  │ vencida   ││
│  treino no celular de quem tem      │                │  │ PIX: ...  ││
│  mensalidade vencida e libera       │ Receita do mês │  └───────────┘│
│  no instante em que você            │ R$ 18.420      │                │
│  confirma o PIX.                    └────────────────┘                │
│                                                                      │
│  [Agendar demonstração]   Ver o sistema em 2 minutos                 │
│  Sem fidelidade · Migração inclusa                                   │
└──────────────────────────────────────────────────────────────────────┘
```

**Comportamento do demo (o único movimento "de destaque" da página):**
1. Estado inicial: aluno 🔴 *Atrasado*, celular mostra a tela de bloqueio com o PIX.
2. Clique em **Confirmar PIX**: a linha vira *Em dia*, o valor soma na receita do mês (contador), o celular troca para "Treino A" com animação de destrave.
3. Botão **Reiniciar** volta ao estado 1.
4. `aria-live="polite"` anuncia: "Mensalidade confirmada. Ficha liberada no celular do aluno."

Reaproveite `surface-card`, `KineticNumber` e a lógica do demo que já existe na coluna direita do hero (linhas ~400–560) e o mock de semáforo da seção "Anatomia" (visto nos prints, já com *Em dia / Vencendo / Atrasados* e *Confirmar PIX*); o trabalho é **reorganizar e dar protagonismo**, não reescrever. A foto de academia sai de cima do demo.

Alinhamento: texto à esquerda; demo à direita (7/5 colunas, como hoje); no mobile, texto primeiro e demo abaixo, **sem foto de stock acima do demo**.

### 5.2 Faixa de prova (só se existir prova real)
Logos, depoimento de um cliente real ou um número verificável do piloto. **Se ainda não houver, não preencha com inventado**: pule a seção e coloque "Piloto com [nome da academia] desde [mês]" quando existir.

### 5.3 Como funciona (os 4 passos): mantém a numeração
Passos 01–04 em linha horizontal no desktop, com a **cor do semáforo** de cada etapa como único elemento colorido (amarelo → vermelho → verde → verde). Cada passo: 1 frase do dono ("Três dias antes de vencer, você recebe o aviso e cobra pelo WhatsApp com 1 clique.").

### 5.4 Quanto você ganha (calculadora + comparação)
- Calculadora com **premissas editáveis** (número de alunos, ticket, % de evasão evitada) e fórmula visível. Hoje o ticket é fixo (R$ 149,90) e a retenção também.
- **Corrigir a conta e o rótulo** (print): "+10 / mês" × "receita anual R$ 17.988" só bate se forem **10 alunos retidos durante 12 meses**. Escolha uma das duas leituras e escreva-a ("10 alunos que continuam pagando por 12 meses").
- **Mostrar o resultado líquido**: economia em catracas + receita preservada **menos o custo da assinatura do plano recomendado** (ex.: Titan R$ 249 × 12 = R$ 2.988). O dono desconta isso de cabeça; se a página não desconta, ele desconfia do resto.
- Sugerir o **plano** conforme o porte escolhido (100 → Spartan, 250/500 → Titan, 800 → Olympus), com botão "Agendar demonstração" ao lado do resultado.
- Explicar de onde vem a economia de R$ 14.800 (ex.: "2 catracas + leitores + manutenção, estimativa") ou mostrar a faixa.
- Comparação "catraca vs. HERACLES": **manter** (hoje são 5 linhas, ótimo). Mudar só a linguagem do cabeçalho ("Dimensão operacional" → "O que muda", "Padrão olímpico HERACLES." → "Com o HERACLES"), corrigir a caixa alta e acrescentar a linha "Quem entra sem pagar" com resposta honesta (seção 5.8). A linha "R$ 0,00" precisa dizer "sem equipamento; assinatura a partir de R$ 149/mês".
- Fonte ou suavização para o custo de catraca: "a partir de R$ X (cotação em [mês/ano])" ou "pode passar de R$ X".
- Contadores animam **quando o usuário muda uma premissa**, não ao rolar a página.

### 5.5 O que cada pessoa vê (substitui "Anatomia do Ecossistema")
Três abas com nomes que o dono entende, e **capturas reais** do sistema:
**Recepção** · **Aluno** · **Dono da rede** (Master). Troque "Inspecione cada engrenagem do sistema" por "Veja o sistema como cada pessoa vê".

### 5.6 Para quem é (substitui a galeria de fotos de stock)
Uma faixa curta, com 3 fotos pequenas e rótulos ("Academia de bairro", "Estúdio de musculação", "Rede com várias unidades") ou **remova** até ter fotos reais. Foto de stock em escala de cinza não vende software.

### 5.7 Planos
3 planos, cada um com **"para quem é"** em 1 linha, 4–5 itens e o que muda entre eles. Destaque do plano recomendado por **borda de 2 px e posição**, não por selo em caixa alta.
Preços continuam vindo do CMS. **Alinhar as três colunas** (hoje o selo "Recomendado" desloca o Titan para baixo) e tirar emoji de itens de lista. Mostre "Sem taxa de implantação, sem fidelidade, migração inclusa" **uma vez**, em frase normal (sem `•`).

### 5.8 Dúvidas
Ordem: 1) **"E quem entra sem pagar?"** 2) Precisa baixar app? 3) E se a internet cair? 4) Quanto leva para migrar? 5) O que acontece com os dados?
Resposta honesta para a nº 1 (validar com o produto real): *o sistema bloqueia a ficha digital e coloca o aluno na lista da recepção; a porta continua sob controle de quem atende.* Se houver integração futura com controle de acesso, diga como roadmap, não como recurso atual.

### 5.9 CTA final e rodapé
- CTA final: "Veja o HERACLES funcionando na sua academia" → **Agendar demonstração** (WhatsApp/formulário). Fim dos links para `/gym` e `/app`.
- Rodapé: links úteis (como funciona, planos, dúvidas, contato, **Entrar** para clientes). Remover as linhas de "Padrão de Engenharia" e qualquer texto sobre estética.
- Manter o wordmark gigante **como assinatura estática** (sem hover por letra): é a identidade de marca; decide-se se fica ou se sai na revisão (ver 6).

---

## 6. Revisão do plano contra o brief (o que mudei e por quê)

| Primeira ideia | Parecia genérica? | Ajuste |
|---|---|---|
| Manter obsidiana + neon + borda fina e só "limpar" | Sim: é o visual-padrão do gênero | **Mantive** porque o brief fixa a direção, mas passei a identidade para o **conteúdo** (demo do semáforo, linguagem do dono, números de placar) |
| Hero com 3 números grandes e selo | Sim | Substituído pelo **demo vivo** |
| Mesma fonte de display, só trocar tamanhos | Sim | Troca por condensada de sinalização esportiva (contraste com o texto) |
| Fade-in em cada seção | Sim | Cortado; **um** momento de entrada (H1 + demo) |
| Eyebrow caixa alta em cada seção | Sim | Removido; só os 4 passos mantêm numeração |
| Marquee de slogans | Decorativo, repete o que o texto já diz | Removido |
| Foto de academia em cinza | Intercambiável | Removida/rebaixada; entra captura do produto |

---

## 7. Movimento (orçamento)

| Mantém | Corta |
|---|---|
| Entrada do H1 + demo no carregamento (1 sequência) | Marquee infinito |
| Resposta do demo ao clique (linha vira verde, contador sobe, celular destrava) | `KineticText` em todos os títulos (fica só no H1, ou nenhum) |
| Contador da calculadora ao mudar premissa | `ScrollTrigger` em cada seção |
| Transição de cor de 150 ms nos botões (`btn-tactile`) | Slot-roll em todos os botões; hover letra-a-letra do wordmark |

Sempre com `prefers-reduced-motion` desligando tudo, exceto a troca de estado do demo (sem animação).

---

## 8. Reescrita de textos (antes → depois)

| Onde | Antes | Depois (sugestão) |
|---|---|---|
| Selo do hero | ENGENHARIA OLÍMPICA • ZERO CATRACA & RETENÇÃO REAL | *(remover)* |
| H1 | ESCULPA O CAIXA E A RETENÇÃO DA SUA ACADEMIA. | **Quem não pagou não abre a ficha. Sem catraca.** *(alternativas: "Pare de comprar catraca. Trave a ficha de quem não pagou." / "Sua recepção confirma o PIX e a ficha destrava no celular do aluno.")* |
| Subtítulo | Abandone catracas caras, leitores biométricos lentos… Semáforo Financeiro… | O HERACLES bloqueia a ficha de treino no celular de quem está com a mensalidade vencida e libera assim que você confirma o PIX. |
| CTA primário | Ver Planos & Licenciamento | **Agendar demonstração** |
| CTA secundário | Inspecionar Plataforma por Dentro | Ver o sistema em 2 minutos |
| Seção 1 | CATRACAS FÍSICAS SÃO UM IMPOSTO INÚTIL SOBRE O SEU CAIXA. | Catraca custa caro e não cobra ninguém. |
| Seção 2 | INSPECIONE CADA ENGRENAGEM DO SISTEMA | Veja o sistema como cada pessoa vê |
| Seção 3 | COMO A SUA ACADEMIA OPERA EM 4 PASSOS | Do aviso de vencimento ao treino liberado, em 4 passos |
| Seção 4 | AMBIENTES DE ALTA PERFORMANCE | Para academias de bairro, estúdios e redes |
| Planos | PLANOS DE ASSINATURA PARA SUA ACADEMIA | Escolha pelo tamanho da sua academia |
| FAQ | PERGUNTAS FREQUENTES DE DIRETORES DE ACADEMIA | Dúvidas antes de começar |
| CTA final | ASSUMA O CONTROLE DO CAIXA E DA RETENÇÃO HOJE. | Veja o HERACLES funcionando na sua academia |
| Rodapé | Estética Brutalismo Escultural Olímpico • Persistência Offline-First… | *(remover)* |
| Banner promo | CONDIÇÃO DE LANÇAMENTO OLÍMPICO: Implantação + Migração… | Implantação e migração de alunos grátis para novas academias até [data]. |

Regras de texto: voz ativa, verbo no botão que diz o que acontece ("Agendar demonstração", não "Acessar"), mesma palavra para a mesma ação em toda a página, sem `•` como separador, sem jargão técnico. O texto do CMS deve ser **editado em caixa normal** e a classe `uppercase` retirada dos campos que ele alimenta.

---

## 9. Conversão: o que construir

1. **Botão de WhatsApp** (`https://wa.me/55DDDNUMERO?text=...`) com mensagem pré-preenchida: "Oi! Vi o HERACLES e quero uma demonstração para minha academia."
2. **Formulário curto** (nome, academia, nº de alunos, WhatsApp) gravando em uma coleção `leads` do Firestore, com regra de **somente criação** pública e validação de campos; sem leitura pública.
3. Campos novos no **Studio CMS** (Master): `cta_label`, `cta_whatsapp`, `hero_title`, `hero_subtitle`. Assim o dono do SaaS altera sem código.
4. **Link "Entrar"** discreto no cabeçalho (clientes existentes). A landing **não** lista `/master` nem `/gym` para visitantes.
5. **Medição:** evento de clique no CTA e envio de formulário (Firebase Analytics ou equivalente).

Regra de leads sugerida (a adaptar ao seu `firestore.rules` real):
```
match /leads/{id} {
  allow create: if request.resource.data.keys().hasOnly(['name','gym','students','phone','createdAt'])
                && request.resource.data.name is string && request.resource.data.name.size() < 100;
  allow read, update, delete: if false;
}
```
*(Leitura dos leads feita pelo Master via Cloud Function ou console; não exponha `leads` ao cliente.)*

---

## 10. Acessibilidade e desempenho (piso de qualidade)

- Nenhum texto abaixo de 13 px; contraste mínimo 4,5:1 (Aço `#A1A1A6` sobre `#101010` passa).
- Estados do semáforo com **texto + ícone + cor** ("Atrasado há 6 dias"), nunca só emoji/cor.
- `aria-live="polite"` no demo; botões com rótulo claro; ordem de tabulação seguindo a leitura.
- *Skip link* "Pular para o conteúdo".
- Imagens próprias em WebP/AVIF, com `width`/`height`, `loading="lazy"` (exceto a do hero, se existir).
- Fontes hospedadas, com `font-display: swap` e *fallback* de métrica parecida.
- Dividir `LandingPage.jsx` em componentes por seção (`Hero`, `HowItWorks`, `Calculator`, `Views`, `Plans`, `Faq`, `FinalCta`) e carregar GSAP só onde sobrar uso.
- Testar em 360 px, 768 px e 1440 px; sem rolagem horizontal.

---

## 11. Correções ao pacote que entreguei antes (`heracles-v2.zip`)

1. **`index.html`**: apague a linha `<link rel="preload" href="/fonts/KingExtraBoldRounded.woff2" ...>` **se esse arquivo não existir em `public/fonts/`**. Eu a incluí por suposição; sem o arquivo ela gera 404 e aviso no console.
2. **Rotas protegidas**: com `ProtectedRoute`, os botões da landing que levam a `/gym` e `/app` mandam o visitante para `/login` quando o modo demo está desligado. Esta é mais uma razão para trocar esses CTAs pelos de demonstração (seção 9).

---

## 12. Plano de implementação

| Fase | Entrega | Esforço | Pronto quando |
|---|---|---|---|
| **1. Conversão** | WhatsApp + formulário `leads`, CTAs novos no hero/planos/final, campos no CMS | Baixo–médio | Dá para pedir uma demonstração em ≤ 2 cliques |
| **2. Fonte e tipografia** | `@font-face` com arquivo hospedado, novas fontes, escala, fim do texto < 13 px, fim da caixa alta nos títulos | Baixo | Em aba anônima, a fonte de display aparece |
| **3. Limpeza de template** | Remover eyebrows numerados, selos, `•`, meta-texto do wordmark/rodapé, marquee | Baixo | Nenhum texto descreve o próprio design |
| **4. Hero com demo ao vivo** | Reorganizar o demo existente como herói, com `aria-live` e reinício | Médio | Clique em "Confirmar PIX" muda linha, receita e celular |
| **5. Copy** | Aplicar a tabela da seção 8, reordenar o FAQ | Baixo | Revisão do dono do produto |
| **6. Conteúdo real** | Capturas de tela do produto, prova social real, premissas editáveis na calculadora | Médio | Sem foto de stock explicando o produto |
| **7. Movimento** | Aplicar o orçamento da seção 7, remover ScrollTrigger se não usado | Baixo | Só um movimento de entrada + respostas a cliques |
| **8. Refatoração** | Quebrar `LandingPage.jsx` em componentes; imagens otimizadas | Médio | Arquivo principal < 300 linhas por componente |

**Ordem recomendada:** 1 → 2 → 3 → 5 → 4 → 7 → 6 → 8. As fases 1 a 3 corrigem o que mais pesa (contato, fonte, ruído) em poucas horas.

---

## 13. Critérios de aceite

- [ ] O hero mostra o demo do semáforo e o H1 em ≤ 12 palavras, e o primeiro CTA é "Agendar demonstração".
- [ ] Existe WhatsApp **e** formulário; nenhum CTA da landing leva a `/gym`, `/app` ou `/master`.
- [ ] A fonte de display carrega em aba anônima (arquivo hospedado).
- [ ] Nenhum texto menor que 13 px; nenhum eyebrow numerado, exceto os 4 passos.
- [ ] O neon `#CCFF00` aparece em no máximo 3 tipos de elemento (CTA, link ativo, foco) + 1 número.
- [ ] Nenhum texto exibido fala de "engenharia", "arquitetura", "60 fps" ou estética do próprio site.
- [ ] A pergunta "E quem entra sem pagar?" tem resposta clara e correta com o produto atual.
- [ ] Toda cifra de mercado (catraca, evasão) tem fonte ou linguagem de estimativa.
- [ ] Com `prefers-reduced-motion`, nada se move (o demo apenas troca de estado).
- [ ] Sem rolagem horizontal em 360 px; leitor de tela anuncia a mudança do demo.
- [ ] Na 1ª tela em 1366×670 aparecem o H1, o CTA "Agendar demonstração" **e** o demo (ou boa parte dele).
- [ ] Espaço entre palavras legível em todos os títulos (nenhuma frase "colada").
- [ ] Wordmark do rodapé sem sobreposição de letras.
- [ ] Os três cards de plano alinhados (título, preço e lista na mesma altura).
- [ ] Calculadora com premissas visíveis, rótulo coerente com a conta e resultado líquido da assinatura.
- [ ] Nenhuma unidade fictícia apresentada como cliente real; nenhum link público para Master/CMS.

---

## 14. Prompt pronto para sua ferramenta de IA (fases 1 a 3)

```
Contexto: React 19 + Vite + Tailwind + React Router v7 + GSAP (HERACLES, SaaS B2B para
academias). Arquivos: src/pages/LandingPage.jsx, src/index.css, src/lib/seedData.js
(cms_settings), src/components/ui/KineticComponents.jsx. Mantenha: fundo #101010/#161616,
bordas 1px, cantos retos, acento #CCFF00. NÃO altere a API do HeraclesContext.

Tarefa (FASES 1–3 de SITE_INSTITUCIONAL_REDESIGN.md):
1. CONVERSÃO: adicione botão "Agendar demonstração" (link wa.me com mensagem pré-preenchida,
   número vindo de cms_settings.cta_whatsapp) e um formulário curto (nome, academia, nº de
   alunos, WhatsApp) que grava em Firestore 'leads' (create-only; sem Firestore, guardar em
   localStorage no modo demo). Troque TODOS os <Link to="/gym|/app|/master"> da landing por
   esse CTA; mantenha só um link discreto "Entrar" (/login) no cabeçalho.
2. TIPOGRAFIA: no @font-face use arquivos woff2 hospedados (url(), font-display: swap) em vez
   de local(). Display: Big Shoulders Display 800; texto: Instrument Sans. Escala 13/17/21/27/
   33/42/53/66; mínimo 13px; linhas de texto ≤ 65ch. Remova `uppercase` dos títulos, botões e
   rótulos (mantenha só no logotipo HERACLES.). Reduza tracking para ≤ 0.08em.
3. LIMPEZA: remova os eyebrows "01 / …" "06 / …" (mantenha numeração só nos 4 passos
   operacionais), o selo do hero, os separadores "•" em frases, o KineticMarquee, o texto
   'BRUTALISMO ESCULTURAL OLÍMPICO • KINETIC TYPOGRAPHY SYSTEM • 60FPS' do wordmark e a linha
   "Padrão de Engenharia" do rodapé. Neon #CCFF00 apenas em CTA primário, link ativo e foco.
4. Aplique a tabela de textos da seção 8 em seedData.js (cms_settings) e nos títulos fixos.
Critério: sem rolagem horizontal em 360px; build sem erros; contraste ≥ 4.5:1.
```

---

## 15. Limites desta análise

- Vi 11 prints de **desktop**. Não vi o **mobile**: menu, hero em 360 px, tabela comparativa (que pode estourar a largura), demo e plano em coluna única continuam *(verificar)*. Também não vi o comportamento das animações (só imagens estáticas).
- As recomendações de fonte (Big Shoulders Display, Instrument Sans) precisam ser **testadas no navegador** (largura, números tabulares, desempenho). Se não servirem, mantenha o princípio: display condensada e angular + texto neutro e legível, ambos hospedados.
- As alegações do produto (bloqueio de ficha, funcionamento offline, radar de +10 dias) foram lidas no código e no seu resumo; **confirme cada uma no sistema real antes de publicá-las**.
- Valores de mercado (catraca, evasão) não foram verificados.

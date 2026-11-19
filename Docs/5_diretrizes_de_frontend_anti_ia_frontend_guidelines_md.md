# ⚡ HERACLES — Diretrizes de Engenharia de Interface (Craftsmanship & Anti-IA)

Este documento estabelece as regras estritas de desenvolvimento Front-end para que o ecossistema **HERACLES** tenha acabamento de software de elite (nível Linear, Raycast, Vercel e Apple Fitness+), eliminando qualquer aspecto genérico de "template gerado por IA".

---

## 1. Posicionamento e Identidade da Marca: HERACLES.
* **Significado:** Inspirado no semideus grego Héracles (força escultural, superação e os "12 Trabalhos"). Representa tanto o físico construído pelo aluno quanto a solidez financeira da academia.
* **Assinatura Tipográfica:** `HERACLES.` escrito em caixa-alta na fonte **King Extra Bold Rounded** em `#FFFFFF`, finalizado com o ponto geométrico em `#CCFF00` (Verde Neon).

---

## 2. Manifesto Anti-IA (Proibições Estritas de UI)

1. **PROIBIDO estética genérica de IA:** Nada de gradientes roxo/azul/rosa, fundos `slate-900` azulados padrão do Tailwind, sombras coloridas exageradas ou textos com `bg-clip-text` multicoloridos.
2. **PROIBIDO layouts simétricos de "Bento Grid" sem função:** Todo card nos painéis de gestão deve priorizar densidade de informação real. O dono da academia precisa ver sua lista de alunos e o caixa sem precisar rolar a página 4 vezes.
3. **PROIBIDO espaçamentos frouxos:** Interfaces profissionais usam respiro calculado, bordas de `1px` ultrafinas (`rgba(255, 255, 255, 0.08)`) e divisão clara de hierarquia por contraste tipográfico.
4. **PROIBIDO animações lentas ou elásticas demais:** Transições de uso diário devem durar entre `140ms` e `200ms` usando curvas físicas rápidas (`cubic-bezier(0.22, 1, 0.36, 1)`).
5. **PROIBIDO dados falsos irreais ("Lorem Ipsum" ou "John Doe"):** Todo desenvolvimento deve usar nomes brasileiros reais, exercícios reais (*Supino Inclinado com Halteres*, *Agachamento Livre*, *Puxada Alta Pronada*) e valores monetários formatados em `R$` com `tabular-nums`.

---

## 3. Filosofia de Interface & Referências Obrigatórias

### A. Invisible Details of Interaction Design (`interfaces.rauno.me`)
* **Física e Resposta Tátil:** Botões no mobile devem responder ao toque imediatamente com leve compressão (`active:scale-[0.98]`).
* **Alinhamento Numérico (`font-variant-numeric: tabular-nums`):** Obrigatório em **todos** os números do sistema (cronômetro regressivo, valores em R$, cargas em `kg`, datas de vencimento e contadores de séries).
* **Continuidade Espacial:** Ao editar a carga de um exercício ou abrir o cronômetro, a transição acontece no próprio contexto sem recarregar a vista.

### B. Governança e Consistência (`designsystemchecklist.com/pt` & `designsystems.one`)
* **Estados Completos de Componente:** Todo componente interativo deve possuir 5 estados desenhados: `Default`, `Hover`, `Active/Pressed`, `Focus-Visible` (borda `#CCFF00`) e `Loading` (**Skeletons** espelhados em `animate-pulse bg-white/[0.05]`, nunca spinners genéricos).

---

## 4. Ecossistema de Bibliotecas de Referência

| Biblioteca / Referência | Aplicação no Ecossistema HERACLES |
| :--- | :--- |
| **Coss UI (`coss.com/ui`) & ReUI (`reui.io`)** | Tabelas de alta densidade para o Semáforo de Vencimentos, filtros rápidos, badges minimalistas e modais de baixa financeira em 1 clique. |
| **Motion Primitives (`motion-primitives.com`)** | Transições suaves entre as divisões `Treino A / B / C` e dock flutuante do Cronômetro de Descanso no celular do aluno. |
| **Skiper UI (`skiper-ui.com`) & React Bits (`reactbits.dev`)** | Micro-interações no contador de constância (**🔥 Streak**), barras de progresso do treino e feedback de conclusão. |
| **GSAP (`gsap.com`) & Kinetics (`kinetics.colorion.co`)** | Coreografia de entrada da Landing Page escultural da HERACLES e gráficos de Evolução Corporal. |
| **Open Props (`open-props.style`) & Component Gallery** | Escalas tipográficas fluidas, curvas de animação e anatomia acessível de *Segmented Controls* e *Inline Edits*. |
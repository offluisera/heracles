# 🎨 HERACLES — Design System & Identidade Visual

O visual da **HERACLES** segue a estética **Brutalismo Escultural Olímpico**: fundo carbono profundo (`#101010`) que economiza bateria no celular do aluno dentro da academia, tipografia monumental em branco puro (`#FFFFFF`) e acentos cirúrgicos em **Verde Neon Olímpico (`#CCFF00`)**.

---

## 1. Tipografia

### Fonte da Logo / Marca (Display)
* **Nome Oficial:** `King Extra Bold Rounded` (MyFonts)
* **Referência:** `https://www.myfonts.com/pt/products/extra-bold-rounded-king-1102436`
* **Uso exclusivo:** Logotipo `HERACLES.`, títulos monumentais na Hero do site institucional, banners de conquista ("Treino Concluído!") e números de destaque.
* **Implementação CSS (`@font-face`):**
  Coloque os arquivos `.woff2` e `.woff` dentro da pasta `public/fonts/` do projeto:

```css
@font-face {
  font-family: 'KingRounded';
  src: url('/fonts/KingExtraBoldRounded.woff2') format('woff2'),
       url('/fonts/KingExtraBoldRounded.woff') format('woff');
  font-weight: 800;
  font-style: normal;
  font-display: swap;
}
```

### Fonte de Interface e Números (UI / Tabelas)
* **Nome:** `Plus Jakarta Sans` ou `Inter` (Google Fonts)
* **Regra Numérica Obrigatória:** Aplicar `font-variant-numeric: tabular-nums` (`tabular-nums` no Tailwind) em todos os preços, cronômetros, cargas em `kg` e datas de vencimento.

---

## 2. Paleta de Cores Semântica

| Token / Função | Hexadecimal | Descrição de Uso |
| :--- | :--- | :--- |
| **Background Principal (`canvas`)** | `#101010` | Fundo geral da aplicação (Carbon Black). |
| **Background Secundário (`card`)** | `#161616` | Fundo de cards de exercícios, modais, tabelas e barra lateral. |
| **Background Interativo (`hover`)** | `#1F1F1F` | Superfície de linhas de tabela em hover e inputs focados. |
| **Bordas Ultrafinas (`hairline`)** | `#262626` | Divisores de `1px` (`rgba(255,255,255,0.07)`). |
| **Texto Principal** | `#FFFFFF` | Títulos, nomes de alunos, nomes de exercícios e valores em caixa. |
| **Texto Secundário (`muted`)** | `#8E8E93` | Legendas, observações biomecânicas, datas e placeholders. |
| **Verde Neon (`accent`)** | `#CCFF00` | Botões principais (CTA), ponto final da logo `HERACLES.`, checkboxes marcados e indicadores ativos. |
| **Verde Neon Hover** | `#B8E600` | Estado de hover/press nos botões principais. |
| **Status: Em Dia** | `#10B981` | Badge de mensalidade ativa. |
| **Status: Vencendo / Alerta** | `#F59E0B` | Mensalidade vencendo em 3 dias ou aluno sumido (+10 dias). |
| **Status: Inadimplente** | `#EF4444` | Mensalidade atrasada e bloqueio de ficha. |

> **Regra de Ouro de Contraste:** Todo botão ou badge com fundo **Verde Neon (`#CCFF00`)** deve obrigatoriamente utilizar texto e ícones em **Preto Carbono (`#101010`)** em negrito (`font-extrabold`).

---

## 3. Configuração do TailwindCSS (`tailwind.config.js`)

```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        heracles: {
          bg: '#101010',
          card: '#161616',
          elevated: '#1F1F1F',
          border: 'rgba(255, 255, 255, 0.08)',
          white: '#FFFFFF',
          muted: '#8E8E93',
          neon: '#CCFF00',
          neonHover: '#B8E600',
        }
      },
      fontFamily: {
        logo: ['KingRounded', 'sans-serif'],
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'neon': '0 0 20px rgba(204, 255, 0, 0.22)',
      }
    },
  },
  plugins: [],
}
```
// src/components/landing/PrizeBox.jsx
// Box de prêmios do dono da academia (planos Titan e Olympus).
// Uma vitrine: a caixa em destaque e 4 miniaturas (caneta, adesivos, chaveiro, caderno).
// Passar o mouse / focar numa miniatura troca a imagem grande (cross-fade).
import React, { useState } from 'react';
import { Gift } from 'lucide-react';
import caixa from '../../box/heracles-mockup-caixa-preta.svg';
import canetas from '../../box/heracles-mockup-canetas.svg';
import adesivos from '../../box/heracles-mockup-adesivos.svg';
import chaveiro from '../../box/heracles-mockup-chaveiro-neon.svg';
import caderno from '../../box/heracles-mockup-caderno-preta.svg';

const ITEMS = [
  { id: 'caixa', label: 'Caixa', src: caixa },
  { id: 'caneta', label: 'Caneta', src: canetas },
  { id: 'adesivos', label: 'Adesivos', src: adesivos },
  { id: 'chaveiro', label: 'Chaveiro', src: chaveiro },
  { id: 'caderno', label: 'Caderno', src: caderno },
];

export default function PrizeBox() {
  const [shown, setShown] = useState('caixa');
  const reset = () => setShown('caixa');

  return (
    <div className="prize mb-8">
      <div className="flex items-start gap-3 mb-3">
        <span className="w-8 h-8 shrink-0 rounded-[10px] grid place-items-center bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[#CCFF00]">
          <Gift className="w-4 h-4" aria-hidden="true" />
        </span>
        <div>
          <span className="block text-[11px] font-bold uppercase tracking-wider text-[#CCFF00]">
            Box de prêmios para o dono
          </span>
          <p className="text-xs text-[#8E8E93] leading-relaxed mt-0.5">
            Caneta, adesivos, chaveiro e caderno HERACLES. na sua mesa.
          </p>
        </div>
      </div>

      {/* vitrine: imagem grande troca conforme a miniatura */}
      <div className="prize-stage" aria-hidden="true">
        {ITEMS.map((it) => (
          <img
            key={it.id}
            src={it.src}
            alt=""
            loading="lazy"
            decoding="async"
            draggable="false"
            className={`prize-img ${shown === it.id ? 'is-on' : ''}`}
          />
        ))}
      </div>

      <ul className="prize-thumbs" aria-label="Itens da box" onMouseLeave={reset}>
        {ITEMS.slice(1).map((it) => (
          <li key={it.id}>
            <button
              type="button"
              className={`prize-thumb ${shown === it.id ? 'is-on' : ''}`}
              onMouseEnter={() => setShown(it.id)}
              onFocus={() => setShown(it.id)}
              onBlur={reset}
              onClick={() => setShown((s) => (s === it.id ? 'caixa' : it.id))}
              aria-pressed={shown === it.id}
            >
              <img src={it.src} alt="" loading="lazy" decoding="async" draggable="false" />
              <span>{it.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

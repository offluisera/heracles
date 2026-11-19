// src/components/landing/MobileStickyCta.jsx
// Botão fixo no rodapé do celular (< 768px), no estilo do CTA fixo do Dropset.
// Aparece depois que o hero sai da tela e some quando o CTA final (#demonstracao)
// ou o rodapé entram, para o mesmo botão nunca aparecer duas vezes na tela.
import React, { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

export default function MobileStickyCta({ onClick }) {
  const [heroGone, setHeroGone] = useState(false);
  const [endVisible, setEndVisible] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const hero = document.querySelector('[data-hero]');
    const ends = [document.getElementById('demonstracao'), document.querySelector('footer')].filter(Boolean);
    const seen = new Map();

    const ioHero = new IntersectionObserver(([e]) => setHeroGone(!e.isIntersecting), {
      rootMargin: '0px 0px -40% 0px',
    });
    const ioEnd = new IntersectionObserver((entries) => {
      entries.forEach((e) => seen.set(e.target, e.isIntersecting));
      setEndVisible([...seen.values()].some(Boolean));
    });
    if (hero) ioHero.observe(hero);
    ends.forEach((el) => ioEnd.observe(el));
    return () => {
      ioHero.disconnect();
      ioEnd.disconnect();
    };
  }, []);

  const show = heroGone && !endVisible;

  return (
    <div
      className={`md:hidden fixed inset-x-0 bottom-0 z-40 px-3 pt-3 bg-gradient-to-t from-[#101010] via-[#101010]/90 to-transparent transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        show ? 'translate-y-0' : 'translate-y-full'
      }`}
      style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
      aria-hidden={!show}
      inert={!show}
    >
      <button
        type="button"
        onClick={onClick}
        className="btn-tactile w-full min-h-[52px] bg-[#CCFF00] active:bg-[#B8E600] text-[#101010] text-sm font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-[0_-8px_30px_-10px_rgba(204,255,0,0.45)]"
      >
        Agendar demonstração
        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}

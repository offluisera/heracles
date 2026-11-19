// src/components/landing/TypeMoment.jsx
// "Momento de tipografia" entre seções, no estilo do Dropset ("Fully / featured."):
// duas linhas gigantes, a 1ª em branco e a 2ª em cinza deslocada para a direita.
// Na paleta HERACLES: Big Shoulders, caixa alta, ponto final em limão.
import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export default function TypeMoment({ first, second, id, className = '' }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const ctx = gsap.context((self) => {
      const q = self.selector;
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 70%', once: true } });
      tl.fromTo(q('.tm-a > span'), { yPercent: 105 }, { yPercent: 0, duration: 0.9, ease: 'power4.out' })
        .fromTo(
          q('.tm-b > span'),
          { yPercent: 105, xPercent: -6 },
          { yPercent: 0, xPercent: 0, duration: 1, ease: 'power4.out' },
          0.12
        );
    }, el);
    return () => ctx.revert();
  }, []);

  // ponto final da 2ª linha em limão (assinatura da marca)
  const tail = second.endsWith('.') ? second.slice(0, -1) : second;
  const dot = second.endsWith('.');

  return (
    <section
      id={id}
      ref={ref}
      aria-label={`${first} ${second}`}
      className={`relative overflow-hidden border-b border-white/[0.06] bg-[#101010] ${className}`}
    >
      <div
        aria-hidden="true"
        className="max-w-[1440px] mx-auto px-4 sm:px-8 min-h-[60vh] sm:min-h-[78vh] flex flex-col justify-center py-20 font-display-heracles uppercase leading-[0.86] tracking-tight text-[clamp(56px,11vw,184px)]"
      >
        {/* pt/-mt: folga para acento de maiúscula não ser cortado pela máscara */}
        <span className="tm-a block overflow-hidden pt-[0.14em] -mt-[0.14em]">
          <span className="block text-white">{first}</span>
        </span>
        <span className="tm-b block overflow-hidden pt-[0.14em] -mt-[0.14em] pl-[8vw] sm:pl-[14vw]">
          <span className="block text-[#6E6E73]">
            {tail}
            {dot && <span className="text-[#CCFF00]">.</span>}
          </span>
        </span>
      </div>
    </section>
  );
}

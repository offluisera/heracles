// src/hooks/useGymMotion.js - Orquestrador de Movimento GSAP Dashboard V28
import { useLayoutEffect } from 'react';
import gsap from 'gsap';

export function useGymMotion(scopeRef, deps = [], { soft = false } = {}) {
  useLayoutEffect(() => {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        if (!soft) {
          gsap.from('[data-in]', {
            opacity: 0,
            y: 20,
            filter: 'blur(10px)',
            duration: 0.6,
            ease: 'power3.out',
            stagger: 0.07,
            clearProps: 'all',
          });
        }

        // Interpolação numérica de contadores
        gsap.utils.toArray('[data-count]').forEach((el) => {
          const to = Number(el.dataset.count);
          if (isNaN(to)) return;
          const fmt = el.dataset.format || 'int';
          const o = { v: 0 };
          const f =
            {
              brl: (v) => `R$ ${Math.round(v).toLocaleString('pt-BR')}`,
              int: (v) => Math.round(v).toLocaleString('pt-BR'),
              pct: (v) => `${Math.round(v)}%`,
            }[fmt] || ((v) => Math.round(v));

          gsap.to(o, {
            v: to,
            duration: soft ? 0.5 : 1.2,
            ease: 'power2.out',
            onUpdate: () => {
              el.textContent = f(o.v);
            },
          });
        });

        // Desenho suave de SVG paths e sparklines
        gsap.utils.toArray('[data-draw]').forEach((p) => {
          try {
            const len = p.getTotalLength();
            gsap.fromTo(
              p,
              { strokeDasharray: len, strokeDashoffset: len },
              {
                strokeDashoffset: 0,
                duration: 1.2,
                ease: 'power2.inOut',
                onComplete: () => {
                  p.style.strokeDasharray = 'none';
                },
              }
            );
          } catch {
            // Em navegadores antigos ou nós não montados, silencia
          }
        });

        gsap.from('[data-area]', { opacity: 0, duration: 1.2 });

        gsap.from('[data-point]', {
          scale: 0,
          transformOrigin: '50% 50%',
          duration: 0.4,
          delay: 0.7,
          stagger: 0.06,
        });

        gsap.from('[data-bar]', {
          scaleY: 0,
          transformOrigin: '50% 100%',
          duration: 0.8,
          ease: 'back.out(1.2)',
          stagger: 0.06,
        });

        gsap.from('[data-progress]', {
          scaleX: 0,
          transformOrigin: '0 50%',
          duration: 0.9,
          ease: 'power2.out',
          stagger: 0.04,
        });

        // Preenchimento de arco da rosca SVG
        gsap.utils.toArray('[data-donut]').forEach((c) => {
          const circ = c.dataset.circ || '263.9';
          gsap.from(c, {
            attr: { 'stroke-dasharray': `0 ${circ}` },
            duration: 1.1,
            ease: 'power2.out',
          });
        });
      }, scopeRef);

      return () => ctx.revert();
    });

    return () => mm.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

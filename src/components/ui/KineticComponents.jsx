import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * SISTEMA DE MOTION KINETIC — HERACLES (Brutalismo Escultural Olímpico)
 * ---------------------------------------------------------------------
 * Tipografia cinética, botões tácteis ancorados ao grid (Slot-Roll),
 * tickers com sensibilidade à velocidade de scroll e assinatura monumental.
 * Respeita rigorosamente prefers-reduced-motion.
 */

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * 1. KINETIC MARQUEE (Ticker Arquitetônico Sensível à Velocidade do Scroll)
 */
export function KineticMarquee({
  items = [
    'SISTEMA OLÍMPICO ZERO CATRACA',
    'BAIXA PIX EM 1 CLIQUE',
    'TRAVA AUTOMÁTICA DE FICHA NO CELULAR',
    'RADAR ANTI-EVASÃO (+10 DIAS)',
    'DRE EM TEMPO REAL TABULAR-NUMS',
    'PERSISTÊNCIA OFFLINE NO SALÃO',
  ],
  accent = false,
  baseSpeed = 0.035,
}) {
  const trackRef = useRef(null);
  const directionRef = useRef(1);
  const velocityBoostRef = useRef(0);

  useEffect(() => {
    if (prefersReducedMotion() || !trackRef.current) return;

    let xPercent = 0;
    const track = trackRef.current;

    const trigger = ScrollTrigger.create({
      onUpdate: (self) => {
        const vel = self.getVelocity();
        if (Math.abs(vel) > 5) {
          directionRef.current = vel > 0 ? 1 : -1;
          velocityBoostRef.current = gsap.utils.clamp(0, 0.35, Math.abs(vel) / 2800);
        }
      },
    });

    const tick = () => {
      const speed = baseSpeed + velocityBoostRef.current;
      xPercent -= speed * directionRef.current;

      if (xPercent <= -50) xPercent += 50;
      if (xPercent > 0) xPercent -= 50;

      gsap.set(track, { xPercent });
      velocityBoostRef.current *= 0.92;
    };

    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      trigger.kill();
    };
  }, [baseSpeed]);

  const repeated = [...items, ...items];

  return (
    <div
      aria-hidden="true"
      className={`w-full overflow-hidden border-y select-none py-3 ${
        accent
          ? 'bg-[#CCFF00] text-[#101010] border-[#101010]'
          : 'bg-[#161616] text-white border-white/[0.08]'
      }`}
    >
      <div
        ref={trackRef}
        className="flex items-center whitespace-nowrap w-max will-change-transform"
      >
        {repeated.map((label, idx) => (
          <div key={idx} className="inline-flex items-center">
            <span className="font-display-heracles text-xs sm:text-sm uppercase tracking-[0.14em] px-5">
              {label}
            </span>
            <span
              className={`w-2 h-2 rotate-45 inline-block ${
                accent ? 'bg-[#101010]' : 'bg-[#CCFF00]'
              }`}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * 2. KINETIC TEXT REVEAL (Tipografia Cinética com Máscara por Palavra)
 */
export function KineticText({
  text,
  as: Tag = 'h2',
  className = '',
  stagger = 0.035,
  immediate = false,
}) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion() || !containerRef.current) return;

    const words = containerRef.current.querySelectorAll('.kinetic-word-inner');
    if (!words.length) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        words,
        {
          yPercent: 112,
          rotateZ: 2,
          opacity: 0,
        },
        {
          yPercent: 0,
          rotateZ: 0,
          opacity: 1,
          duration: 0.65,
          stagger,
          ease: 'power4.out',
          scrollTrigger: immediate
            ? undefined
            : {
                trigger: containerRef.current,
                start: 'top 88%',
                toggleActions: 'play none none none',
              },
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, [text, stagger, immediate]);

  const wordsArray = String(text || '').split(' ');

  return (
    <Tag ref={containerRef} className={className} aria-label={text}>
      {wordsArray.map((word, index) => (
        <span
          key={`${word}-${index}`}
          // pt/-mt: a máscara sobe sem mudar o layout, para não cortar acento de maiúscula (Ú, Ã, Ç)
          className="inline-block overflow-hidden align-bottom mr-[0.26em] last:mr-0 pb-[0.04em] pt-[0.18em] -mt-[0.18em]"
          aria-hidden="true"
        >
          <span className="kinetic-word-inner inline-block will-change-transform">
            {word}
          </span>
        </span>
      ))}
    </Tag>
  );
}

/**
 * 3. KINETIC MONUMENTAL WORDMARK (Assinatura gigante acima do rodapé)
 * ---------------------------------------------------------------------
 * Mesma identidade do logo da navbar (Big Shoulders, branco, ponto em #CCFF00):
 *   - a palavra se ajusta para ocupar a largura toda da tela
 *   - letras sobem de baixo uma a uma + brilho limão "nascendo" atrás
 *   - hover levanta a letra; clique volta ao topo
 */
export function KineticMonumentalWordmark({ word = 'HERACLES' }) {
  // Assinatura gigante acima do rodapé (estilo tasteskill.dev): a palavra ocupa a largura toda,
  // as letras sobem de baixo uma a uma e um brilho limão "nasce" atrás delas.
  const wrapperRef = useRef(null);
  const wordRef = useRef(null);
  const [fontPx, setFontPx] = useState(0);

  // ajusta o tamanho da fonte para a palavra encostar nas duas margens
  useEffect(() => {
    const wrap = wrapperRef.current;
    const el = wordRef.current;
    if (!wrap || !el) return undefined;
    let lastW = 0;
    // regra de três no tamanho atual (sem resetar a fonte, para não entrar em loop com o observer)
    const fit = (force) => {
      const cw = wrap.clientWidth;
      if (!force && cw === lastW) return;
      lastW = cw;
      const avail = cw - 2 * Math.max(16, Math.min(32, cw * 0.02));
      const cur = parseFloat(getComputedStyle(el).fontSize) || 100;
      const w = el.getBoundingClientRect().width;
      if (w > 0) setFontPx(Math.floor((cur * avail) / w));
    };
    fit(true);
    // a fonte do título pode chegar depois: mede de novo quando carregar
    document.fonts?.ready?.then(() => fit(true));
    const onResize = () => fit(false);
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', onResize);
      return () => window.removeEventListener('resize', onResize);
    }
    const ro = new ResizeObserver(onResize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [word]);

  // entrada: letras sobem com atraso entre elas, brilho cresce de baixo
  useEffect(() => {
    if (prefersReducedMotion() || !wrapperRef.current) return undefined;
    const ctx = gsap.context((self) => {
      const q = self.selector;
      const tl = gsap.timeline({
        scrollTrigger: { trigger: wrapperRef.current, start: 'top 92%', once: true },
      });
      tl.fromTo(
        q('.wm-glow'),
        { opacity: 0, scaleY: 0.3 },
        { opacity: 1, scaleY: 1, duration: 1.8, ease: 'power2.out', transformOrigin: '50% 100%' },
        0
      )
        .fromTo(
          q('.wm-char'),
          { yPercent: 104 },
          { yPercent: 0, duration: 1.1, stagger: 0.055, ease: 'power4.out' },
          0.15
        )
        .fromTo(
          q('.wm-dot'),
          { yPercent: 104, scale: 0.6 },
          { yPercent: 0, scale: 1, duration: 0.9, ease: 'back.out(2.2)' },
          '-=0.55'
        );
    }, wrapperRef);
    return () => ctx.revert();
  }, [word]);

  // hover: a letra sobe um pouco (não roda em reduced-motion)
  const lift = (e, up) => {
    if (prefersReducedMotion()) return;
    gsap.to(e.currentTarget, {
      yPercent: up ? -6 : 0,
      duration: up ? 0.25 : 0.5,
      ease: up ? 'power2.out' : 'power3.out',
      overwrite: 'auto',
    });
  };

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });

  return (
    <div ref={wrapperRef} className="wm relative w-full overflow-hidden select-none pt-16 sm:pt-24 pb-6 sm:pb-10 border-b border-white/[0.06]">
      {/* brilho "nascer do sol" em limão, atrás das letras */}
      <div
        aria-hidden="true"
        className="wm-glow pointer-events-none absolute inset-x-0 bottom-0 h-[115%]"
        style={{
          background:
            'radial-gradient(55% 70% at 50% 100%, rgba(204,255,0,0.34) 0%, rgba(204,255,0,0.12) 38%, rgba(204,255,0,0.03) 60%, transparent 75%)',
          filter: 'blur(8px)',
        }}
      />

      <button
        type="button"
        onClick={scrollToTop}
        title="Voltar ao início"
        aria-label={`${word}. Voltar ao início`}
        className="relative block w-full text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#CCFF00]"
      >
        <span
          ref={wordRef}
          aria-hidden="true"
          className="font-display-heracles uppercase inline-flex items-end whitespace-nowrap leading-[0.78] tracking-[-0.02em]"
          style={fontPx ? { fontSize: `${fontPx}px` } : { fontSize: '22vw' }}
        >
          {word.split('').map((char, idx) => (
            <span key={idx} className="inline-block overflow-hidden pt-[0.06em]">
              <span
                className="wm-char inline-block will-change-transform bg-clip-text text-transparent"
                style={{
                  backgroundImage:
                    'linear-gradient(180deg, #FFFFFF 0%, #FFFFFF 42%, rgba(255,255,255,0.62) 78%, rgba(220,255,120,0.55) 100%)',
                }}
                onMouseEnter={(e) => lift(e, true)}
                onMouseLeave={(e) => lift(e, false)}
              >
                {char}
              </span>
            </span>
          ))}
          <span className="inline-block overflow-hidden pt-[0.06em]">
            <span className="wm-dot inline-block text-[#CCFF00] drop-shadow-[0_0_30px_rgba(204,255,0,0.55)]">.</span>
          </span>
        </span>
      </button>
    </div>
  );
}

/**
 * 4. KINETIC NUMBER COUNTER (Interpolação de Placar Olímpico em Tabular-Nums)
 */
export function KineticNumber({
  value = 0,
  formatter = (val) => Math.round(val).toString(),
  className = '',
  duration = 0.55,
}) {
  const spanRef = useRef(null);
  const prevValueRef = useRef(value);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;

    if (prefersReducedMotion()) {
      el.textContent = formatter(value);
      prevValueRef.current = value;
      return;
    }

    const obj = { val: Number(prevValueRef.current) || 0 };
    const target = Number(value) || 0;

    const tween = gsap.to(obj, {
      val: target,
      duration,
      ease: 'power3.out',
      onUpdate: () => {
        if (spanRef.current) {
          spanRef.current.textContent = formatter(obj.val);
        }
      },
    });

    prevValueRef.current = target;
    return () => tween.kill();
  }, [value, formatter, duration]);

  return (
    <span ref={spanRef} className={`num-tabular ${className}`}>
      {formatter(value)}
    </span>
  );
}

/**
 * 5. KINETIC SLOT-ROLL BUTTON (Botão Arquitetônico com Cortina & Slot-Roll)
 */
export function KineticSlotLabel({ label, icon: Icon, iconPosition = 'right' }) {
  return (
    <span className="relative z-10 inline-flex items-center gap-2.5">
      {Icon && iconPosition === 'left' && (
        <Icon className="w-4 h-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 group-hover:scale-110" />
      )}
      <span className="relative inline-flex overflow-hidden leading-tight">
        <span className="inline-block transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-[115%]">
          {label}
        </span>
        <span
          aria-hidden="true"
          className="absolute inset-0 inline-block translate-y-[115%] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0"
        >
          {label}
        </span>
      </span>
      {Icon && iconPosition === 'right' && (
        <Icon className="w-4 h-4 stroke-[2.5] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      )}
    </span>
  );
}

/**
 * 6. KINETIC MAGNETIC WRAPPER
 */
export function KineticMagnetic({ children, className = '' }) {
  return <div className={`inline-block ${className}`}>{children}</div>;
}

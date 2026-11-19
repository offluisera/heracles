// src/components/landing/PhoneScroll.jsx
// Celular (src/video/celular.mp4, chroma key azul) cai e gira conforme o scroll. Depois ele se
// afasta para a esquerda, inclinado, e o "Experiência do Aluno" entra à direita — mesmo fluxo do
// NotebookScroll.
//
// - Frames já recortados offline (scripts/keyphone.mjs): public/phone-frames/f_000.webp ... com
//   fundo azul transparente e a TELA VERDE TRANSPARENTE. O app fica atrás do canvas e aparece pelo
//   buraco da tela: cantos arredondados e notch reais, sem máscara.
// - O app é o App do Aluno de verdade (rota /demo/aluno) num <iframe> de 390px: layout mobile real.
//   Ele é projetado nos 4 cantos da tela de cada frame (homografia -> matrix3d).
// - Desktop/tablet (>= 768px, sem reduced-motion): cena fixa guiada por scroll (<Scene />)
// - Celular ou reduced-motion: versão empilhada, sem pin (<Stacked />)
import React, { useEffect, useRef, useState } from 'react';
import { loadFramesWhenNear } from './lazyFrames';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { N, CW, CH, LAST, APP_W, APP_H, DEMO_URL, PHONE_QUADS, frameUrl, homography } from './phoneStage';
import './phone-scroll.css';

gsap.registerPlugin(ScrollTrigger);

const FIRST_Q = PHONE_QUADS.findIndex(Boolean); // 1º frame com a tela inteira à vista

// ---- Ajustes da cena (vh) ----------------------------------------------------------------------
const VIDEO_VH = 150; // celular cai e gira
const DOCK_VH = 90; // pausa + afastar para a esquerda: passos travados no 01
const STEP_VH = 80; // scroll por passo
const TAIL_VH = 30;
const TOTAL_VH = VIDEO_VH + DOCK_VH + STEP_VH * 4 + TAIL_VH;
const P_VIDEO = VIDEO_VH / TOTAL_VH;
const P_STEPS = (VIDEO_VH + DOCK_VH) / TOTAL_VH;
const P_STEP_LEN = STEP_VH / TOTAL_VH;
const HOLD_MS = 350; // parado no centro antes de afastar
const DOCK_DUR = 1.4;
const WIDE_MIN = 1100;
const TILT_WIDE = { rx: 4, ry: 16, rz: 2 };
const TILT_NARROW = { rx: 3, ry: 10, rz: 1 };

const STEPS = [
  { n: '01', t: 'Ficha no bolso, zero papel', d: 'O treino do dia abre sozinho na tela com séries, repetições e biomecânica.' },
  { n: '02', t: 'Cargas salvas na hora', d: 'O aluno registra o peso de cada série em um toque e o histórico nunca se perde.' },
  { n: '03', t: 'Cronômetro de descanso', d: 'Contagem regressiva automática entre séries para manter o ritmo e o volume.' },
  { n: '04', t: 'PIX e semáforo em 1 toque', d: 'Mensalidade venceu? A ficha trava e a chave PIX da academia aparece para renovar na hora.' },
];

// Rótulos ligados (estilo Dropset): para cada passo, a parte da tela do app que ele explica.
const CALLOUT_TARGETS = [
  (d) => d.querySelector('main .gym-card'), // 01 ficha / resumo do treino
  (d) => d.querySelector('input[inputmode="decimal"]')?.closest('label'), // 02 campo de carga
  (d) => d.querySelector('.sticky .gym-card, .sticky > div'), // 03 barra de descanso
  (d) => [...d.querySelectorAll('button')].find((b) => /copiar pix/i.test(b.textContent || '')), // 04 PIX
];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function useMotionMode() {
  const get = () =>
    typeof window !== 'undefined' &&
    !!window.matchMedia &&
    window.matchMedia('(min-width: 768px)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [ok, setOk] = useState(get);
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const a = window.matchMedia('(min-width: 768px)');
    const b = window.matchMedia('(prefers-reduced-motion: reduce)');
    const up = () => setOk(a.matches && !b.matches);
    a.addEventListener('change', up);
    b.addEventListener('change', up);
    return () => {
      a.removeEventListener('change', up);
      b.removeEventListener('change', up);
    };
  }, []);
  return ok;
}

export default function PhoneScroll() {
  const scene = useMotionMode();
  return scene ? <Scene /> : <Stacked />;
}

/* --------------------------------------------------------------------------------------------- */
/* App do aluno no iframe: carrega só quando a seção chega perto, recebe o passo por postMessage  */
/* --------------------------------------------------------------------------------------------- */
function useDemoFrame(rootRef, step) {
  const frameRef = useRef(null);
  const [src, setSrc] = useState(null);
  const readyRef = useRef(false);
  const stepRef = useRef(step);
  stepRef.current = step;

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setSrc(`${DEMO_URL}?step=${stepRef.current}`);
      return undefined;
    }
    const io = new IntersectionObserver(
      (e) => {
        if (e[0].isIntersecting) {
          setSrc(`${DEMO_URL}?step=${stepRef.current}`);
          io.disconnect();
        }
      },
      { rootMargin: '150% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [rootRef]);

  const send = (s) => {
    const w = frameRef.current?.contentWindow;
    if (w && readyRef.current) w.postMessage({ type: 'heracles-phone', step: s }, window.location.origin);
  };

  useEffect(() => {
    const onMsg = (e) => {
      if (e.origin !== window.location.origin || e.source !== frameRef.current?.contentWindow) return;
      if (e.data?.type === 'heracles-phone-ready') {
        readyRef.current = true;
        send(stepRef.current);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  useEffect(() => { send(step); }, [step]);

  return { frameRef, src };
}

function DemoFrame({ frameRef, src }) {
  return src ? (
    <iframe
      ref={frameRef}
      src={src}
      title="App do Aluno HERACLES (demonstração)"
      tabIndex={-1}
      aria-hidden="true"
      loading="eager"
      scrolling="no"
      style={{ width: APP_W, height: APP_H }}
    />
  ) : null;
}

/* --------------------------------------------------------------------------------------------- */
/* Texto (usado nas duas versões)                                                                 */
/* --------------------------------------------------------------------------------------------- */
function Copy({ copyRef, activeIdx = -1, onPick }) {
  return (
    <div ref={copyRef} className="ph-copy">
      <div className="ph-c-eyebrow">Experiência do Aluno</div>
      <h2 className="ph-c-title" aria-label="O treino no bolso. O aluno no ritmo.">
        <span className="ln" aria-hidden="true"><span>O treino no</span></span>
        <span className="ln" aria-hidden="true"><span>bolso. O aluno <em>no ritmo.</em></span></span>
      </h2>
      <p className="ph-c-lead">
        Ficha digital, registro instantâneo de cargas e cronômetro de descanso. Seu aluno nunca mais
        perde a ficha nem esquece quanto levantou.
      </p>
      <ol className="ph-steps">
        <i className="ph-rail" aria-hidden="true" />
        {STEPS.map((s, i) => (
          <li key={s.n} className={`ph-step${activeIdx === i ? ' is-on' : ''}${activeIdx === -1 ? ' is-all' : ''}`}>
            <div
              className="ph-step-in"
              {...(onPick ? { role: 'button', tabIndex: 0, onClick: () => onPick(i), onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(i); } } } : {})}
            >
              <span className="n">{s.n}</span>
              <div>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function copyIn(tl, q, at = 0) {
  tl.fromTo(q('.ph-copy'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, at)
    .fromTo(q('.ph-c-eyebrow'), { autoAlpha: 0, x: 28 }, { autoAlpha: 1, x: 0, duration: 0.6, ease: 'power3.out' }, at)
    .fromTo(q('.ph-c-title .ln > span'), { yPercent: 118, rotate: -4 }, { yPercent: 0, rotate: 0, duration: 0.85, stagger: 0.12, ease: 'power4.out' }, at + 0.08)
    .fromTo(q('.ph-c-lead'), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out' }, at + 0.4)
    .fromTo(q('.ph-rail'), { scaleY: 0 }, { scaleY: 1, duration: 1, ease: 'power2.inOut' }, at + 0.5)
    .fromTo(q('.ph-step'), { autoAlpha: 0, x: 48 }, { autoAlpha: 1, x: 0, duration: 0.7, stagger: 0.13, ease: 'power3.out' }, at + 0.55);
  return tl;
}

/* --------------------------------------------------------------------------------------------- */
/* Desktop/tablet: cena fixa guiada por scroll                                                    */
/* --------------------------------------------------------------------------------------------- */
function Scene() {
  const wrapRef = useRef(null);
  const stageRef = useRef(null);
  const devRef = useRef(null);
  const canvasRef = useRef(null);
  const appRef = useRef(null);
  const introRef = useRef(null);
  const progRef = useRef(null);
  const labRef = useRef(null);
  const probeRef = useRef(null);
  const linkRef = useRef(null);
  const lineRef = useRef(null);
  const dotRef = useRef(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const pctRef = useRef(-1);
  const { frameRef, src } = useDemoFrame(wrapRef, active);

  useEffect(() => {
    const wrap = wrapRef.current;
    const stage = stageRef.current;
    const dev = devRef.current;
    const cv = canvasRef.current;
    const app = appRef.current;
    const intro = introRef.current;
    const prog = progRef.current;
    const lab = labRef.current;
    const probe = probeRef.current;
    const link = linkRef.current;
    const line = lineRef.current;
    const dot = dotRef.current;
    const ctx = cv.getContext('2d');

    // ponto alvo (coordenadas do app 390xAPP_H) do passo ativo, lido do iframe
    let tgt = null;
    const readTarget = () => {
      tgt = null;
      try {
        const doc = frameRef.current?.contentDocument;
        const el = doc && CALLOUT_TARGETS[activeRef.current]?.(doc);
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (r.width && r.top < APP_H && r.bottom > 0) {
          // ponta da linha na borda direita do alvo (o texto fica à direita)
          tgt = { x: Math.min(APP_W - 14, r.right - 10), y: clamp(r.top + r.height / 2, 20, APP_H - 20) };
        }
      } catch {
        tgt = null;
      }
    };
    const targetTimer = setInterval(() => { if (docked) readTarget(); }, 400);

    // desenha a linha do bullet do passo ativo até o alvo na tela do celular
    const drawLink = (d) => {
      const wideNow = vw >= WIDE_MIN;
      const bullet = stage.querySelector('.ph-step.is-on .n');
      const show = docked && wideNow && tgt && bullet;
      link.style.opacity = show ? String(sstep(0.9, 1, d)) : '0';
      if (!show) return;
      probe.style.transform = `translate(${tgt.x}px, ${tgt.y}px)`;
      const sr = stage.getBoundingClientRect();
      const pr = probe.getBoundingClientRect();
      const br = bullet.getBoundingClientRect();
      const tx = pr.left - sr.left;
      const ty = pr.top - sr.top;
      const bx = br.left - sr.left - 10;
      const by = br.top - sr.top + br.height / 2;
      const xm = Math.max(tx + 36, bx - (bx - tx) * 0.4);
      line.setAttribute('d', `M${bx.toFixed(1)},${by.toFixed(1)} H${xm.toFixed(1)} L${tx.toFixed(1)},${ty.toFixed(1)}`);
      dot.setAttribute('transform', `translate(${tx.toFixed(1)},${ty.toFixed(1)})`);
    };

    const imgs = new Array(N);
    // carrega o 1º e o último primeiro (posições de repouso), depois o resto em ordem.
    // Só começa quando a seção chega perto da tela (antes baixava ~6,6 MB ao abrir o site).
    const order = [0, LAST, ...Array.from({ length: N - 2 }, (_, i) => i + 1)];
    const stopFrames = loadFramesWhenNear(wrap, order, frameUrl, imgs, () => { lastKey = -1; });
    const frameFor = (i) => {
      for (let k = i; k >= 0; k--) if (imgs[k]?.complete && imgs[k].naturalWidth) return imgs[k];
      return null;
    };

    let vw = 0, vh = 0, dpr = 1, s = 1, ox = 0, oy = 0;
    let cur = 0, target = 0, visible = true, raf = 0, mode = '';
    let lastKey = -1, lastQ = -1;
    let L = { tx: 0, ty: 0, ds: 1, tilt: TILT_WIDE };
    let armed = false, armedAt = 0, fired = false, docked = false;
    const state = { d: 0, fy: 0 }; // d: 0 centro -> 1 afastado à esquerda

    const resize = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(vw * dpr);
      cv.height = Math.round(vh * dpr);
      cv.style.width = `${vw}px`;
      cv.style.height = `${vh}px`;
      // recorte do vídeo cabe na altura, centralizado
      s = Math.min((vh * 0.96) / CH, (vw * 0.9) / CW);
      ox = (vw - CW * s) / 2;
      oy = (vh - CH * s) / 2;
      const wide = vw >= WIDE_MIN;
      // posição afastada: centro da metade esquerda
      const zone = wide ? vw * 0.46 : vw * 0.44;
      // cabe na zona com folga (a inclinação 3D "engorda" o celular) e nunca passa de 84%
      const ds = Math.min(0.84, (zone * (wide ? 0.8 : 0.94)) / (CW * s));
      L = { tx: zone / 2 - vw / 2 + (wide ? vw * 0.02 : 0), ty: 0, ds, tilt: wide ? TILT_WIDE : TILT_NARROW };
      lastKey = -1;
      lastQ = -1;
    };

    const draw = (f) => {
      if (f !== lastKey) {
        const im = frameFor(f);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, vw, vh);
        if (im) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(im, ox, oy, CW * s, CH * s);
          lastKey = f;
        }
      }
      // app na tela (só quando a tela está inteira à vista)
      const q = PHONE_QUADS[f];
      if (q) {
        if (f !== lastQ) {
          const m = homography(APP_W, APP_H, q, s, ox, oy);
          if (m) app.style.transform = m;
          lastQ = f;
        }
        app.style.opacity = String(sstep(FIRST_Q + 2, FIRST_Q + 14, f));
      } else {
        app.style.opacity = '0';
      }
    };

    const render = (p) => {
      const pv = clamp(p / P_VIDEO);
      // easing leve: a queda começa rápida e assenta devagar
      const f = Math.round(pv * LAST);
      draw(f);

      const d = state.d;
      const T = L.tilt;
      dev.style.transform =
        `perspective(1600px) translate3d(${(d * L.tx).toFixed(1)}px,${(d * L.ty + state.fy * d).toFixed(1)}px,0) ` +
        `rotateX(${(d * T.rx).toFixed(2)}deg) rotateY(${(d * T.ry).toFixed(2)}deg) rotateZ(${(d * T.rz).toFixed(2)}deg) ` +
        `scale(${lerp(1, L.ds, d).toFixed(4)})`;
      dev.style.setProperty('--glow', String(0.35 + 0.65 * d));

      intro.style.opacity = String(1 - sstep(0.01, 0.07, p));
      intro.style.transform = `translateY(${(-pv * 90).toFixed(1)}px)`;

      const idx = docked ? clamp(Math.floor((p - P_STEPS) / P_STEP_LEN), 0, STEPS.length - 1) : 0;
      if (idx !== activeRef.current) {
        activeRef.current = idx;
        setActive(idx);
      }

      prog.style.transform = `scaleX(${p.toFixed(4)})`;
      const pct = Math.round(p * 100);
      if (pct !== pctRef.current) {
        pctRef.current = pct;
        lab.textContent = pct >= 99 ? 'Fim' : `${pct}%`;
      }

      const dk = docked ? d > 0.5 : d > 0.85;
      if (dk !== docked) {
        docked = dk;
        if (dk) readTarget();
      }
      drawLink(d);
    };

    // ---- afastar + texto (GSAP, por tempo) ----
    const gctx = gsap.context((self) => {
      const q = self.selector;
      const tl = gsap.timeline({ paused: true });
      tl.to(state, { d: 1, duration: DOCK_DUR, ease: 'power3.inOut' }, 0);
      copyIn(tl, q, 0.55);
      tl.eventCallback('onComplete', () => {
        gsap.to(state, { fy: -10, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1, overwrite: 'auto' });
      });
      tl.eventCallback('onReverseComplete', () => gsap.killTweensOf(state, 'fy'));
      self.add('dock', () => {
        gsap.killTweensOf(state, 'fy');
        tl.play();
      });
      self.add('undock', () => {
        gsap.killTweensOf(state, 'fy');
        state.fy = 0;
        tl.reverse();
      });
    }, stage);

    // pausa no centro medida no próprio loop (setTimeout atrasa em aba lenta/oculta)
    const arm = (want) => {
      if (want === armed) return;
      armed = want;
      armedAt = performance.now();
      if (!want && fired) {
        fired = false;
        gctx.undock();
      }
    };

    const tick = () => {
      if (visible) {
        const r = wrap.getBoundingClientRect();
        target = clamp(-r.top / Math.max(1, r.height - window.innerHeight));
        // pin por JS (overflow-x:hidden do body quebra position:sticky)
        const m = r.top > 0 ? 'before' : r.bottom < window.innerHeight ? 'after' : 'fixed';
        if (m !== mode) {
          mode = m;
          stage.style.position = m === 'fixed' ? 'fixed' : 'absolute';
          stage.style.top = m === 'after' ? 'auto' : '0';
          stage.style.bottom = m === 'after' ? '0' : 'auto';
        }
        cur += (target - cur) * 0.14;
        if (Math.abs(target - cur) < 0.0002) cur = target;
        if (!armed && cur >= P_VIDEO - 0.004) arm(true);
        else if (armed && cur < P_VIDEO - 0.03) arm(false);
        // scroll rápido (já passou do vídeo): afasta sem esperar a pausa
        if (armed && !fired && (performance.now() - armedAt >= HOLD_MS || cur > P_VIDEO + 0.04)) {
          fired = true;
          gctx.dock();
        }
        render(cur);
      }
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; }, { rootMargin: '200px' });
    io.observe(wrap);
    window.addEventListener('resize', resize);
    resize();
    tick();

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(targetTimer);
      io.disconnect();
      stopFrames();
      window.removeEventListener('resize', resize);
      gctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // linha se desenha de novo a cada troca de passo
  useEffect(() => {
    const line = lineRef.current;
    if (!line) return;
    line.style.transition = 'none';
    line.style.strokeDashoffset = '1';
    // eslint-disable-next-line no-unused-expressions
    line.getBoundingClientRect();
    line.style.transition = 'stroke-dashoffset 0.7s cubic-bezier(0.22, 1, 0.36, 1) 0.35s';
    line.style.strokeDashoffset = '0';
  }, [active]);

  return (
    <section
      id="aluno-app"
      ref={wrapRef}
      className="ph-scene"
      style={{ height: `${TOTAL_VH + 100}vh` }}
      aria-label="Demonstração do App do Aluno"
    >
      <div ref={stageRef} className="ph-stage">
        <div ref={devRef} className="ph-dev">
          <div className="ph-glow" aria-hidden="true" />
          {/* app atrás, celular (com a tela vazada) na frente */}
          <div ref={appRef} className="ph-app">
            <DemoFrame frameRef={frameRef} src={src} />
            {/* ponto invisível: o navegador diz onde ele cai na tela já com a perspectiva */}
            <i ref={probeRef} className="ph-probe" aria-hidden="true" />
          </div>
          <canvas ref={canvasRef} className="ph-canvas" aria-hidden="true" />
        </div>

        <div ref={introRef} className="ph-intro">
          <div className="ph-eyebrow">Treino digital sem papel</div>
          <h2 className="ph-title">O aluno no comando.</h2>
          <div className="ph-hint">Role para ver o app<i /></div>
        </div>

        <Copy activeIdx={active} />

        {/* Rótulo ligado: passo ativo -> parte da tela que ele explica */}
        <svg ref={linkRef} className="ph-link" aria-hidden="true">
          <path ref={lineRef} pathLength="1" className="ph-link-line" />
          <g ref={dotRef}>
            <circle r="9" className="ph-link-ring" />
            <circle r="4" className="ph-link-dot" />
          </g>
        </svg>

        <div className="ph-bar" aria-hidden="true">
          <span className="ph-bar-label">Experiência mobile</span>
          <div className="ph-prog-track"><i ref={progRef} className="ph-prog-fill" /></div>
          <span ref={labRef} className="ph-prog-num">0%</span>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------------------------------- */
/* Celular / reduced-motion: último frame parado + app, passos trocam sozinhos                    */
/* --------------------------------------------------------------------------------------------- */
function Stacked() {
  const rootRef = useRef(null);
  const boxRef = useRef(null);
  const [w, setW] = useState(300);
  const [active, setActive] = useState(0);
  const [tick, setTick] = useState(0);
  const { frameRef, src } = useDemoFrame(rootRef, active);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return undefined;
    const fit = () => setW(el.clientWidth);
    fit();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', fit);
      return () => window.removeEventListener('resize', fit);
    }
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!src) return undefined;
    const id = setTimeout(() => setActive((a) => (a + 1) % STEPS.length), 7000);
    return () => clearTimeout(id);
  }, [src, active, tick]);

  useEffect(() => {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const ctx = gsap.context((self) => {
      const q = self.selector;
      const tl = gsap.timeline({ scrollTrigger: { trigger: rootRef.current, start: 'top 72%', once: true } });
      tl.fromTo(q('.ph-s-dev'), { autoAlpha: 0, y: 40, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 1, ease: 'power3.out' }, 0);
      copyIn(tl, q, 0.35);
    }, rootRef);
    return () => ctx.revert();
  }, []);

  const s = w / CW;
  const m = homography(APP_W, APP_H, PHONE_QUADS[LAST], s, 0, 0);

  return (
    <section id="aluno-app" ref={rootRef} className="ph-s" aria-label="Demonstração do App do Aluno">
      <div className="ph-s-grid">
        <div className="ph-s-dev">
          <div ref={boxRef} className="ph-s-box" style={{ height: CH * s }}>
            <div className="ph-app" style={{ transform: m || undefined, opacity: 1 }}>
              <DemoFrame frameRef={frameRef} src={src} />
            </div>
            <img src={frameUrl(LAST)} alt="" className="ph-s-img" draggable="false" />
          </div>
        </div>
        <Copy activeIdx={active} onPick={(i) => { setActive(i); setTick((t) => t + 1); }} />
      </div>
    </section>
  );
}

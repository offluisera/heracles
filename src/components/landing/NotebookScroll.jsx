// src/components/landing/NotebookScroll.jsx
// Notebook abre conforme o scroll e a câmera entra na tela (painel Heracles roda ao vivo).
// Ao terminar a abertura e ficar 1s em tela cheia, o notebook "se afasta": encolhe, vai para a
// direita e fica inclinado na diagonal, enquanto à esquerda (GSAP) entra o "como funciona".
//
// - Frames (vídeo sem chroma key): public/notebook-frames/f_000.webp ... f_150.webp
// - Desktop/tablet (>= 768px, sem prefers-reduced-motion): cena fixa guiada por scroll (<Scene />)
// - Celular ou reduced-motion: versão empilhada, sem pin (<Stacked />)
import React, { useEffect, useRef, useState } from 'react';
import { loadFramesWhenNear } from './lazyFrames';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import HeraclesDashboardMock, { DASH_W, DASH_H } from './HeraclesDashboardMock';
import { NOTEBOOK_RECTS } from './notebookRects';
import './notebook-scroll.css';

gsap.registerPlugin(ScrollTrigger);

const N = NOTEBOOK_RECTS.length; // 151 frames
const FW = 1600;
const FH = 900;

// ---- Ajustes da cena ------------------------------------------------------------------------
// Comprimento do scroll em vh (1vh = 1% da altura da tela). Mexa aqui para acelerar/alongar cada trecho.
const VIDEO_VH = 170; // notebook abre + zoom até tela cheia
const DOCK_VH = 100; // 1s parado + encolher: os passos ficam travados no 01 até acabar
const STEP_VH = 85; // scroll por passo do "como funciona"
const TAIL_VH = 30; // folga no fim, antes de soltar a seção
const TOTAL_VH = VIDEO_VH + DOCK_VH + STEP_VH * 4 + TAIL_VH; // scroll útil
const P_VIDEO = VIDEO_VH / TOTAL_VH; // p em que o vídeo termina (tela cheia)
const P_STEPS = (VIDEO_VH + DOCK_VH) / TOTAL_VH; // p em que o passo 01 começa
const P_STEP_LEN = STEP_VH / TOTAL_VH;
// primeiro frame com a tela 100% aberta (os seguintes são iguais: não gastar scroll neles)
const F_FULL = Math.max(1, NOTEBOOK_RECTS.findIndex((r) => r[2] >= 1600));
const HOLD_MS = 1000; // tempo em tela cheia antes de encolher
const DOCK_DUR = 1.5; // duração (s) do encolher/mover
const F_DOCK = 70; // frame do vídeo em que o notebook aparece inteiro (câmera "afastada")
const LAPTOP_RATIO = 1.36; // largura do notebook inteiro / largura da tela dele
const WIDE_MIN = 1100; // >= : texto à esquerda, notebook à direita. Abaixo: texto em cima, notebook embaixo
// Inclinação final do notebook (graus). Mexa aqui para mais/menos diagonal.
const TILT_WIDE = { rx: 7, ry: -17, rz: -6 };
const TILT_NARROW = { rx: 4, ry: -9, rz: -3 };

const STEPS = [
  { n: '01', t: 'Cadastre o aluno', d: 'Plano, vencimento e ficha em segundos. A cobrança nasce sozinha.' },
  { n: '02', t: 'Veja o semáforo', d: 'Em dia, vencendo ou atrasado. 3 dias antes do vencimento o aviso com a chave PIX já sai pronto.' },
  { n: '03', t: 'Venceu, trava. Pagou, libera', d: 'A ficha trava no celular de quem não pagou. A recepção confirma o PIX em um clique e o treino libera na hora.' },
  { n: '04', t: 'Segure quem sumiu', d: 'O radar avisa aos 10 dias sem treinar. Chame o aluno antes de ele cancelar.' },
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

export default function NotebookScroll() {
  const scene = useMotionMode();
  return scene ? <Scene /> : <Stacked />;
}

/* ------------------------------------------------------------------------------------------- */
/* Texto "como funciona" (usado nas duas versões)                                               */
/* ------------------------------------------------------------------------------------------- */
function Copy({ copyRef, activeIdx = -1, onPick }) {
  return (
    <div ref={copyRef} className="nbs-copy">
      <div className="nbs-c-eyebrow">Como funciona</div>
      <h2 className="nbs-c-title" aria-label="A academia no piloto automático.">
        <span className="ln" aria-hidden="true"><span>A academia no</span></span>
        <span className="ln" aria-hidden="true"><span>piloto <em>automático.</em></span></span>
      </h2>
      <p className="nbs-c-lead">
        Quatro passos e o HERACLES cuida da cobrança, do caixa e da retenção. Você só cuida do treino.
      </p>
      <ol className="nbs-steps">
        <i className="nbs-rail" aria-hidden="true" />
        {STEPS.map((s, i) => (
          <li key={s.n} className={`nbs-step${activeIdx === i ? ' is-on' : ''}${activeIdx === -1 ? ' is-all' : ''}`}>
            <div
              className="nbs-step-in"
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

// Entrada do texto (GSAP). `q` = seletor escopado ao contexto.
function copyIn(tl, q, at = 0) {
  tl.fromTo(q('.nbs-c-eyebrow'), { autoAlpha: 0, x: -28 }, { autoAlpha: 1, x: 0, duration: 0.6, ease: 'power3.out' }, at)
    .fromTo(q('.nbs-c-title .ln > span'), { yPercent: 118, rotate: 4 }, { yPercent: 0, rotate: 0, duration: 0.85, stagger: 0.12, ease: 'power4.out' }, at + 0.08)
    .fromTo(q('.nbs-c-lead'), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out' }, at + 0.4)
    .fromTo(q('.nbs-rail'), { scaleY: 0 }, { scaleY: 1, duration: 1, ease: 'power2.inOut' }, at + 0.5)
    .fromTo(q('.nbs-step'), { autoAlpha: 0, x: -48 }, { autoAlpha: 1, x: 0, duration: 0.7, stagger: 0.13, ease: 'power3.out' }, at + 0.55);
  return tl;
}

/* ------------------------------------------------------------------------------------------- */
/* Desktop/tablet: cena fixa guiada por scroll                                                  */
/* ------------------------------------------------------------------------------------------- */
function Scene() {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const devRef = useRef(null);
  const dashRef = useRef(null);
  const introRef = useRef(null);
  const copyRef = useRef(null);
  const progRef = useRef(null);
  const labRef = useRef(null);
  const [live, setLive] = useState(false);
  const [docked, setDocked] = useState(false);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const dockedRef = useRef(false);
  const pctRef = useRef(-1);

  useEffect(() => {
    const wrap = wrapRef.current;
    const cv = canvasRef.current;
    const stage = stageRef.current;
    const dev = devRef.current;
    const dash = dashRef.current;
    const intro = introRef.current;
    const prog = progRef.current;
    const lab = labRef.current;
    const ctx = cv.getContext('2d');

    const base = import.meta.env.BASE_URL;
    const imgs = new Array(N);
    let lastKey = -1;
    let vw = 0;
    let vh = 0;
    let dpr = 1;
    let cur = 0;
    let target = 0;
    let visible = true;
    let started = false;
    let raf = 0;
    let mode = '';
    let L = { ds: 0.6, tx: 0, ty: 0, tilt: TILT_WIDE };
    let armed = false;
    let holdTimer = 0;

    // d = 0 (tela cheia) -> 1 (notebook encolhido à direita). fy = flutuação suave.
    const state = { d: 0, fy: 0 };

    // só baixa os quadros quando a seção chega perto da tela
    const order = [0, N - 1, ...Array.from({ length: N - 2 }, (_, i) => i + 1)];
    const stopFrames = loadFramesWhenNear(wrap, order, (i) => `${base}notebook-frames/f_${String(i).padStart(3, '0')}.webp`, imgs, () => { lastKey = -1; });
    const frameFor = (i) => {
      for (let k = i; k >= 0; k--) if (imgs[k]?.complete && imgs[k].naturalWidth) return imgs[k];
      return null;
    };

    const resize = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(vw * dpr);
      cv.height = Math.round(vh * dpr);
      lastKey = -1;

      // posição final do notebook
      const sv = Math.min(vw / FW, vh / FH);
      const Lw = NOTEBOOK_RECTS[F_DOCK][2] * sv * LAPTOP_RATIO;
      const wide = vw >= WIDE_MIN;
      const Wt = wide ? Math.min(vw * 0.54, vh * 1.2) : Math.min(vw * 0.82, vh * 0.78);
      L = {
        ds: Math.min(1, Wt / Lw),
        tx: wide ? vw * 0.7 - vw / 2 : 0,
        ty: wide ? 0 : vh * 0.22,
        tilt: wide ? TILT_WIDE : TILT_NARROW,
      };
    };

    const render = (p) => {
      const pv = clamp(p / P_VIDEO); // progresso só da abertura (vídeo)
      const d = state.d;
      const fScroll = pv * F_FULL;
      const f = lerp(fScroll, F_DOCK, d); // ao encolher, o vídeo "volta" até o notebook inteiro
      const i0 = Math.min(N - 2, Math.floor(f));
      const t = f - i0;

      // quadro do notebook: "contain" na viewport
      const sv = Math.min(vw / FW, vh / FH);
      const ox = (vw - FW * sv) / 2;
      const oy = (vh - FH * sv) / 2;
      const key = Math.round(f);
      if (key !== lastKey) {
        const im = frameFor(key);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, vw, vh);
        if (im) {
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(im, ox, oy, FW * sv, FH * sv);
        }
        lastKey = key;
      }

      // no fim da abertura o painel vira "janela"; ao encolher o notebook volta
      const openDone = sstep(0.97, 1, pv);
      cv.style.opacity = String(1 - openDone * (1 - sstep(0, 0.25, d)));
      cv.style.setProperty('--mk', `${lerp(100, 66, d).toFixed(1)}%`);

      // posição/tamanho da tela do notebook neste instante
      const a = NOTEBOOK_RECTS[i0];
      const b = NOTEBOOK_RECTS[i0 + 1];
      let s = (lerp(a[2], b[2], t) * sv) / DASH_W;
      let cx = ox + lerp(a[0], b[0], t) * sv;
      let cy = oy + lerp(a[1], b[1], t) * sv;

      const sFit = Math.min(vw / DASH_W, (vh * 0.94) / DASH_H);
      const k = sstep(0.8, 1.0, s / sFit);
      cx = lerp(cx, vw / 2, k);
      cy = lerp(cy, vh / 2, k);
      s = Math.min(s, sFit);

      const show = sstep(52, 60, f);
      dash.style.opacity = String(show);
      dash.style.transform = `translate(${(cx - (DASH_W * s) / 2).toFixed(2)}px,${(cy - (DASH_H * s) / 2).toFixed(2)}px) scale(${s.toFixed(4)})`;
      dash.style.setProperty('--win', String(openDone * (1 - d)));

      // conjunto (vídeo + painel): encolhe, vai para a direita e inclina na diagonal
      const T = L.tilt;
      dev.style.transform =
        `perspective(1800px) translate3d(${(d * L.tx).toFixed(1)}px,${(d * L.ty + state.fy * d).toFixed(1)}px,0) ` +
        `rotateX(${(d * T.rx).toFixed(2)}deg) rotateY(${(d * T.ry).toFixed(2)}deg) rotateZ(${(d * T.rz).toFixed(2)}deg) ` +
        `scale(${lerp(1, L.ds, d).toFixed(4)})`;
      dev.style.setProperty('--glow', d.toFixed(3));

      intro.style.opacity = String(1 - sstep(0.013, 0.09, pv));
      intro.style.transform = `translateY(${(-pv * 90).toFixed(1)}px)`;

      // passo ativo do "como funciona" (scroll depois da abertura)
      const idx = dockedRef.current
        ? clamp(Math.floor((p - P_STEPS) / P_STEP_LEN), 0, STEPS.length - 1)
        : 0;
      if (idx !== activeRef.current) {
        activeRef.current = idx;
        setActive(idx);
      }

      // barra de progresso do scroll
      prog.style.transform = `scaleX(${p.toFixed(4)})`;
      const pct = Math.round(p * 100);
      if (pct !== pctRef.current) {
        pctRef.current = pct;
        lab.textContent = pct >= 99 ? 'Fim' : `${pct}%`;
      }

      // painel só troca de cena depois que o notebook encolheu
      const dk = dockedRef.current ? d > 0.5 : d > 0.85;
      if (dk !== dockedRef.current) {
        dockedRef.current = dk;
        setDocked(dk);
      }

      if (show > 0.5 && !started) {
        started = true;
        setLive(true);
      }
    };

    // --- animação "encolher + texto" (GSAP, por tempo) ---
    const gctx = gsap.context((self) => {
      const q = self.selector;
      const tl = gsap.timeline({ paused: true });
      tl.to(state, { d: 1, duration: DOCK_DUR, ease: 'power3.inOut' }, 0);
      copyIn(tl, q, 0.7);
      tl.eventCallback('onComplete', () => {
        gsap.to(state, { fy: -10, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1, overwrite: 'auto' });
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

    const arm = (want) => {
      if (want === armed) return;
      armed = want;
      clearTimeout(holdTimer);
      if (want) holdTimer = setTimeout(() => gctx.dock(), HOLD_MS); // 1s em tela cheia
      else gctx.undock();
    };

    const tick = () => {
      if (visible) {
        const r = wrap.getBoundingClientRect();
        target = clamp(-r.top / Math.max(1, r.height - window.innerHeight));
        // Pin por JS: o overflow-x:hidden do html/body quebra position:sticky
        const m = r.top > 0 ? 'before' : r.bottom < window.innerHeight ? 'after' : 'fixed';
        if (m !== mode) {
          mode = m;
          stage.style.position = m === 'fixed' ? 'fixed' : 'absolute';
          stage.style.top = m === 'after' ? 'auto' : '0';
          stage.style.bottom = m === 'after' ? '0' : 'auto';
        }
        cur += (target - cur) * 0.16;
        if (Math.abs(target - cur) < 0.0002) cur = target;
        // histerese: arma ao fechar a abertura, desarma se o usuário voltar um pouco
        if (!armed && cur >= P_VIDEO - 0.004) arm(true);
        else if (armed && cur < P_VIDEO - 0.03) arm(false);
        render(cur);
      }
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      (e) => { visible = e[0].isIntersecting; },
      { rootMargin: '200px' }
    );
    io.observe(wrap);
    window.addEventListener('resize', resize);
    resize();
    tick();

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(holdTimer);
      io.disconnect();
      stopFrames();
      window.removeEventListener('resize', resize);
      gctx.revert();
    };
  }, []);

  return (
    <section id="como-funciona" ref={wrapRef} className="nbs" style={{ height: `${TOTAL_VH + 100}vh` }} aria-label="Demonstração do painel HERACLES">
      <div ref={stageRef} className="nbs-stage">
        <div ref={devRef} className="nbs-dev">
          <div className="nbs-glow" aria-hidden="true" />
          <canvas ref={canvasRef} className="nbs-canvas" aria-hidden="true" />
          <div ref={dashRef} className="nbs-dash">
            <HeraclesDashboardMock live={live} scene={docked ? active : -1} />
          </div>
        </div>

        <div ref={introRef} className="nbs-intro">
          <div className="nbs-eyebrow">O sistema por dentro</div>
          <h2 className="nbs-title">Abra o HERACLES.</h2>
          <div className="nbs-hint">Role para abrir<i /></div>
        </div>

        <Copy copyRef={copyRef} activeIdx={active} />

        <div className="nbs-prog" role="progressbar" aria-label="Progresso da seção" aria-valuemin={0} aria-valuemax={100}>
          <i ref={progRef} />
        </div>
        <div ref={labRef} className="nbs-prog-lab" aria-hidden="true">0%</div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------- */
/* Celular / reduced-motion: texto + notebook inclinado, sem pin                                */
/* ------------------------------------------------------------------------------------------- */
function Stacked() {
  const rootRef = useRef(null);
  const devWrapRef = useRef(null);
  const [live, setLive] = useState(false);
  const [scale, setScale] = useState(0.25);
  const [active, setActive] = useState(0);
  const [tick, setTick] = useState(0);

  // escala o painel (1440px de projeto) para a largura disponível
  useEffect(() => {
    const el = devWrapRef.current;
    if (!el) return undefined;
    const fit = () => setScale(el.clientWidth / DASH_W);
    fit();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', fit);
      return () => window.removeEventListener('resize', fit);
    }
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // liga o painel quando aparece na tela
  useEffect(() => {
    const el = devWrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setLive(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (e) => { if (e[0].isIntersecting) { setLive(true); io.disconnect(); } },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // passa de passo sozinho a cada 9s (clique no passo reinicia a contagem)
  useEffect(() => {
    if (!live) return undefined;
    const id = setTimeout(() => setActive((a) => (a + 1) % STEPS.length), 9000);
    return () => clearTimeout(id);
  }, [live, active, tick]);

  // entrada do texto/notebook ao rolar (pulado com reduced-motion)
  useEffect(() => {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const ctx = gsap.context((self) => {
      const q = self.selector;
      const tl = gsap.timeline({
        scrollTrigger: { trigger: rootRef.current, start: 'top 72%', once: true },
      });
      copyIn(tl, q, 0);
      tl.fromTo(q('.nbs-s-dev'), { autoAlpha: 0, x: 70, scale: 0.94 }, { autoAlpha: 1, x: 0, scale: 1, duration: 1, ease: 'power3.out' }, 0.2);
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <section id="como-funciona" ref={rootRef} className="nbs-s" aria-label="Demonstração do painel HERACLES">
      <div className="nbs-s-grid">
        <Copy activeIdx={active} onPick={(i) => { setActive(i); setTick((t) => t + 1); }} />
        <div className="nbs-s-dev">
          <div className="nbs-s-tilt">
            <div className="nbs-lap">
              <div ref={devWrapRef} className="nbs-lap-screen" style={{ height: DASH_H * scale }}>
                <div className="nbs-lap-dash" style={{ transform: `scale(${scale})` }}>
                  <HeraclesDashboardMock live={live} scene={active} />
                </div>
              </div>
            </div>
            <div className="nbs-lap-base" aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  );
}

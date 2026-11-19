import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import {
  Shield,
  Smartphone,
  ArrowRight,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  Info,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';
import { useHeracles } from '../context/HeraclesContext';
import { formatCPF } from '../utils/formatters';
import { REAL_AUTH, requestPasswordReset } from '../lib/realAuth';
import { KineticText, KineticSlotLabel } from '../components/ui/KineticComponents';
import loginVideo from '../video/login.mp4';
import loginPoster from '../video/login-poster.jpg';

// economia de dados ligada no celular: mostra só a imagem de capa (sem baixar o vídeo)
const SAVE_DATA = typeof navigator !== 'undefined' && Boolean(navigator.connection?.saveData);

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const inputClass =
  'hl-input w-full h-12 rounded-[14px] bg-[#0E0E0E] border border-white/[0.10] px-4 text-base sm:text-sm text-white placeholder:text-white/25 shadow-[inset_0_1px_2px_rgba(0,0,0,0.4)] transition-[border-color,box-shadow] duration-200 hover:border-white/[0.18] focus:border-[#CCFF00] focus:shadow-[0_0_0_4px_rgba(204,255,0,0.12)] focus:outline-none aria-[invalid=true]:border-[#EF4444]';
const labelClass = 'block text-xs font-semibold text-[#B8B8BE] mb-2';

const TABS = [
  { id: 'student', label: 'Sou aluno', icon: Smartphone },
  { id: 'admin', label: 'Sou da academia', icon: Shield },
];

// última aba usada (só conveniência deste navegador)
const readTab = () => {
  try {
    return localStorage.getItem('heracles.login.tab') === 'admin' ? 'admin' : 'student';
  } catch {
    return 'student';
  }
};

export default function LoginPage() {
  const { loginAdmin, loginStudentByCPF } = useHeracles();

  const [tab, setTab] = useState(readTab); // 'student' | 'admin'
  const [capsOn, setCapsOn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const tabRefs = useRef({});
  const [cpf, setCpf] = useState('');
  const [pin, setPin] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [error, setError] = useState('');

  // Vídeo só em tablet/PC (>= 768px). No celular nem é carregado.
  const [showVideo, setShowVideo] = useState(
    () =>
      typeof window !== 'undefined' &&
      !!window.matchMedia &&
      window.matchMedia('(min-width: 768px)').matches
  );

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = (e) => setShowVideo(e.matches);
    setShowVideo(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const rootRef = useRef(null);
  const cardRef = useRef(null);
  const formStageRef = useRef(null);
  const videoRef = useRef(null);
  const errorRef = useRef(null);
  const firstRender = useRef(true);

  // Entrada: card na frente; no tablet/PC o vídeo desliza de trás dele
  useEffect(() => {
    if (!rootRef.current) return;

    const video = videoRef.current;
    if (prefersReducedMotion()) {
      if (video) video.pause();
      return;
    }
    if (video) {
      const p = video.play();
      if (p && p.catch) p.catch(() => {});
    }

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      // PC
      mm.add('(min-width: 1024px)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
        tl.fromTo(
          cardRef.current,
          { opacity: 0, y: 30, scale: 0.97 },
          { opacity: 1, y: 0, scale: 1, duration: 0.7 },
          0
        );
        if (videoRef.current) {
          tl.fromTo(
            '[data-anim="video-wrap"]',
            { x: -170, clipPath: 'inset(0 100% 0 0)' },
            { x: 0, clipPath: 'inset(0 0% 0 0)', duration: 1.3, ease: 'expo.out' },
            0.35
          ).fromTo(
            '[data-anim="video"]',
            { scale: 1.25 },
            { scale: 1, duration: 1.8, ease: 'power3.out' },
            0.35
          );
        }
      });

      // Tablet
      mm.add('(min-width: 768px) and (max-width: 1023px)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
        if (videoRef.current) {
          tl.fromTo(
            '[data-anim="video-wrap"]',
            { y: 70, clipPath: 'inset(100% 0 0 0)' },
            { y: 0, clipPath: 'inset(0% 0 0 0)', duration: 1.1, ease: 'expo.out' },
            0
          ).fromTo(
            '[data-anim="video"]',
            { scale: 1.25 },
            { scale: 1, duration: 1.6, ease: 'power3.out' },
            0
          );
        }
        tl.fromTo(
          cardRef.current,
          { opacity: 0, y: 40 },
          { opacity: 1, y: 0, duration: 0.7 },
          0.25
        );
      });

      // Celular: só o card
      mm.add('(max-width: 767px)', () => {
        gsap.fromTo(
          cardRef.current,
          { opacity: 0, y: 28 },
          { opacity: 1, y: 0, duration: 0.7, ease: 'power4.out' }
        );
      });

      // Comum
      gsap.fromTo(
        '[data-anim="bar"]',
        { scaleX: 0 },
        { scaleX: 1, duration: 0.9, ease: 'expo.out', delay: 0.4 }
      );
      gsap.fromTo(
        '[data-anim="stagger"]',
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.07, ease: 'power3.out', delay: 0.5 }
      );

      // Só quando há vídeo
      if (videoRef.current) {
        gsap.fromTo(
          '[data-anim="chip"]',
          { opacity: 0, x: 20 },
          { opacity: 1, x: 0, duration: 0.6, stagger: 0.1, ease: 'power3.out', delay: 1.1 }
        );
        gsap.fromTo(
          '[data-anim="scan"]',
          { yPercent: -100 },
          { yPercent: 1500, duration: 5, ease: 'none', repeat: -1, repeatDelay: 1.5, delay: 1.5 }
        );
        gsap.to('[data-anim="pulse"]', {
          opacity: 0.25,
          duration: 0.8,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      }
    }, rootRef);

    return () => ctx.revert();
  }, [showVideo]);

  // Profundidade: vídeo e card movem em sentidos opostos com o mouse (PC)
  useEffect(() => {
    const root = rootRef.current;
    const video = videoRef.current;
    const card = cardRef.current;
    if (!root || !video || !card || prefersReducedMotion()) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1024px)').matches)
      return;

    const vx = gsap.quickTo(video, 'x', { duration: 0.9, ease: 'power3.out' });
    const vy = gsap.quickTo(video, 'y', { duration: 0.9, ease: 'power3.out' });
    const cx = gsap.quickTo(card, 'x', { duration: 0.9, ease: 'power3.out' });

    const onMove = (e) => {
      const r = root.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      vx(nx * -26);
      vy(ny * -20);
      cx(nx * 6);
    };
    const onLeave = () => {
      vx(0);
      vy(0);
      cx(0);
    };

    root.addEventListener('mousemove', onMove);
    root.addEventListener('mouseleave', onLeave);
    return () => {
      root.removeEventListener('mousemove', onMove);
      root.removeEventListener('mouseleave', onLeave);
    };
  }, [showVideo]);

  // Troca de aba
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (!formStageRef.current || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        formStageRef.current,
        { opacity: 0, x: tab === 'admin' ? 24 : -24 },
        { opacity: 1, x: 0, duration: 0.4, ease: 'power3.out' }
      );
    }, formStageRef);

    return () => ctx.revert();
  }, [tab]);

  // Erro treme
  useEffect(() => {
    if (!error || !errorRef.current || prefersReducedMotion()) return;
    gsap.fromTo(
      errorRef.current,
      { x: -10, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.5, ease: 'elastic.out(1, 0.35)' }
    );
  }, [error]);

  const switchTab = (next, focus = false) => {
    if (next === tab) return;
    setTab(next);
    setError('');
    setShowSecret(false);
    setCapsOn(false);
    try {
      localStorage.setItem('heracles.login.tab', next);
    } catch {
      /* sem storage: tudo bem */
    }
    if (focus) requestAnimationFrame(() => tabRefs.current[next]?.focus());
  };

  // setas esquerda/direita trocam de aba (padrão WAI-ARIA de tabs)
  const onTabKey = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    const ids = TABS.map((t) => t.id);
    const i = ids.indexOf(tab);
    const next =
      e.key === 'Home' ? ids[0] : e.key === 'End' ? ids[ids.length - 1] : ids[(i + (e.key === 'ArrowRight' ? 1 : -1) + ids.length) % ids.length];
    switchTab(next, true);
  };

  // aviso de Caps Lock nos campos de senha
  const onSecretKey = (e) => {
    if (typeof e.getModifierState === 'function') setCapsOn(e.getModifierState('CapsLock'));
  };

  // funciona com o login de exemplo (síncrono) e com o login real (Firebase, assíncrono)
  const runLogin = async (fn) => {
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      await fn();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStudentSubmit = (e) => {
    e.preventDefault();
    runLogin(() => loginStudentByCPF(cpf, pin));
  };

  const handleAdminSubmit = (e) => {
    e.preventDefault();
    runLogin(() => loginAdmin(email, password));
  };

  // esqueci a senha (só no login real: o Firebase manda o e-mail)
  const handleForgot = async () => {
    setError('');
    if (!email.trim()) {
      setError('Digite seu e-mail acima para receber o link.');
      return;
    }
    try {
      await requestPasswordReset(email);
    } catch {
      // não revela se o e-mail existe
    }
    setResetSent(true);
  };

  const SecretToggle = () => (
    <button
      type="button"
      onClick={() => setShowSecret((s) => !s)}
      aria-label={showSecret ? 'Ocultar senha' : 'Mostrar senha'}
      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full grid place-items-center text-[#8E8E93] hover:text-white hover:bg-white/[0.06] transition-colors"
    >
      {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
    </button>
  );

  return (
    <div
      ref={rootRef}
      className="
        relative overflow-hidden bg-[#101010]
        min-h-[calc(100vh-4rem)]
        flex flex-col justify-center md:justify-start lg:flex-row-reverse lg:items-stretch
        lg:px-[5vw] lg:py-10
      "
    >
      {/* Corrige o fundo azul do autofill do navegador */}
      <style>{`
        .hl-input:-webkit-autofill,
        .hl-input:-webkit-autofill:hover,
        .hl-input:-webkit-autofill:focus {
          -webkit-text-fill-color: #FFFFFF;
          caret-color: #FFFFFF;
          -webkit-box-shadow: 0 0 0 1000px #0E0E0E inset;
          box-shadow: 0 0 0 1000px #0E0E0E inset;
          transition: background-color 9999s ease-in-out 0s;
        }
      `}</style>

      {/* Brilho neon difuso atrás de tudo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 top-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full bg-[#CCFF00]/[0.06] blur-[120px]"
      />

      {/* ========= VÍDEO (fica ATRÁS do card) ========= */}
      {showVideo && (
      <div
        data-anim="video-wrap"
        className="
          relative z-10 overflow-hidden bg-[#161616]
          h-[380px]
          lg:h-auto lg:flex-1 lg:min-h-[600px]
          lg:rounded-[32px] lg:border lg:border-white/[0.08]
          lg:shadow-[0_40px_100px_-50px_rgba(0,0,0,0.9)]
        "
      >
        <video
          ref={videoRef}
          data-anim="video"
          src={SAVE_DATA ? undefined : loginVideo}
          poster={loginPoster}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-[center_25%] will-change-transform"
        />

        {/* Escurece para leitura e funde com o card */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#101010] via-[#101010]/15 to-transparent"
        />
        <div
          aria-hidden="true"
          className="hidden lg:block absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-[#101010]/90 to-transparent"
        />

        {/* Linha de varredura neon */}
        <div
          aria-hidden="true"
          data-anim="scan"
          className="absolute left-0 right-0 top-0 h-px bg-[#CCFF00] opacity-70 shadow-[0_0_18px_2px_rgba(204,255,0,0.55)]"
        />

        {/* Cantos de visor (só do lado visível) */}
        <span
          aria-hidden="true"
          className="absolute top-5 right-5 w-7 h-7 border-t-2 border-r-2 border-[#CCFF00] rounded-tr-[14px]"
        />
        <span
          aria-hidden="true"
          className="absolute bottom-5 right-5 w-7 h-7 border-b-2 border-r-2 border-[#CCFF00] rounded-br-[14px]"
        />

        {/* Texto sobre o vídeo, afastado da área coberta pelo card */}
        <div className="absolute inset-x-0 bottom-0 px-8 pb-28 lg:p-12 lg:pb-12 lg:pl-40 space-y-3 lg:space-y-5">
          <div
            data-anim="chip"
            className="inline-flex items-center gap-2 rounded-full bg-[#101010]/70 backdrop-blur-md border border-white/[0.12] px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-white"
          >
            <span data-anim="pulse" className="w-1.5 h-1.5 rounded-full bg-[#CCFF00]" />
            Sistema online
          </div>

          <KineticText
            as="p"
            immediate
            text="TREINO. CONTROLE. RESULTADO."
            className="font-display-heracles text-5xl lg:text-6xl uppercase text-white leading-[0.95]"
          />

          <p
            data-anim="chip"
            className="hidden lg:block max-w-sm text-sm text-[#A1A1A6] leading-relaxed"
          >
            Ficha de treino no celular, mensalidades e caixa em tempo real. Tudo em um só lugar.
          </p>
        </div>
      </div>
      )}

      {/* ========= CARD (na frente, cobre a borda do vídeo) ========= */}
      <main
        className={
          showVideo
            ? 'relative z-20 mx-auto w-[calc(100%-4rem)] max-w-md -mt-20 mb-10 lg:mx-0 lg:mt-0 lg:mb-0 lg:max-w-none lg:w-[460px] lg:shrink-0 lg:self-center lg:-mr-28'
            : 'relative z-20 w-full max-w-md mx-auto px-4 py-6'
        }
      >
        <div
          ref={cardRef}
          className="
            relative overflow-hidden rounded-[28px] border border-white/[0.08]
            bg-[linear-gradient(180deg,#191919_0%,#121212_100%)]
            p-5 min-[400px]:p-6 sm:p-9 space-y-5 sm:space-y-6
            shadow-[0_40px_100px_-30px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.06)]
          "
        >
          {/* Barra neon no topo */}
          <span
            aria-hidden="true"
            data-anim="bar"
            className="absolute top-0 left-8 right-8 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#CCFF00] to-transparent origin-center"
          />

          <div data-anim="stagger">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#CCFF00]/25 bg-[#CCFF00]/[0.07] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#CCFF00]">
              <Lock className="w-3 h-3" aria-hidden="true" />
              <span>Conexão segura</span>
            </div>
            <KineticText
              as="h1"
              immediate
              text="Entrar no HERACLES."
              className="font-display-heracles text-[2rem] min-[400px]:text-4xl sm:text-[44px] uppercase text-white mt-3 leading-[0.95]"
            />
            <p className="text-sm text-[#8E8E93] mt-2 leading-relaxed">
              {tab === 'student'
                ? 'Abra sua ficha de treino com o CPF da matrícula.'
                : 'Acesse o painel da academia com seu e-mail.'}
            </p>
          </div>

          {/* Seletor de perfil */}
          <div
            data-anim="stagger"
            role="tablist"
            aria-label="Tipo de acesso"
            className="relative grid grid-cols-2 rounded-full border border-white/[0.08] bg-[#0E0E0E] p-1"
            onKeyDown={onTabKey}
          >
            <div
              aria-hidden="true"
              className="absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-[#CCFF00] shadow-[0_8px_24px_-10px_rgba(204,255,0,0.7)] transition-transform duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
              style={{
                transform: tab === 'student' ? 'translate3d(0%,0,0)' : 'translate3d(100%,0,0)',
              }}
            />
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                ref={(el) => {
                  tabRefs.current[id] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${id}`}
                aria-selected={tab === id}
                aria-controls="login-panel"
                tabIndex={tab === id ? 0 : -1}
                onClick={() => switchTab(id)}
                className={`relative z-10 min-h-[44px] rounded-full text-xs sm:text-[13px] font-bold flex items-center justify-center gap-1.5 sm:gap-2 transition-colors duration-300 ${
                  tab === id ? 'text-[#101010]' : 'text-[#8E8E93] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>

          {error && (
            <div
              ref={errorRef}
              id="login-error"
              role="alert"
              className="flex items-start gap-2.5 rounded-[14px] p-3.5 bg-[#EF4444]/10 border border-[#EF4444]/50 text-sm font-semibold text-[#FCA5A5]"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#EF4444]" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div
            ref={formStageRef}
            data-anim="stagger"
            id="login-panel"
            role="tabpanel"
            aria-labelledby={`tab-${tab}`}
          >
            {tab === 'student' ? (
              <form onSubmit={handleStudentSubmit} className="space-y-4">
                <div>
                  <label htmlFor="cpf" className={labelClass}>
                    CPF
                  </label>
                  <input
                    id="cpf"
                    type="text"
                    inputMode="numeric"
                    autoComplete="username"
                    value={cpf}
                    onChange={(e) => setCpf(formatCPF(e.target.value))}
                    placeholder="000.000.000-00"
                    className={`num-tabular ${inputClass}`}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'login-error' : undefined}
                    autoFocus
                    required
                  />
                </div>

                <div>
                  <label htmlFor="pin" className={labelClass}>
                    PIN{' '}
                    <span className="font-normal text-[#8E8E93]">
                      {REAL_AUTH ? '· 6 dígitos, entregue na recepção' : '· 4 últimos dígitos do CPF'}
                    </span>
                  </label>
                  <div className="relative">
                    <input
                      id="pin"
                      type={showSecret ? 'text' : 'password'}
                      inputMode="numeric"
                      autoComplete="current-password"
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                      onKeyUp={onSecretKey}
                      onKeyDown={onSecretKey}
                      placeholder="••••"
                      maxLength={6}
                      pattern="[0-9]*"
                      className={`num-tabular pr-12 tracking-[0.3em] ${inputClass}`}
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? 'login-error' : undefined}
                      required
                    />
                    <SecretToggle />
                  </div>
                  {capsOn && (
                    <p role="status" className="mt-2 text-xs font-semibold text-[#F59E0B]">
                      Caps Lock está ligado.
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  aria-busy={submitting}
                  className="group btn-kinetic-primary disabled:opacity-60 w-full h-12 rounded-full font-extrabold text-xs uppercase tracking-wider flex items-center justify-center shadow-[0_12px_30px_-12px_rgba(204,255,0,0.6),inset_0_1px_0_rgba(255,255,255,0.45)]"
                >
                  <KineticSlotLabel
                    label={submitting ? 'Entrando…' : 'Abrir minha ficha'}
                    icon={ArrowRight}
                    iconPosition="right"
                  />
                </button>
              </form>
            ) : (
              <form onSubmit={handleAdminSubmit} className="space-y-4">
                <div>
                  <label htmlFor="email" className={labelClass}>
                    E-mail
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="direcao@suaacademia.com.br"
                    className={inputClass}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'login-error' : undefined}
                    autoFocus
                    required
                  />
                </div>

                <div>
                  <label htmlFor="password" className={labelClass}>
                    Senha
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showSecret ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyUp={onSecretKey}
                      onKeyDown={onSecretKey}
                      placeholder="••••••••"
                      className={`pr-12 ${inputClass}`}
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? 'login-error' : undefined}
                      required
                    />
                    <SecretToggle />
                  </div>
                  {capsOn && (
                    <p role="status" className="mt-2 text-xs font-semibold text-[#F59E0B]">
                      Caps Lock está ligado.
                    </p>
                  )}
                </div>

                {REAL_AUTH && (
                  <div className="-mt-1 text-right">
                    {resetSent ? (
                      <p role="status" className="text-xs text-[#4ADE80]">
                        Se o e-mail tiver acesso, o link para criar uma nova senha chega em instantes.
                      </p>
                    ) : (
                      <button type="button" onClick={handleForgot} className="min-h-[32px] text-xs font-semibold text-[#8E8E93] hover:text-white transition-colors">
                        Esqueci minha senha
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  aria-busy={submitting}
                  className="group btn-kinetic-primary disabled:opacity-60 w-full h-12 rounded-full font-extrabold text-xs uppercase tracking-wider flex items-center justify-center shadow-[0_12px_30px_-12px_rgba(204,255,0,0.6),inset_0_1px_0_rgba(255,255,255,0.45)]"
                >
                  <KineticSlotLabel
                    label={submitting ? 'Entrando…' : 'Entrar no painel'}
                    icon={KeyRound}
                    iconPosition="left"
                  />
                </button>
              </form>
            )}
          </div>

          {/* Sem cadastro público */}
          <div
            data-anim="stagger"
            className="flex items-start gap-2.5 rounded-[14px] bg-white/[0.03] border border-white/[0.06] p-3.5 text-xs leading-relaxed text-[#8E8E93]"
          >
            <Info className="w-4 h-4 mt-px shrink-0 text-[#CCFF00]" aria-hidden="true" />
            <span>
              O acesso é criado pela sua academia. Esqueceu os dados? Fale com a recepção. Ao entrar, você concorda com os{' '}
              <Link to="/termos" className="underline hover:text-white">Termos de uso</Link> e a{' '}
              <Link to="/privacidade" className="underline hover:text-white">Política de privacidade</Link>.
            </span>
          </div>

          <div
            data-anim="stagger"
            className="pt-4 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs text-[#8E8E93]"
          >
            <Link
              to="/"
              className="group inline-flex items-center gap-1.5 min-h-[40px] hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
              Voltar ao site
            </Link>
            <span>HERACLES SaaS v1.0</span>
          </div>
        </div>
      </main>
    </div>
  );
}

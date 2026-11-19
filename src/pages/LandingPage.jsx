import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import {
  ArrowUpRight,
  ShieldCheck,
  TrendingUp,
  Zap,
  Check,
  Timer,
  Dumbbell,
  ChevronDown,
  MessageCircle,
  Ghost,
  Layers,
  Sparkles,
  Phone,
  Smartphone,
  Lock,
  Unlock,
  Flame,
} from 'lucide-react';
import { useHeracles } from '../context/HeraclesContext';
import { formatBRL } from '../utils/formatters';
import { resolveSiteCopy, glueLastWords } from '../lib/siteCopy';
import { SkeletonBlock } from '../components/ui/Skeleton';
import {
  KineticMarquee,
  KineticText,
  KineticMonumentalWordmark,
  KineticNumber,
  KineticSlotLabel,
} from '../components/ui/KineticComponents';
import LeadModal from '../components/LeadModal';
import NotebookScroll from '../components/landing/NotebookScroll';
import PhoneScroll from '../components/landing/PhoneScroll';
import TypeMoment from '../components/landing/TypeMoment';
import FeatureBento from '../components/landing/FeatureBento';
import MobileStickyCta from '../components/landing/MobileStickyCta';
import PrizeBox from '../components/landing/PrizeBox';
import heroVideo from '../video/hero.mp4';
import heroPoster from '../video/hero-poster.jpg';

// economia de dados ligada no celular: mostra só a imagem de capa (sem baixar o vídeo)
const SAVE_DATA = typeof navigator !== 'undefined' && Boolean(navigator.connection?.saveData);

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

export default function LandingPage() {
  const { store, isLoading } = useHeracles();
  const { cms_settings } = store;
  // textos editáveis pelo Studio CMS (painel master)
  const copy = resolveSiteCopy(cms_settings);
  const pageRef = useRef(null);

  // Modal de conversão de Leads
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [selectedPlanForLead, setSelectedPlanForLead] = useState('');


  // Estado interativo do Hero (Demo ao vivo de Baixa PIX e destrave de treino no celular)
  const [heroBeatrizPaid, setHeroBeatrizPaid] = useState(false);
  const [heroAuto, setHeroAuto] = useState(true); // demo roda sozinha até o usuário assumir
  const [heroPressing, setHeroPressing] = useState(false);
  const [heroInView, setHeroInView] = useState(true);
  const heroRef = useRef(null);
  const heroBgRef = useRef(null);

  // Vídeo de fundo só em tablet/PC e sem reduced-motion. No celular vira imagem estática.
  const [showHeroVideo, setShowHeroVideo] = useState(
    () =>
      typeof window !== 'undefined' &&
      !!window.matchMedia &&
      window.matchMedia('(min-width: 768px)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  // Estado da Calculadora de Economia Líquida
  const [simStudentsCount, setSimStudentsCount] = useState(250);
  const [simTicket, setSimTicket] = useState(149.9);

  // Estado do FAQ acordeão
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  // Transições de entrada suave nas seções
  useEffect(() => {
    if (isLoading || !pageRef.current) return;
    const reduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.gsap-reveal',
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.5,
          stagger: 0.05,
          ease: 'power3.out',
        }
      );

      gsap.utils.toArray('[data-kinetic-section]').forEach((sectionEl) => {
        const items = sectionEl.querySelectorAll('[data-kinetic-item]');
        if (!items.length) return;
        gsap.fromTo(
          items,
          { opacity: 0, y: 22 },
          {
            opacity: 1,
            y: 0,
            duration: 0.55,
            stagger: 0.06,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sectionEl,
              start: 'top 86%',
              toggleActions: 'play none none none',
            },
          }
        );
      });
    }, pageRef);
    return () => ctx.revert();
  }, [isLoading]);

  // Vídeo de fundo: liga/desliga conforme tamanho da tela
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 768px)');
    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setShowHeroVideo(mq.matches && !reducedMq.matches);
    update();
    mq.addEventListener('change', update);
    reducedMq.addEventListener('change', update);
    return () => {
      mq.removeEventListener('change', update);
      reducedMq.removeEventListener('change', update);
    };
  }, []);

  // Paralaxe leve do fundo do hero ao rolar
  useEffect(() => {
    if (!heroRef.current || !heroBgRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        heroBgRef.current,
        { yPercent: -3 },
        {
          yPercent: 5,
          ease: 'none',
          scrollTrigger: {
            trigger: heroRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }, heroRef);
    return () => ctx.revert();
  }, []);

  // Só anima a demo enquanto o hero está visível
  useEffect(() => {
    if (!heroRef.current || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setHeroInView(entry.isIntersecting), {
      threshold: 0.25,
    });
    io.observe(heroRef.current);
    return () => io.disconnect();
  }, []);

  // DEMO AUTOMÁTICA: atrasada → PIX confirmado → ficha destrava → reinicia
  useEffect(() => {
    if (!heroAuto || !heroInView) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let pressTimer;
    const timer = setTimeout(
      () => {
        if (!heroBeatrizPaid) {
          setHeroPressing(true);
          pressTimer = setTimeout(() => {
            setHeroPressing(false);
            setHeroBeatrizPaid(true);
          }, 420);
        } else {
          setHeroBeatrizPaid(false);
        }
      },
      heroBeatrizPaid ? 5500 : 2800
    );

    return () => {
      clearTimeout(timer);
      clearTimeout(pressTimer);
      setHeroPressing(false);
    };
  }, [heroAuto, heroInView, heroBeatrizPaid]);

  // Links internos (#secao) do menu, rodapé e botões: rolagem suave em vez do pulo seco.
  // Duração cresce com a distância (0,7s a 1,6s). Com reduced-motion o pulo continua imediato.
  useEffect(() => {
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest?.('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute('href').slice(1);
      const target = id && document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const y = target.getBoundingClientRect().top + window.scrollY;
      // cenas fixas (notebook/celular) começam no topo exato; o resto desconta o header
      const pinned = target.classList.contains('nbs') || target.classList.contains('ph-scene');
      const offset = pinned ? 0 : 84;
      const dist = Math.abs(y - offset - window.scrollY);
      gsap.killTweensOf(window);
      gsap.to(window, {
        duration: reduced ? 0 : Math.min(1.6, Math.max(0.7, dist / 4000)),
        scrollTo: { y: Math.max(0, y - offset), autoKill: true },
        ease: 'power3.inOut',
        onComplete: () => {
          // leva o foco junto (teclado/leitor de tela) sem rolar de novo
          if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
          target.focus({ preventScroll: true });
        },
      });
      if (window.history?.replaceState) window.history.replaceState(null, '', '#' + id);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  const openLeadForPlan = (planName) => {
    setSelectedPlanForLead(planName);
    setShowLeadModal(true);
  };

  const comparisonRows = [
    {
      criterion: 'Custo Inicial com Equipamento',
      traditional: 'R$ 8.500 a R$ 18.000 em catracas, placas e leitores biométricos',
      heracles: 'R$ 0,00 em hardware — opera direto em nuvem e no celular do aluno',
    },
    {
      criterion: 'Recepção em Horário de Pico',
      traditional: 'Filas na entrada, leitor que falha com suor ou calo na mão',
      heracles: 'Acesso sem barreira física; validação automática na abertura da ficha',
    },
    {
      criterion: 'Quem Entra Sem Pagar',
      traditional: 'Passa por baixo da catraca ou entra no vácuo de outro aluno',
      heracles: 'Entra no salão, mas a ficha digital não abre até a baixa no PIX',
    },
    {
      criterion: 'Cobrança de Mensalidade Vencida',
      traditional: 'Constrangimento de barrar o aluno na porta na frente de todos',
      heracles: 'Semáforo preventivo avisa antes e manda chave PIX pelo WhatsApp',
    },
    {
      criterion: 'Manutenção Técnica',
      traditional: 'Braço de catraca quebrado e técnico cobrando taxa de visita',
      heracles: 'Zero manutenção física; atualizações contínuas em nuvem inclusas',
    },
  ];

  // Cálculos transparentes da calculadora
  const estimatedHardwareSavings =
    simStudentsCount <= 150 ? 9500 : simStudentsCount <= 500 ? 14800 : 24000;
  const retainedStudents = Math.round(simStudentsCount * 0.04);
  const preservedRevenue = retainedStudents * simTicket * 12;

  // Plano recomendado pelo porte (mesma regra do custo abaixo)
  const recommendedPlanName =
    simStudentsCount <= 150 ? 'Spartan' : simStudentsCount <= 500 ? 'Titan' : 'Olympus';

  // Custo da assinatura do plano recomendado
  const recommendedPlanFee =
    simStudentsCount <= 150
      ? Number(cms_settings?.price_spartan || 149) * 12
      : simStudentsCount <= 500
      ? Number(cms_settings?.price_titan || 249) * 12
      : Number(cms_settings?.price_olympus || 399) * 12;

  const netAnnualSavings = estimatedHardwareSavings + preservedRevenue - recommendedPlanFee;

  const plansList = [
    {
      id: 'spartan',
      name: 'Spartan',
      capacity: 'Até 150 Alunos',
      subtitle: 'Box, estúdios funcionais e academias de nicho',
      price: cms_settings?.price_spartan || 149.0,
      highlight: false,
      features: [
        'Semáforo Financeiro com Baixa PIX em 1 Clique',
        'Web App do Aluno c/ Ficha Interativa Mobile',
        'Biblioteca Biomecânica com até 5 Divisões (A–E)',
        'Cobrança WhatsApp com Mensagem Pré-preenchida',
        'Suporte Contínuo e Migração Inclusa',
      ],
    },
    {
      id: 'titan',
      name: 'Titan',
      capacity: 'Até 500 Alunos',
      subtitle: 'Academias de musculação pesada e centros integrados',
      price: cms_settings?.price_titan || 249.0,
      highlight: true,
      prize: true, // box de prêmios para o dono

      features: [
        'Tudo do Plano Spartan sem restrições',
        'Radar Anti-Evasão de Alunos Sumidos (+10 dias)',
        'Módulo DRE de Balcão (Vendas de Água, Suplementos e Despesas)',
        'Templates Globais de Hipertrofia & Força com 1 Clique',
        'Múltiplos Operadores com Perfis Diferenciados (RBAC)',
      ],
    },
    {
      id: 'olympus',
      name: 'Olympus',
      capacity: 'Alunos Ilimitados',
      subtitle: 'Redes, grandes pavilhões e multi-unidades',
      price: cms_settings?.price_olympus || 399.0,
      highlight: false,
      prize: true, // box de prêmios para o dono

      features: [
        'Tudo do Plano Titan para grande escala',
        'Comando Central Multi-Unidades (Painel Master)',
        'Compartilhamento de Catálogo e Fichas entre Filiais',
        'Sincronização em Nuvem Firestore de Alta Densidade',
        'Gerente de Contas Dedicado para Implantação',
      ],
      // Visão do dono da rede (antes ficava na seção "Visões da Plataforma")
      network: {
        title: 'Visão do dono da rede',
        text: 'Faturamento, alunos e licenças de todas as unidades em um só painel. Distribua fichas validadas para qualquer filial em segundos.',
        stats: [
          { label: 'MRR global da rede', value: 'R$ 18.420/mês', tone: 'accent' },
          { label: 'Alunos ativos no ecossistema', value: '802' },
          { label: 'Licenças das unidades', value: '100% em dia', tone: 'ok' },
        ],
      },
    },
  ];

  const faqList = [
    {
      q: 'Se não tem catraca, quem não pagou entra e treina do mesmo jeito?',
      a: 'Não. O aluno entra na academia, mas ninguém consegue treinar com intensidade sem olhar a ficha de exercícios no celular. Quando a mensalidade está vencida, a ficha inteira fica bloqueada exibindo a chave PIX da academia. Para saber a carga e as séries do dia, o aluno precisa regularizar no balcão.',
    },
    {
      q: 'O aluno precisa baixar aplicativo pesado na Google Play ou App Store?',
      a: 'Não. O HERACLES roda como Progressive Web App (PWA) direto no navegador do celular (Chrome ou Safari). O aluno acessa em 1 segundo via link ou QR Code na recepção, sem ocupar memória do aparelho e sem senhas complicadas (basta o CPF).',
    },
    {
      q: 'E se a internet da academia ou do aluno cair no horário de pico?',
      a: 'O sistema foi construído com arquitetura Offline-First. As fichas já abertas ficam armazenadas no cache local do aparelho do aluno e o painel da recepção continua operando normalmente, sincronizando os pagamentos com o servidor assim que a rede retornar.',
    },
    {
      q: 'Quanto tempo leva para migrar minha base atual de alunos?',
      a: 'Menos de 24 horas. Nossa equipe realiza a importação da sua planilha de alunos, planos e fichas sem custo de implantação. No dia seguinte sua academia já pode operar no padrão zero catraca.',
    },
    {
      q: 'Os dados financeiros da minha academia ficam seguros?',
      a: 'Sim. Todos os registros são sincronizados com o Google Cloud Firestore em servidores de alta segurança localizados em São Paulo (sa-east1), com criptografia em trânsito e backups automáticos diários.',
    },
  ];

  return (
    <main
      ref={pageRef}
      id="conteudo"
      tabIndex={-1}
      className="lp min-h-screen bg-[#101010] text-white focus:outline-none"
    >
      {/* Banner Promocional Neon no Topo (liga/desliga e texto pelo Studio CMS) */}
      {copy.promo_banner_active && (
      <div className="bg-[#CCFF00] border-b border-[#101010]/15 py-2.5 px-4">
        <p className="flex items-center justify-center gap-2 text-center text-[11px] sm:text-xs font-extrabold uppercase tracking-wide text-[#101010] leading-snug">
          <Zap className="w-3.5 h-3.5 shrink-0 text-[#F97316] fill-[#F97316]" aria-hidden="true" />
          <span>{copy.promo_banner_text}</span>
        </p>
      </div>
      )}

      {/* =====================================================================
          SEÇÃO 01: HERO COM DEMO VIVO COMO PROTAGONISTA (1ª DOBRA)
         ===================================================================== */}
      <section
        ref={heroRef}
        data-hero
        className="relative isolate overflow-hidden border-b border-white/[0.08] bg-[#101010]"
      >
        {/* Fundo: vídeo (tablet/PC) ou imagem (celular) + camadas de leitura */}
        <div
          ref={heroBgRef}
          aria-hidden="true"
          className="absolute inset-x-0 -top-[8%] -bottom-[8%] -z-10"
        >
          {showHeroVideo ? (
            <video
              src={SAVE_DATA ? undefined : heroVideo}
              poster={heroPoster}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              className="w-full h-full object-cover object-[65%_center] opacity-70"
            />
          ) : (
            <img
              src={heroPoster}
              alt=""
              className="w-full h-full object-cover object-[65%_center] opacity-50"
            />
          )}
        </div>
        {/* Escurece tudo no celular; no PC escurece mais à esquerda (onde está o texto) */}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[#101010]/70 lg:bg-transparent" />
        <div
          aria-hidden="true"
          className="hidden lg:block absolute inset-0 -z-10 bg-gradient-to-r from-[#101010] via-[#101010]/80 to-[#101010]/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-24 -z-10 bg-gradient-to-b from-[#101010]/80 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-40 -z-10 bg-gradient-to-t from-[#101010] to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_12%_95%,rgba(204,255,0,0.10),transparent_70%)]"
        />

        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 pt-10 pb-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-start lg:items-stretch">
          {/* Coluna Esquerda (7 cols): Posicionamento e CTAs Diretos */}
          <div className="lg:col-span-7 space-y-7">
            <div className="gsap-reveal inline-flex items-center gap-2 px-3 py-1 bg-[#161616]/80 backdrop-blur-sm border border-white/[0.1]">
              <span className="w-2 h-2 rounded-full bg-[#CCFF00]" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#CCFF00]">
                {copy.hero_badge}
              </span>
            </div>

            {isLoading ? (
              <div className="space-y-4">
                <SkeletonBlock className="h-16 w-11/12" />
                <SkeletonBlock className="h-16 w-4/5" />
                <SkeletonBlock className="h-20 w-full mt-4" />
              </div>
            ) : (
              <>
                <KineticText
                  as="h1"
                  immediate
                  text={glueLastWords(copy.hero_title)}
                  className="font-display-heracles text-4xl sm:text-6xl xl:text-[68px] leading-[0.92] tracking-tight uppercase text-white [text-wrap:balance]"
                />

                <p className="gsap-reveal text-base sm:text-lg text-[#B8B8BE] max-w-xl leading-relaxed">
                  {copy.hero_subtitle}
                </p>
              </>
            )}

            {/* CTAs de Conversão Direta com Cortina Cinética */}
            <div className="gsap-reveal pt-1">
             <div className="flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => openLeadForPlan('Geral')}
                className="group btn-kinetic-primary px-7 py-4 font-extrabold text-xs sm:text-sm uppercase tracking-wider inline-flex items-center"
              >
                <KineticSlotLabel
                  label="Agendar Demonstração"
                  icon={ArrowUpRight}
                  iconPosition="right"
                />
              </button>

              <a
                href="#como-funciona"
                className="group btn-kinetic-secondary px-6 py-4 font-bold text-xs sm:text-sm uppercase tracking-wider inline-flex items-center"
              >
                <KineticSlotLabel label="Ver Como Funciona" />
              </a>
             </div>
             <p className="mt-3 text-xs text-[#8E8E93]">
               Sem hardware. Implantação e migração de alunos inclusas.
             </p>
            </div>

            {/* 3 Especificações de Impacto */}
            <div className="gsap-reveal grid grid-cols-1 sm:grid-cols-3 border border-white/[0.08] bg-[#161616]/90 backdrop-blur-sm">
              <div className="p-4 sm:p-5 border-b sm:border-b-0 sm:border-r border-white/[0.08]">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#8E8E93]">
                  Acesso & Hardware
                </span>
                <span className="num-tabular font-display-heracles text-xl sm:text-2xl text-[#CCFF00] mt-1 block">
                  SÓ O CELULAR
                </span>
                <span className="text-xs text-[#8E8E93] mt-1 block">
                  Controle direto na ficha do aluno
                </span>
              </div>

              <div className="p-4 sm:p-5 border-b sm:border-b-0 sm:border-r border-white/[0.08]">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#8E8E93]">
                  Recepção & Balcão
                </span>
                <span className="num-tabular font-display-heracles text-xl sm:text-2xl text-white mt-1 block">
                  1 CLIQUE
                </span>
                <span className="text-xs text-[#8E8E93] mt-1 block">
                  Baixa PIX e liberação imediata
                </span>
              </div>

              <div className="p-4 sm:p-5">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#8E8E93]">
                  Retenção Ativa
                </span>
                <span className="num-tabular font-display-heracles text-xl sm:text-2xl text-white mt-1 block">
                  +10 DIAS
                </span>
                <span className="text-xs text-[#8E8E93] mt-1 block">
                  Radar automático de ausentes
                </span>
              </div>
            </div>
          </div>

          {/* Coluna Direita (5 cols): O DEMO AO VIVO DA BAIXA PIX (Sem foto de stock!) */}
          <div className="lg:col-span-5 gsap-reveal flex">
            <div className="w-full flex flex-col bg-[#161616]/90 backdrop-blur-md border border-white/[0.12] shadow-2xl overflow-hidden">
              {/* Cabeçalho do Placar da Recepção */}
              <div className="p-4 bg-[#121212] border-b border-white/[0.08] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#CCFF00] animate-pulse" />
                  <span className="text-xs font-bold uppercase tracking-wider text-white">
                    Recepção — Semáforo Ao Vivo
                  </span>
                </div>
                {heroAuto ? (
                  <span className="text-[11px] text-[#8E8E93]">Simulação ao vivo</span>
                ) : heroBeatrizPaid ? (
                  <button
                    type="button"
                    onClick={() => {
                      setHeroBeatrizPaid(false);
                      setHeroAuto(true);
                    }}
                    className="text-xs font-semibold text-[#CCFF00] hover:underline"
                  >
                    Reiniciar demo ↺
                  </button>
                ) : (
                  <span className="text-[11px] text-[#8E8E93]">
                    Clique em [Confirmar PIX]
                  </span>
                )}
              </div>

              {/* DRE da Unidade em Tempo Real */}
              <div className="p-4 bg-[#101010] border-b border-white/[0.08] grid grid-cols-2 gap-3">
                <div className="p-2.5 bg-[#161616] border border-white/[0.06]">
                  <span className="block text-[10px] font-bold uppercase text-[#8E8E93]">
                    Receita do Mês
                  </span>
                  <KineticNumber
                    value={heroBeatrizPaid ? 43239.7 : 42850.0}
                    formatter={formatBRL}
                    className="text-sm sm:text-base font-extrabold text-white mt-0.5 block num-tabular"
                  />
                </div>
                <div className="p-2.5 bg-[#161616] border border-white/[0.06]">
                  <span className="block text-[10px] font-bold uppercase text-[#CCFF00]">
                    Lucro Líquido
                  </span>
                  <KineticNumber
                    value={heroBeatrizPaid ? 29039.7 : 28650.0}
                    formatter={formatBRL}
                    className="text-sm sm:text-base font-extrabold text-[#CCFF00] mt-0.5 block num-tabular"
                  />
                </div>
              </div>

              {/* Linhas de Alunos da Recepção */}
              <div className="p-4 flex-1 flex flex-col gap-2.5" role="region" aria-live="polite">
                {/* Gabriel (Em dia) */}
                <div className="p-2.5 bg-[#101010] border border-white/[0.06] flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-white">Gabriel Costa Almeida</div>
                    <span className="text-[11px] font-semibold text-[#22C55E] flex items-center gap-1 mt-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
                      Em Dia · Ficha ABCD liberada
                    </span>
                  </div>
                  <span className="px-2 py-0.5 bg-[#161616] border border-white/[0.08] text-[11px] font-extrabold text-[#CCFF00] flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 fill-[#CCFF00]" /> 19d
                  </span>
                </div>

                {/* Beatriz (Atrasada que é confirmada no clique) */}
                <div
                  className={`p-2.5 bg-[#101010] border transition-colors duration-200 flex items-center justify-between gap-2 text-xs ${
                    heroBeatrizPaid
                      ? 'border-[#22C55E]/60 bg-[#22C55E]/5'
                      : 'border-[#EF4444]/50'
                  }`}
                >
                  <div>
                    <div className="font-bold text-white">Beatriz Nogueira Prado</div>
                    {heroBeatrizPaid ? (
                      <span className="text-[11px] font-semibold text-[#22C55E] flex items-center gap-1 mt-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
                        PIX Confirmado (+R$ 389,70) · App Destravado!
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-[#EF4444] flex items-center gap-1 mt-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" />
                        Atrasada há 3d · Ficha bloqueada
                      </span>
                    )}
                  </div>

                  {heroBeatrizPaid ? (
                    <span className="px-2.5 py-1 bg-[#22C55E]/20 text-[#22C55E] text-[10px] font-extrabold uppercase border border-[#22C55E]/30">
                      ✓ Liberada
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setHeroAuto(false);
                        setHeroBeatrizPaid(true);
                      }}
                      className={`btn-tactile px-3 py-1.5 bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold uppercase tracking-wider ${
                        heroPressing ? 'scale-95 brightness-125 ring-2 ring-white/70' : ''
                      }`}
                    >
                      Confirmar PIX
                    </button>
                  )}
                </div>

                {/* Mockup do Celular do Aluno (Visualização Simultânea) */}
                <div className="mt-2 lg:mt-auto pt-3 border-t border-white/[0.08]">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#8E8E93] mb-2 flex items-center justify-between">
                    <span>O que a Beatriz vê no celular:</span>
                    <Smartphone className="w-3.5 h-3.5 text-[#CCFF00]" />
                  </div>

                  {heroBeatrizPaid ? (
                    <div className="p-3 bg-[#22C55E]/10 border border-[#22C55E]/30 space-y-1.5 animate-in fade-in duration-300">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#22C55E]">
                        <Unlock className="w-4 h-4" />
                        <span>Treino A — Quadríceps & Dorsais (Liberado)</span>
                      </div>
                      <p className="text-[11px] text-[#8E8E93]">
                        4 séries Agachamento Livre (90kg) · 4 séries Puxada Alta (55kg). Bom treino!
                      </p>
                    </div>
                  ) : (
                    <div className="p-3 bg-[#EF4444]/10 border border-[#EF4444]/30 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#EF4444]">
                        <Lock className="w-4 h-4" />
                        <span>Ficha de Treino Bloqueada</span>
                      </div>
                      <p className="text-[11px] text-[#8E8E93]">
                        Mensalidade vencida há 3 dias. Pague na recepção ou via PIX para destravar na hora.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
        </div>
      </section>

      {/* =====================================================================
          TICKER KINETIC MARQUEE
         ===================================================================== */}
      <KineticMarquee
        accent={false}
        items={[
          'SISTEMA ZERO CATRACA',
          'BAIXA PIX EM 1 CLIQUE',
          'FICHA TRAVADA NO CELULAR',
          'RADAR ANTI-EVASÃO (+10 DIAS)',
          'DRE EM TEMPO REAL',
          'PERSISTÊNCIA OFFLINE NO SALÃO',
        ]}
      />

      {/* =====================================================================
          SEÇÃO 02 (#comparativo): COMPARATIVO EDITORIAL (CATRACAS VS. HERACLES)
         ===================================================================== */}
      <section
        id="comparativo"
        data-kinetic-section
        className="max-w-[1440px] mx-auto px-4 sm:px-8 py-20 border-b border-white/[0.08]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-12">
          <div className="lg:col-span-7">
            <span className="text-xs font-bold uppercase tracking-wider text-[#CCFF00]">
              Comparativo Direto
            </span>
            <KineticText
              as="h2"
              text="Catraca custa caro e não cobra ninguém."
              className="font-display-heracles text-3xl sm:text-5xl uppercase mt-2 leading-[0.98]"
            />
          </div>
          <div className="lg:col-span-5">
            <p className="text-sm text-[#8E8E93] leading-relaxed">
              O aluno moderno não treina sem o celular. Ao trocar a catraca pela ficha digital com semáforo financeiro, você zera a manutenção de hardware e coloca a cobrança no bolso do aluno.
            </p>
          </div>
        </div>

        {/* Tabela Comparativa Editorial */}
        <div data-kinetic-item className="bg-[#161616] border border-white/[0.08] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#101010] text-xs font-bold uppercase tracking-wider">
                <th className="py-4 px-5 text-[#8E8E93] w-1/4">O Que Muda</th>
                <th className="py-4 px-5 text-[#8E8E93] w-3/8 border-l border-white/[0.08]">
                  Catracas & Fichas de Papel
                </th>
                <th className="py-4 px-5 text-[#CCFF00] w-3/8 border-l border-white/[0.08] bg-[#1F1F1F]/60">
                  Com o HERACLES
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07] text-xs sm:text-sm">
              {comparisonRows.map((row, i) => (
                <tr key={i} className="hover:bg-[#1F1F1F]/40 transition-colors">
                  <td className="py-4 px-5 font-bold text-white text-xs">
                    {row.criterion}
                  </td>
                  <td className="py-4 px-5 text-[#8E8E93] border-l border-white/[0.08]">
                    {row.traditional}
                  </td>
                  <td className="py-4 px-5 text-white font-semibold border-l border-white/[0.08] bg-[#1F1F1F]/20">
                    <div className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#CCFF00] shrink-0 mt-0.5 stroke-[2.5]" />
                      <span>{row.heracles}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* =====================================================================
          SEÇÃO 03 (#calculadora): CALCULADORA DE ECONOMIA LÍQUIDA
         ===================================================================== */}
      <section
        id="calculadora"
        data-kinetic-section
        className="max-w-[1440px] mx-auto px-4 sm:px-8 py-20 border-b border-white/[0.08]"
      >
        <div className="bg-[#161616] border border-white/[0.08] p-6 sm:p-10 space-y-8">
          <div className="max-w-2xl space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#CCFF00]">
              Simulação de Retorno Financeiro
            </span>
            <KineticText
              as="h2"
              text="Calcule a economia real no caixa da sua academia"
              className="font-display-heracles text-3xl sm:text-5xl uppercase leading-[0.98]"
            />
            <p className="text-xs sm:text-sm text-[#8E8E93]">
              Simule a economia em equipamentos físicos e a receita preservada pelo radar de ausentes, já subtraindo o custo da assinatura do software.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Controles de Entrada */}
            <div className="lg:col-span-5 space-y-5">
              <div role="group" aria-labelledby="calc-porte">
                <div className="text-xs font-bold uppercase tracking-wider text-white flex items-center justify-between mb-2">
                  <span id="calc-porte">Porte da academia</span>
                  <span className="text-[#CCFF00] num-tabular text-sm">
                    {simStudentsCount} alunos ativos
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[100, 250, 500, 800].map((qty) => (
                    <button
                      key={qty}
                      type="button"
                      onClick={() => setSimStudentsCount(qty)}
                      aria-pressed={simStudentsCount === qty}
                      aria-label={`${qty} alunos`}
                      className={`btn-tactile min-h-[44px] num-tabular text-sm font-bold border ${
                        simStudentsCount === qty
                          ? 'bg-[#CCFF00] text-[#101010] border-[#CCFF00]'
                          : 'bg-[#101010] text-white border-white/[0.1] hover:bg-[#1F1F1F]'
                      }`}
                    >
                      {qty}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="calc-ticket"
                  className="text-xs font-bold uppercase tracking-wider text-white flex items-center justify-between mb-2"
                >
                  <span>Mensalidade média</span>
                  <span className="text-[#CCFF00] num-tabular text-sm">
                    {formatBRL(simTicket)}
                  </span>
                </label>
                <input
                  id="calc-ticket"
                  type="range"
                  min="80"
                  max="260"
                  step="5"
                  value={simTicket}
                  onChange={(e) => setSimTicket(Number(e.target.value))}
                  className="hrc-range w-full cursor-pointer"
                  style={{ '--fill': `${((simTicket - 80) / 180) * 100}%` }}
                />
                <div className="flex justify-between text-[10px] text-[#8E8E93] num-tabular mt-1" aria-hidden="true">
                  <span>R$ 80</span>
                  <span>R$ 260</span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => openLeadForPlan(`${simStudentsCount} alunos`)}
                  className="btn-tactile w-full min-h-[48px] px-4 bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <span>Ver demonstração para {simStudentsCount} alunos</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Resultado: número principal grande + a conta aberta (sem caixa-preta) */}
            <div
              className="lg:col-span-7 border border-white/[0.08] bg-[#101010]"
              aria-live="polite"
            >
              <div className="p-5 sm:p-8 border-b border-white/[0.08]">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-[#CCFF00]">
                  Economia líquida no 1º ano
                </span>
                <KineticNumber
                  value={netAnnualSavings}
                  formatter={formatBRL}
                  className="num-tabular font-display-heracles text-5xl sm:text-7xl leading-none text-[#CCFF00] mt-3 block"
                />
                <span className="text-xs sm:text-sm text-[#8E8E93] mt-3 block">
                  Cerca de{' '}
                  <span className="text-white font-bold num-tabular">
                    {formatBRL(Math.max(0, netAnnualSavings) / 12)}
                  </span>{' '}
                  por mês a mais no caixa, já pagando o plano {recommendedPlanName}.
                </span>
              </div>

              <dl className="divide-y divide-white/[0.06] text-xs sm:text-sm">
                {[
                  {
                    sign: '+',
                    label: 'Catracas e leitores que você não compra',
                    hint: 'Equipamento e manutenção',
                    value: estimatedHardwareSavings,
                  },
                  {
                    sign: '+',
                    label: 'Mensalidades salvas pelo radar',
                    hint: `${retainedStudents} alunos que deixariam de pagar`,
                    value: preservedRevenue,
                  },
                  {
                    sign: '−',
                    label: `Plano ${recommendedPlanName} por 12 meses`,
                    hint: 'Assinatura do HERACLES',
                    value: recommendedPlanFee,
                    minus: true,
                  },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-4 px-5 sm:px-8 py-3.5">
                    <dt className="flex items-start gap-3 min-w-0">
                      <span
                        aria-hidden="true"
                        className={`w-5 shrink-0 font-bold num-tabular ${
                          row.minus ? 'text-[#EF4444]' : 'text-[#22C55E]'
                        }`}
                      >
                        {row.sign}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-white font-semibold">{row.label}</span>
                        <span className="block text-[11px] text-[#8E8E93]">{row.hint}</span>
                      </span>
                    </dt>
                    <dd
                      className={`num-tabular font-bold whitespace-nowrap ${
                        row.minus ? 'text-[#8E8E93]' : 'text-white'
                      }`}
                    >
                      {row.minus ? '− ' : ''}
                      {formatBRL(row.value)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SEÇÃO 04 (#como-funciona): NOTEBOOK ABRE NO SCROLL + PAINEL AO VIVO EM 4 PASSOS
          (desktop sem reduced-motion; no celular a seção some e segue a 05b)
         ===================================================================== */}
      <NotebookScroll />

      {/* Momento de tipografia (estilo Dropset): ponte entre o painel e o app do aluno */}
      <TypeMoment first="Na recepção," second="e no bolso." />

      {/* =====================================================================
          SEÇÃO 05b (#aluno-app): SMARTPHONE 3D NO SCROLL + APP DO ALUNO AO VIVO
          (celular entra girando, atraca e instruções entram à direita)
         ===================================================================== */}
      <PhoneScroll />

      {/* =====================================================================
          SEÇÃO 05c (#recursos): RECURSOS EM CARTÕES COM UI REAL (estilo Dropset)
         ===================================================================== */}
      <TypeMoment first="Tudo no" second="mesmo balcão." />
      <FeatureBento />

      {/* =====================================================================
          SEÇÃO 06 (#planos): PLANOS DE ASSINATURA DA ACADEMIA
         ===================================================================== */}
      <section
        id="planos"
        data-kinetic-section
        className="max-w-[1440px] mx-auto px-4 sm:px-8 py-20 border-b border-white/[0.08]"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#CCFF00]">
              Planos Transparentes
            </span>
            <KineticText
              as="h2"
              text="Escolha pelo tamanho da sua academia"
              className="font-display-heracles text-3xl sm:text-5xl uppercase mt-2"
            />
          </div>
          <p className="text-xs text-[#8E8E93]">
            Sem taxa de implantação · Sem fidelidade forçada · Migração inclusa
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-5 items-stretch">
          {plansList.map((plan) => (
            <div
              key={plan.id}
              data-kinetic-item
              className={`plan-card p-6 sm:p-8 flex flex-col justify-between ${
                plan.highlight ? 'plan-card--hot relative' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3 min-h-[28px]">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#CCFF00] px-2.5 py-1 bg-[#101010] border border-white/[0.1]">
                    {plan.capacity}
                  </span>
                  {plan.highlight && (
                    <span className="bg-[#CCFF00] text-[#101010] text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1">
                      RECOMENDADO
                    </span>
                  )}
                </div>

                <h3 className="font-display-heracles text-3xl sm:text-4xl uppercase text-white leading-none">
                  {plan.name}
                </h3>
                <p className="text-xs text-[#8E8E93] mt-1.5">{plan.subtitle}</p>

                <div className="my-6 pb-6 border-b border-white/[0.08] flex items-baseline gap-2">
                  <KineticNumber
                    value={plan.price}
                    formatter={formatBRL}
                    className="font-display-heracles text-3xl sm:text-4xl text-white"
                  />
                  <span className="text-[11px] text-[#8E8E93] font-bold uppercase tracking-wider">
                    / mês por unidade
                  </span>
                </div>

                <ul className="space-y-3 mb-8">
                  {plan.features.map((feat, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-white/90"
                    >
                      <Check className="w-4 h-4 text-[#CCFF00] shrink-0 mt-0.5 stroke-[2.5]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                {plan.prize && <PrizeBox />}

                {plan.network && (
                  <div className="mb-8 bg-[#101010] border border-[#CCFF00]/25 p-4 space-y-3">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#CCFF00]">
                        {plan.network.title}
                      </span>
                      <p className="text-xs text-[#8E8E93] leading-relaxed mt-1">{plan.network.text}</p>
                    </div>
                    <dl className="space-y-1.5 text-xs border-t border-white/[0.08] pt-3">
                      {plan.network.stats.map((st) => (
                        <div key={st.label} className="flex items-center justify-between gap-3">
                          <dt className="text-[#8E8E93]">{st.label}</dt>
                          <dd
                            className={`font-bold num-tabular ${
                              st.tone === 'accent'
                                ? 'text-[#CCFF00]'
                                : st.tone === 'ok'
                                ? 'text-[#22C55E]'
                                : 'text-white'
                            }`}
                          >
                            {st.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => openLeadForPlan(plan.name)}
                className={`btn-tactile w-full py-3.5 text-center text-xs font-extrabold uppercase tracking-wider transition-colors ${
                  plan.highlight
                    ? 'bg-[#CCFF00] text-[#101010] hover:bg-[#B8E600]'
                    : 'bg-[#101010] text-white border border-white/[0.14] hover:bg-[#1F1F1F]'
                }`}
              >
                Agendar Demonstração {plan.name}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* =====================================================================
          SEÇÃO 07 (#faq): PERGUNTAS FREQUENTES DA DIRETORIA
         ===================================================================== */}
      <section
        id="faq"
        data-kinetic-section
        className="max-w-[1440px] mx-auto px-4 sm:px-8 py-20 border-b border-white/[0.08]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#CCFF00]">
              Perguntas Frequentes
            </span>
            <KineticText
              as="h2"
              text="Dúvidas antes de começar"
              className="font-display-heracles text-3xl sm:text-5xl uppercase leading-tight"
            />
            <p className="text-sm text-[#8E8E93] leading-relaxed">
              Respostas claras sobre segurança, controle de acesso, funcionamento offline e migração da sua base.
            </p>
          </div>

          <div
            data-kinetic-item
            className="lg:col-span-7 divide-y divide-white/[0.08] border border-white/[0.08] bg-[#161616]"
          >
            {faqList.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={idx}>
                  <h3>
                    <button
                      type="button"
                      id={`faq-q-${idx}`}
                      onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      aria-controls={`faq-a-${idx}`}
                      className="group w-full min-h-[56px] px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-white/[0.02] transition-colors"
                    >
                      <span className="text-sm sm:text-base font-bold text-white">
                        {item.q}
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`w-4 h-4 text-[#CCFF00] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </h3>
                  {/* Altura animada com grid 0fr -> 1fr (sem medir em JS) */}
                  <div
                    id={`faq-a-${idx}`}
                    role="region"
                    aria-labelledby={`faq-q-${idx}`}
                    inert={!isOpen}
                    className="grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                    style={{ gridTemplateRows: isOpen ? '1fr' : '0fr' }}
                  >
                    <div className="overflow-hidden">
                      <p className="mx-5 sm:mx-6 mb-5 pt-3 border-t border-white/[0.06] text-xs sm:text-sm text-[#8E8E93] leading-relaxed">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          SEÇÃO 08 (#demonstracao): CONVERSÃO FINAL
         ===================================================================== */}
      <section
        id="demonstracao"
        data-kinetic-section
        className="max-w-[1440px] mx-auto px-4 sm:px-8 py-20 border-b border-white/[0.08]"
      >
        <div
          data-kinetic-item
          className="bg-[#161616] border border-white/[0.1] p-8 sm:p-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8"
        >
          <div className="max-w-2xl space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#CCFF00]">
              Implantação Rápida
            </span>
            <KineticText
              as="h2"
              text="Veja o HERACLES funcionando na sua academia"
              className="font-display-heracles text-3xl sm:text-5xl uppercase leading-[0.96]"
            />
            <p className="text-sm text-[#8E8E93]">
              Agende uma demonstração prática de 10 minutos pelo WhatsApp e receba a projeção financeira personalizada para a sua unidade.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3.5 shrink-0">
            <button
              type="button"
              onClick={() => openLeadForPlan('Final')}
              className="group btn-kinetic-primary px-8 py-4 font-extrabold text-xs sm:text-sm uppercase tracking-wider inline-flex items-center"
            >
              <KineticSlotLabel
                label="Agendar Demonstração"
                icon={ArrowUpRight}
                iconPosition="right"
              />
            </button>
          </div>
        </div>
      </section>

      {/* Assinatura gigante acima do rodapé (estilo tasteskill.dev: largura toda, letras sobem) */}
      <KineticMonumentalWordmark word="HERACLES" />

      {/* RODAPÉ LIMPO E INSTITUCIONAL */}
      <footer className="bg-[#101010] pt-12 pb-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-xs">
            <div className="space-y-3">
              <span className="font-display-heracles text-2xl text-white block">
                HERACLES<span className="text-[#CCFF00]">.</span>
              </span>
              <p className="text-[#8E8E93] leading-relaxed">
                Sistema operacional para academias de musculação e centros de alta performance. Zero catraca, baixa PIX instantânea e retenção real.
              </p>
            </div>

            <div className="space-y-2.5">
              <span className="font-bold uppercase tracking-wider text-white block">
                Navegação
              </span>
              <ul className="text-[#8E8E93]">
                <li>
                  <a href="#como-funciona" className="inline-flex items-center min-h-[40px] transition-colors hover:text-white">
                    Como Funciona
                  </a>
                </li>
                <li>
                  <a href="#aluno-app" className="inline-flex items-center min-h-[40px] transition-colors hover:text-white">
                    App do Aluno
                  </a>
                </li>
                <li>
                  <a href="#comparativo" className="inline-flex items-center min-h-[40px] transition-colors hover:text-white">
                    Catraca vs. HERACLES
                  </a>
                </li>
                <li>
                  <a href="#calculadora" className="inline-flex items-center min-h-[40px] transition-colors hover:text-white">
                    Calculadora de Retorno
                  </a>
                </li>
                <li>
                  <a href="#planos" className="inline-flex items-center min-h-[40px] transition-colors hover:text-white">
                    Planos Comerciais
                  </a>
                </li>
                <li>
                  <a href="#faq" className="inline-flex items-center min-h-[40px] transition-colors hover:text-white">
                    Perguntas Frequentes
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <span className="font-bold uppercase tracking-wider text-white block">
                Contato & Demonstração
              </span>
              <ul className="text-[#8E8E93]">
                <li>
                  <button
                    type="button"
                    onClick={() => openLeadForPlan('Rodapé')}
                    className="inline-flex items-center min-h-[40px] text-left transition-colors hover:text-[#CCFF00]"
                  >
                    Agendar Demonstração
                  </button>
                </li>
                <li>
                  <a
                    href="https://wa.me/5511999999999?text=Ol%C3%A1!%20Gostaria%20de%20conhecer%20o%20HERACLES."
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center min-h-[40px] transition-colors hover:text-white"
                  >
                    Falar no WhatsApp
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <span className="font-bold uppercase tracking-wider text-white block">
                Acesso de Clientes
              </span>
              <p className="text-[#8E8E93] leading-relaxed mb-2">
                Já é parceiro ou aluno de uma academia do ecossistema?
              </p>
              <Link
                to="/login"
                className="btn-tactile inline-flex items-center min-h-[44px] px-4 bg-[#161616] hover:bg-white hover:text-[#101010] text-white border border-white/[0.1] text-xs font-bold uppercase tracking-wider"
              >
                Entrar no Sistema
              </Link>
            </div>
          </div>

          <div className="pt-8 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8E8E93]">
            <p>© {new Date().getFullYear()} HERACLES. Todos os direitos reservados.</p>
            <nav aria-label="Documentos legais" className="flex items-center gap-4">
              <Link to="/termos" className="hover:text-white">Termos de uso</Link>
              <Link to="/privacidade" className="hover:text-white">Privacidade</Link>
              <Link to="/status" className="hover:text-white">Status</Link>
            </nav>
            <p className="font-mono text-[11px]">SÃO PAULO / BRASIL • CLOUD FIRESTORE SA-EAST1</p>
          </div>
        </div>
      </footer>

      {/* CTA fixo no celular (some no hero, no CTA final e no rodapé) */}
      <MobileStickyCta onClick={() => openLeadForPlan('Botão fixo (celular)')} />

      {/* Modal de Captura de Leads */}
      <LeadModal
        isOpen={showLeadModal}
        onClose={() => setShowLeadModal(false)}
        defaultPlan={selectedPlanForLead}
        targetWhatsApp={cms_settings?.cta_whatsapp || '5511999999999'}
      />
    </main>
  );
}

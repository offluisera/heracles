// src/components/landing/FeatureBento.jsx
// Recursos em cartões, no estilo dos cartões do Dropset ("Supersets. / Connect supersets by links.")
// mas na linguagem HERACLES: cantos retos, #161616, linha fina, limão como destaque.
// Cada cartão mostra um pedaço da UI real do sistema (mesmos nomes do seed) em loop curto (3–4s).
// Os loops só rodam com o cartão na tela e param com prefers-reduced-motion.
import React, { useEffect, useRef, useState } from 'react';
import { Check, MessageCircle, Radar, Wallet, TrendingUp, Dumbbell, TrafficCone } from 'lucide-react';
import './feature-bento.css';

function Card({ icon: Icon, title, text, className = '', children }) {
  return (
    <article className={`fb-card group ${className}`}>
      <header className="fb-head">
        <span className="fb-icon" aria-hidden="true">
          <Icon className="w-4 h-4" />
        </span>
        <h3 className="fb-title">
          {title}
          <span className="text-[#CCFF00]">.</span>
        </h3>
        <p className="fb-text">{text}</p>
      </header>
      <div className="fb-visual" aria-hidden="true">
        {children}
      </div>
    </article>
  );
}

function Row({ name, note, tone, pill, className = '' }) {
  return (
    <div className={`fb-row fb-${tone} ${className}`}>
      <span className="fb-avatar">{name.split(' ').map((p) => p[0]).slice(0, 2).join('')}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-bold text-white truncate">{name}</span>
        <span className="fb-note">{note}</span>
      </span>
      <span className="fb-pill">{pill}</span>
    </div>
  );
}

export default function FeatureBento({ id = 'recursos' }) {
  const ref = useRef(null);
  const [play, setPlay] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([e]) => setPlay(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section
      id={id}
      ref={ref}
      data-play={play ? '' : undefined}
      className="fb max-w-[1440px] mx-auto px-4 sm:px-8 py-16 sm:py-24 border-b border-white/[0.08]"
      aria-labelledby={`${id}-title`}
    >
      <h2 id={`${id}-title`} className="sr-only">
        Recursos do HERACLES
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-5">
        {/* 1. Semáforo: a linha âmbar vira verde quando o aluno paga */}
        <Card
          icon={TrafficCone}
          title="Semáforo"
          text="Em dia, vencendo ou atrasado. Quem deve aparece primeiro."
          className="lg:col-span-2"
        >
          <div className="fb-list">
            <Row name="Gabriel Costa Almeida" note="Vence em 18 dias" tone="ok" pill="Em dia" />
            <div className="fb-swap">
              <Row name="Lucas Mendonça Viana" note="Vence em 2 dias · aviso enviado" tone="warn" pill="Vencendo" className="fb-swap-a" />
              <Row name="Lucas Mendonça Viana" note="PIX recebido agora" tone="ok" pill="Em dia" className="fb-swap-b" />
            </div>
            <Row name="Rafael Albuquerque Rocha" note="Venceu há 6 dias · ficha travada" tone="bad" pill="Atrasado" />
          </div>
        </Card>

        {/* 2. Baixa PIX: botão é apertado e o caixa sobe */}
        <Card icon={Wallet} title="Baixa em 1 clique" text="Confirmou o PIX, o caixa e o DRE se atualizam sozinhos.">
          <div className="fb-pix">
            <div className="flex items-center justify-between text-[12px] text-[#8E8E93]">
              <span>Mensal Iron</span>
              <span className="num-tabular text-white font-bold">R$ 149,90</span>
            </div>
            <div className="fb-pix-btn">
              <span className="fb-pix-label">Confirmar PIX</span>
              <span className="fb-pix-done">
                <Check className="w-4 h-4" /> Recebido
              </span>
            </div>
            <div className="flex items-center justify-between text-[12px] pt-3 border-t border-white/[0.06]">
              <span className="text-[#8E8E93]">Caixa do mês</span>
              <span className="fb-swap fb-swap-inline num-tabular font-extrabold text-white">
                <span className="fb-swap-a">R$ 42.850,00</span>
                <span className="fb-swap-b text-[#CCFF00]">R$ 42.999,90</span>
              </span>
            </div>
          </div>
        </Card>

        {/* 3. Radar: aluno sumido com aviso pulsando */}
        <Card icon={Radar} title="Radar anti-evasão" text="Avisa aos 10 dias sem treino, antes de o aluno cancelar.">
          <div className="fb-list">
            {[
              ['Fernanda Ribeiro Tavares', 14],
              ['Thiago Monteiro Neves', 12],
            ].map(([name, days]) => (
              <div key={name} className="fb-radar">
                <span className="fb-radar-dot" />
                <div className="min-w-0 flex-1">
                  <span className="block text-[13px] font-bold text-white truncate">{name}</span>
                  <span className="block text-[11px] text-[#F59E0B] font-semibold">Sem treinar há {days} dias</span>
                </div>
                <span className="fb-wa">
                  <MessageCircle className="w-3.5 h-3.5" /> Chamar
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* 4. DRE: barras de receita x despesa crescem */}
        <Card icon={TrendingUp} title="DRE de balcão" text="Mensalidades, vendas e despesas no mesmo resultado.">
          <div className="fb-bars">
            {[
              [58, 30],
              [64, 34],
              [61, 31],
              [72, 36],
              [78, 35],
              [86, 38],
            ].map(([r, d], i) => (
              <span key={i} className="fb-bar" style={{ '--i': i }}>
                <i className="fb-bar-r" style={{ height: `${r}%` }} />
                <i className="fb-bar-d" style={{ height: `${d}%` }} />
              </span>
            ))}
          </div>
          <div className="flex gap-4 mt-3 text-[11px] text-[#8E8E93]">
            <span className="flex items-center gap-1.5"><i className="w-2 h-2 bg-[#CCFF00]" /> Receita</span>
            <span className="flex items-center gap-1.5"><i className="w-2 h-2 bg-white/25" /> Despesa</span>
          </div>
        </Card>

        {/* 5. Ficha: séries sendo marcadas uma a uma */}
        <Card icon={Dumbbell} title="Ficha no celular" text="O treino do dia abre sozinho. Sem papel, sem dúvida.">
          <div className="fb-sheet">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#CCFF00]">Treino de hoje</span>
              <span className="text-[11px] text-[#8E8E93] num-tabular">B · Costas</span>
            </div>
            {['Puxada alta pronada', 'Remada curvada', 'Remada baixa triângulo'].map((ex, i) => (
              <div key={ex} className="fb-ex" style={{ '--i': i }}>
                <span className="fb-check">
                  <Check className="w-3 h-3" />
                </span>
                <span className="flex-1 truncate">{ex}</span>
                <span className="num-tabular text-[#8E8E93]">4×10</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </section>
  );
}

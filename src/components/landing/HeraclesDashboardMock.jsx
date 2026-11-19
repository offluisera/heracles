// src/components/landing/HeraclesDashboardMock.jsx
// Réplica animada do /gym/painel para rodar dentro da tela do notebook.
// Tamanho de projeto fixo: 1440 x 947 (NotebookScroll escala e posiciona).
// Sem dependência de store/rotas: tudo aqui é dado de demonstração.
import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Dumbbell,
  CreditCard,
  Wallet,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Search,
  Plus,
  Check,
  MessageCircle,
  Clock,
  Flame,
} from 'lucide-react';
import './notebook-scroll.css';

export const DASH_W = 1440;
export const DASH_H = 947;

const brl = (v, d = 0) =>
  'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

// Anima um número até `target` (e de volta, se o alvo mudar)
function useTween(target, active, dur = 1300) {
  const [v, setV] = useState(0);
  const cur = useRef(0);
  useEffect(() => {
    if (!active) return undefined;
    const from = cur.current;
    const t0 = performance.now();
    let raf;
    const step = (n) => {
      const t = Math.min(1, (n - t0) / dur);
      const e = 1 - Math.pow(1 - t, 3);
      cur.current = from + (target - from) * e;
      setV(cur.current);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, active, dur]);
  return v;
}

const WEEK_IN = [4.1, 4.6, 4.4, 5.3];
const WEEK_OUT = [2.1, 1.9, 2.4, 1.8];

const DUES = [
  { id: 'rafael', name: 'Rafael Albuquerque Rocha', plan: 'Mensal Iron', when: 'Venceu 02/11 (há 10 dias)', price: 149.9, st: 'overdue', hero: true },
  { id: 'beatriz', name: 'Beatriz Nogueira Prado', plan: 'Trimestral Titan', when: 'Vence 14/11 (em 2 dias)', price: 389.7, st: 'expiring' },
  { id: 'larissa', name: 'Larissa Machado Guedes', plan: 'Mensal Iron', when: 'Venceu 08/11 (há 4 dias)', price: 149.9, st: 'overdue' },
  { id: 'thiago', name: 'Thiago Monteiro Neves', plan: 'Trimestral Titan', when: 'Vence 15/11 (em 3 dias)', price: 389.7, st: 'expiring' },
  { id: 'juliana', name: 'Juliana Paes Leme', plan: 'Mensal Iron', when: 'Venceu 05/11 (há 7 dias)', price: 149.9, st: 'overdue' },
  { id: 'marcos', name: 'Marcos Vinícius Teles', plan: 'Mensal Iron', when: 'Vence 15/11 (em 3 dias)', price: 149.9, st: 'expiring' },
];

const MISSING = [
  ['Gabriel Costa Almeida', 'Há 14 dias sem treinar'],
  ['Fernanda Ribeiro Tavares', 'Há 12 dias sem treinar'],
  ['Lucas Mendonça Viana', 'Há 11 dias sem treinar'],
];

const PLANS = [
  ['Mensal Iron', 149.9],
  ['Trimestral Titan', 389.7],
  ['Anual Olimpo', 1290],
];
const NEW_NAME = 'Camila Duarte Ramos';
const TOAST_PIX = ['PIX confirmado · R$ 149,90', 'Ficha de Rafael liberada no celular'];
const TOAST_NEW = ['Aluno cadastrado · Camila Duarte', 'Cobrança mensal criada sozinha'];
const SPOT = { 1: 'donut', 2: 'dues', 3: 'miss' };

const PILL = {
  ok: ['Em dia', 'ok'],
  expiring: ['Vencendo', 'warn'],
  overdue: ['Atrasado', 'bad'],
};

function Spark({ pts, color }) {
  const w = 96, h = 34;
  const max = Math.max(...pts), min = Math.min(...pts);
  const d = pts
    .map((p, i) => `${i ? 'L' : 'M'}${(i / (pts.length - 1)) * w},${h - 3 - ((p - min) / (max - min || 1)) * (h - 8)}`)
    .join(' ');
  return (
    <svg className="hdm-spark" viewBox={`0 0 ${w} ${h}`} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

// scene: -1 = demo solta (PIX) · 0 cadastro · 1 semáforo · 2 PIX · 3 radar de sumidos
export default function HeraclesDashboardMock({ live = false, scene = -1 }) {
  const rootRef = useRef(null);
  const btnRef = useRef(null);
  const [paid, setPaid] = useState(false);
  const [gone, setGone] = useState(false);
  const [pressing, setPressing] = useState(false);
  const [cursor, setCursor] = useState({ x: 1100, y: 760, on: false });
  const [toast, setToast] = useState(false);
  const [toastMsg, setToastMsg] = useState(TOAST_PIX);
  const [tap, setTap] = useState(false);
  const [modal, setModal] = useState(false);
  const [name, setName] = useState('');
  const [plan, setPlan] = useState(-1);
  const [due, setDue] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [focus, setFocus] = useState(null); // 'warn' | 'bad' | null
  const [bubble, setBubble] = useState(0); // 0 fora · 1 enviando · 2 entregue
  const newRef = useRef(null);
  const planRef = useRef(null);
  const submitRef = useRef(null);
  const warnRef = useRef(null);
  const badRef = useRef(null);
  const waRef = useRef(null);

  const receita = useTween(paid ? 18570 : 18420, live);
  const lucro = useTween(paid ? 10370 : 10220, live);
  const ativos = useTween(registered ? 215 : 214, live);
  const atraso = useTween(paid ? 8 : 9, live, paid ? 500 : 1300);
  const atrasoValor = useTween(paid ? 1199.2 : 1349.1, live, paid ? 500 : 1300);

  // Cada cena (passo do "como funciona") tem sua demo em loop
  useEffect(() => {
    if (!live) return undefined;
    const timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    const posOf = (ref, fx = 0.6, fy = 0.55) => {
      const r = rootRef.current, b = ref.current;
      if (!r || !b) return null;
      const rb = r.getBoundingClientRect(), bb = b.getBoundingClientRect();
      const sc = rb.width / DASH_W;
      return { x: (bb.left - rb.left) / sc + bb.width * fx, y: (bb.top - rb.top) / sc + bb.height * fy };
    };
    const go = (ref, fx, fy) => { const p = posOf(ref, fx, fy); if (p) setCursor({ ...p, on: true }); };
    const click = (ms, fn) => {
      at(ms, () => setTap(true));
      at(ms + 160, () => { setTap(false); if (fn) fn(); });
    };
    const park = () => setCursor((c) => ({ ...c, x: 1080, y: 560, on: false }));
    const reset = () => {
      setPaid(false); setGone(false); setToast(false); setPressing(false); setTap(false);
      setModal(false); setName(''); setPlan(-1); setDue(false); setRegistered(false);
      setFocus(null); setBubble(0); setToastMsg(TOAST_PIX);
    };

    const cycles = {
      // 0 · cadastrar aluno
      0: () => {
        go(newRef, 0.5, 0.5);
        click(1500, () => setModal(true));
        for (let i = 1; i <= NEW_NAME.length; i++) at(2300 + i * 65, () => setName(NEW_NAME.slice(0, i)));
        at(3900, () => go(planRef, 0.5, 0.5));
        click(4700, () => setPlan(0));
        at(5300, () => setDue(true));
        at(5800, () => go(submitRef, 0.5, 0.5));
        click(6700, () => {
          setModal(false); setRegistered(true);
          setToastMsg(TOAST_NEW); setToast(true);
        });
        at(9300, () => { setToast(false); park(); });
        return 11000;
      },
      // 1 · semáforo de pagamento
      1: () => {
        at(1000, () => go(warnRef, 0.4, 0.5));
        click(1900, () => setFocus('warn'));
        at(4300, () => go(badRef, 0.4, 0.5));
        click(5000, () => setFocus('bad'));
        at(7600, () => { setFocus(null); park(); });
        return 9500;
      },
      // 2 · cobrar e dar baixa no PIX (e demo solta)
      2: () => {
        const o = scene === -1 ? 0 : 2000;
        at(3400 - o, () => go(btnRef, 0.6, 0.55));
        at(4700 - o, () => setPressing(true));
        at(4950 - o, () => { setPressing(false); setPaid(true); setToastMsg(TOAST_PIX); setToast(true); });
        at(5900 - o, () => setGone(true));
        at(8200 - o, () => { setToast(false); park(); });
        return 12500 - o;
      },
      // 3 · radar de alunos sumidos
      3: () => {
        at(1200, () => go(waRef, 0.5, 0.5));
        click(2300, () => setBubble(1));
        at(4600, () => setBubble(2));
        at(8000, () => { setBubble(0); park(); });
        return 9800;
      },
    };

    const run = () => {
      reset();
      const key = scene === -1 ? 2 : scene;
      const len = (cycles[key] || cycles[2])();
      at(len, run);
    };
    run();
    return () => timers.forEach(clearTimeout);
  }, [live, scene]);

  const counts = { ok: 168, expiring: 37, overdue: paid ? 8 : 9 };
  const spot = SPOT[scene] || null;
  const total = 214;
  const R = 42, C = 2 * Math.PI * R;
  const seg = [
    ['#22C55E', counts.ok],
    ['#F59E0B', counts.expiring],
    ['#EF4444', counts.overdue],
  ];
  let acc = 0;

  return (
    <div ref={rootRef} className={`hdm ${live ? 'is-live' : ''}`} data-spot={spot || undefined}>
      <div className="hdm-boot"><b>H</b></div>

      <svg
        className={`hdm-cursor ${cursor.on ? 'on' : ''} ${tap ? 'tap' : ''}`}
        style={{ transform: `translate(${cursor.x}px, ${cursor.y}px)` }}
        viewBox="0 0 24 24"
      >
        <path d="M4 2l15 9-6.5 1.5L9 19z" fill="#fff" stroke="#101010" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>

      <div className={`hdm-toast ${toast ? 'on' : ''}`}>
        <span><Check size={16} strokeWidth={3} /></span>
        <div>
          <b>{toastMsg[0]}</b>
          <small>{toastMsg[1]}</small>
        </div>
      </div>

      <div className={`hdm-modal ${modal ? 'on' : ''}`}>
        <div className="dlg">
          <div className="dh"><b>Novo aluno</b><span>Cadastro rápido · 30 segundos</span></div>
          <div className="fld"><small>Nome completo</small><div className="inp">{name}<i className="caret" /></div></div>
          <div className="fld">
            <small>Plano</small>
            <div className="chips">
              {PLANS.map(([n, v], i) => (
                <div key={n} ref={i === 0 ? planRef : null} className={`chip ${plan === i ? 'on' : ''}`}>{n}</div>
              ))}
            </div>
          </div>
          <div className="two">
            <div className="fld"><small>Vencimento</small><div className="inp">{due ? 'Todo dia 15' : ''}</div></div>
            <div className="fld"><small>Valor</small><div className="inp">{plan >= 0 ? brl(PLANS[plan][1], 2) : ''}</div></div>
          </div>
          <div ref={submitRef} className="sub"><Check size={16} strokeWidth={3} />Cadastrar aluno</div>
        </div>
      </div>

      <div className={`hdm-bubble ${bubble ? 'on' : ''}`}>
        <div className="who"><span><MessageCircle size={14} /></span>WhatsApp · Gabriel Costa</div>
        <p>Fala, Gabriel! Sentimos sua falta na Olympus 💪 Bora treinar hoje? Seu treino de peito está te esperando.</p>
        <em>{bubble === 2 ? '✓✓ Entregue' : 'Enviando…'}</em>
      </div>

      <div className="hdm-frame">
        {/* ---------- Sidebar (sobre o frame neon) ---------- */}
        <aside className="hdm-side">
          <div>
            <div className="hdm-brand"><i />HERACLES<em>.</em></div>
            <div className="hdm-brand-sub">Olympus Iron Club</div>

            <div className="hdm-grp">Principal</div>
            <div className="hdm-nav on"><span><LayoutDashboard size={16} />Painel</span></div>
            <div className="hdm-nav"><span><Users size={16} />Alunos</span><b>{registered ? 215 : 214}</b></div>
            <div className="hdm-nav"><span><Dumbbell size={16} />Treinos A–E</span></div>
            <div className="hdm-grp">Financeiro</div>
            <div className="hdm-nav"><span><CreditCard size={16} />Mensalidades</span><b className="red">{paid ? 8 : 9}</b></div>
            <div className="hdm-nav"><span><Wallet size={16} />Caixa &amp; DRE</span></div>
          </div>
          <div className="hdm-goal">
            <div><span><Flame size={14} />Meta do mês</span><span>92%</span></div>
            <div className="bar"><i /></div>
          </div>
        </aside>

        {/* ---------- Painel ---------- */}
        <main className="hdm-panel">
          <div className="hdm-head">
            <div>
              <h1>Painel</h1>
              <p>Olympus Iron Club · Resumo de gestão e adimplência</p>
            </div>
            <div className="hdm-search"><Search size={15} />Buscar aluno... <kbd>/</kbd></div>
            <div ref={newRef} className="hdm-new"><Plus size={16} strokeWidth={3} />Novo aluno</div>
          </div>

          <section className="hdm-kpis">
            <div className="hdm-card hdm-kpi" style={{ '--i': 0 }}>
              <div className="top"><span className="ic"><DollarSign size={16} /></span><span className="lb">Receita do Mês</span></div>
              <div className="vl">{brl(receita)}</div>
              <Spark pts={[3.2, 3.9, 3.6, 4.4, 4.8, 5.3]} color="#CCFF00" />
            </div>
            <div className="hdm-card hdm-kpi" style={{ '--i': 1 }}>
              <div className="top"><span className="ic"><TrendingUp size={16} /></span><span className="lb">Lucro Líquido</span></div>
              <div className="vl">{brl(lucro)}</div>
              <Spark pts={[2, 2.7, 2.2, 3.1, 3.4, 3.5]} color="#22C55E" />
            </div>
            <div className="hdm-card hdm-kpi" style={{ '--i': 2 }}>
              <div className="top"><span className="ic"><Users size={16} /></span><span className="lb">Alunos Ativos</span><span className="dl pos">79% base</span></div>
              <div className="vl">{Math.round(ativos)}</div>
            </div>
            <div className="hdm-card hdm-kpi" style={{ '--i': 3 }}>
              <div className="top"><span className="ic"><AlertTriangle size={16} /></span><span className="lb">Em Atraso</span><span className="dl neg">{brl(atrasoValor)}</span></div>
              <div className="vl">{Math.round(atraso)}</div>
            </div>
          </section>

          <section className="hdm-mid">
            <div className="hdm-card hdm-flow" style={{ '--i': 4 }}>
              <h2>Fluxo Semanal</h2>
              <p>Entradas de mensalidades e vendas avulsas vs saídas operacionais</p>
              <svg viewBox="0 0 700 214">
                {[0, 2, 4, 6].map((v) => (
                  <g key={v}>
                    <line x1="40" x2="696" y1={180 - v * 27} y2={180 - v * 27} stroke="rgba(255,255,255,.07)" />
                    <text x="0" y={184 - v * 27}>{v}k</text>
                  </g>
                ))}
                {WEEK_IN.map((v, i) => {
                  const x = 70 + i * 160;
                  return (
                    <g key={i}>
                      <rect className="bar in" style={{ '--d': `${0.6 + i * 0.12}s` }} x={x} y={180 - v * 27} width="48" height={v * 27} rx="6" />
                      <rect className="bar out" style={{ '--d': `${0.72 + i * 0.12}s` }} x={x + 56} y={180 - WEEK_OUT[i] * 27} width="48" height={WEEK_OUT[i] * 27} rx="6" />
                      <text x={x + 34} y="204">Sem {i + 1}</text>
                      <text className="tv" x={x + 8} y={172 - v * 27}>{brl(v * 1000)}</text>
                    </g>
                  );
                })}
              </svg>
              <div className="hdm-legend"><i className="in" />Entradas<i className="out" />Saídas</div>
            </div>

            <div className={`hdm-card hdm-donut ${spot === 'donut' ? 'spot' : ''}`} style={{ '--i': 5 }}>
              <h2>Situação da Base</h2>
              <p>Distribuição por semáforo de pagamento</p>
              <div className="body">
                <svg viewBox="0 0 100 100" width="150" height="150">
                  <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="13" />
                  {seg.map(([col, n], i) => {
                    const len = (n / total) * C;
                    const off = -acc;
                    acc += len;
                    return (
                      <circle
                        key={i}
                        className="seg"
                        style={{ opacity: focus && focus !== ['ok', 'warn', 'bad'][i] ? 0.15 : 1 }}
                        cx="50" cy="50" r={R} fill="none" stroke={col} strokeWidth="13"
                        strokeDasharray={live ? `${Math.max(0, len - 1.5)} ${C}` : `0 ${C}`}
                        strokeDashoffset={off}
                        transform="rotate(-90 50 50)"
                      />
                    );
                  })}
                  <text x="50" y="53" textAnchor="middle" className="dn">{total}</text>
                  <text x="50" y="64" textAnchor="middle" className="ds">alunos</text>
                </svg>
                <ul>
                  <li className={focus ? 'dim' : ''}><i className="ok" />Em dia<b>{counts.ok}</b></li>
                  <li ref={warnRef} className={focus && focus !== 'warn' ? 'dim' : focus === 'warn' ? 'hot' : ''}><i className="warn" />Vencendo<b>{counts.expiring}</b></li>
                  <li ref={badRef} className={focus && focus !== 'bad' ? 'dim' : focus === 'bad' ? 'hot' : ''}><i className="bad" />Atrasados<b>{counts.overdue}</b></li>
                </ul>
              </div>
              <div className="foot"><span>Adimplência:</span><b>{Math.round((counts.ok / total) * 100)}% em dia</b></div>
            </div>
          </section>

          <section className="hdm-bot">
            <div className={`hdm-card hdm-dues ${spot === 'dues' ? 'spot' : ''}`} style={{ '--i': 6 }}>
              <h2><i />Vencimentos Próximos &amp; Pendências</h2>
              <div className="list">
                {DUES.map((s, idx) => {
                  const isHero = s.hero;
                  const st = isHero && paid ? 'ok' : s.st;
                  const [lab, tone] = PILL[st];
                  const hide = isHero && gone;
                  const dim = focus && !(focus === 'warn' ? st === 'expiring' : st === 'overdue');
                  return (
                    <div key={s.id} className={`row ${hide ? 'gone' : ''} ${dim ? 'dim' : ''}`} style={{ '--r': idx }}>
                      <div className="inner">
                        <div className={`av ${tone}`}>{s.name[0]}</div>
                        <div className="tx">
                          <div><b>{s.name}</b><em className={tone}>{lab}</em></div>
                          <small>{s.plan} · {s.when}</small>
                        </div>
                        <span className="pr">{brl(s.price, 2)}</span>
                        <span className="wa"><MessageCircle size={13} />Cobrar</span>
                        <span
                          ref={isHero ? btnRef : null}
                          className={`pix ${isHero && pressing ? 'press' : ''} ${isHero && paid ? 'done' : ''}`}
                        >
                          <Check size={13} strokeWidth={3} />{isHero && paid ? 'Confirmado' : 'Confirmar PIX'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={`hdm-card hdm-miss ${spot === 'miss' ? 'spot' : ''}`} style={{ '--i': 7 }}>
              <h2><Clock size={15} />Alunos Sumidos ({MISSING.length})</h2>
              <div className="list">
                {MISSING.map(([n, d], i) => (
                  <div className={`m ${i === 0 && bubble === 2 ? 'sent' : ''}`} key={n} style={{ '--r': i }}>
                    <div className="av">{n[0]}</div>
                    <div><b>{n}</b><small>{i === 0 && bubble === 2 ? 'Mensagem enviada ✓' : d}</small></div>
                    <span ref={i === 0 ? waRef : null} className="wa"><MessageCircle size={13} /></span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

// Padrões de movimento (keyframes de articulação) + equipamento + dicas de execução.
// Cada exercício do catálogo aponta para um padrão (ver match.js).
import { ANKLE_Y, FLOOR, LEN, ik2 } from './engine';

const FEET = { joint: 'ankle', at: [96, ANKLE_Y] };
const lockAt = (joint, x, y) => ({ joint, at: [x, y] });
const REP = [1.1, 1.6]; // sobe 1,1 s · desce 1,6 s
const HOLD = [0.25, 0.15];
const UPDOWN = ['Sobe', 'Desce'];
const PUSHPULL = ['Empurra', 'Volta'];
const PULLBACK = ['Puxa', 'Volta'];

// gira braços junto com o tronco (barra nas costas acompanha a inclinação)
const withLean = (pose, base = 180) => {
  const d = pose.torso - base;
  return { ...pose, uArm: pose.uArm + d, fArm: pose.fArm + d };
};

const rep = (a, b, extra = {}) => ({ frames: [a, b], durs: REP, holds: HOLD, labels: UPDOWN, ...extra });

// ---------- pernas e quadril ----------
const squatTop = { torso: 180, thigh: 0, shin: 0 };
const squatBottom = { torso: 146, thigh: 84, shin: -26 };

const P = {};

P.squat_bar = rep(withLean({ ...squatTop, uArm: -38, fArm: 172 }), withLean({ ...squatBottom, uArm: -38, fArm: 172 }), {
  labels: ['Desce', 'Sobe'],
  lock: FEET,
  equip: [{ type: 'barbell', at: 'shoulder', dx: -4, dy: 2 }],
  trace: 'hip',
  cues: ['Pés na largura dos ombros, ponta levemente para fora', 'Desça empurrando o quadril para trás, joelho segue a ponta do pé', 'Suba pelo calcanhar mantendo o peito aberto'],
});
P.squat_goblet = rep(withLean({ ...squatTop, uArm: 12, fArm: 168 }), withLean({ ...squatBottom, torso: 156, uArm: 12, fArm: 168 }), {
  labels: ['Desce', 'Sobe'],
  lock: FEET,
  equip: [{ type: 'dumbbell', at: 'hand', size: 1.3 }],
  trace: 'hip',
  cues: ['Segure o peso colado ao peito', 'Tronco mais em pé, cotovelos por dentro dos joelhos', 'Desça até a coxa ficar paralela ao chão'],
});
P.squat_body = rep({ ...squatTop, uArm: 86, fArm: 88 }, { ...squatBottom, uArm: 92, fArm: 92 }, {
  labels: ['Desce', 'Sobe'],
  lock: FEET,
  trace: 'hip',
  cues: ['Braços à frente para equilibrar', 'Desça controlando, sem tirar o calcanhar do chão', 'Suba contraindo o glúteo'],
});
P.wall_sit = { ...rep({ ...squatBottom, torso: 178, thigh: 90, shin: 0, uArm: 0, fArm: 0 }, { ...squatBottom, torso: 177, thigh: 90, shin: 0, uArm: 0, fArm: 0 }), labels: ['Segura', 'Segura'], lock: FEET, equip: [{ type: 'wall', x: 70 }], cues: ['Costas apoiadas na parede', 'Joelhos a 90°, sobre os tornozelos', 'Respire e segure o tempo pedido'] };

P.lunge = rep(
  { torso: 180, thigh: 12, shin: 0, thighF: -22, shinF: -24, footF: 62, uArm: 0, fArm: 0 },
  { torso: 176, thigh: 84, shin: -4, thighF: -12, shinF: -92, footF: 30, uArm: 0, fArm: 0 },
  { labels: ['Desce', 'Sobe'], lock: FEET, equip: [{ type: 'dumbbell', at: 'hand' }], trace: 'hip', cues: ['Passo largo, tronco reto', 'Desça até o joelho de trás quase tocar o chão', 'Empurre com o pé da frente para subir'] }
);
P.step_up = rep(
  { torso: 178, thigh: 70, shin: -10, thighF: 0, shinF: 0, uArm: 0, fArm: 0 },
  { torso: 180, thigh: 2, shin: 0, thighF: 20, shinF: -40, footF: 60, uArm: 0, fArm: 0 },
  { lock: lockAt('ankle', 110, ANKLE_Y - 22), equip: [{ type: 'box', x: 92, w: 40, h: 22 }, { type: 'dumbbell', at: 'hand' }], trace: 'hip', cues: ['Pé inteiro em cima do banco', 'Suba com a perna de cima, sem impulso da de baixo', 'Desça devagar'] }
);

P.deadlift = rep(
  withLean({ torso: 128, thigh: 52, shin: -18, uArm: 52, fArm: 52 }, 180),
  { torso: 180, thigh: 0, shin: 0, uArm: 2, fArm: 2 },
  { labels: ['Sobe', 'Desce'], lock: FEET, equip: [{ type: 'barbell', at: 'hand' }], trace: 'hand', cues: ['Barra colada à canela, coluna neutra', 'Empurre o chão e estenda quadril e joelho juntos', 'Desça a barra rente às pernas'] }
);
P.deadlift.frames[0] = { torso: 128, thigh: 52, shin: -18, uArm: 0, fArm: 0 };
P.rdl = rep(
  { torso: 180, thigh: 0, shin: 0, uArm: 2, fArm: 2 },
  { torso: 98, thigh: -16, shin: 6, uArm: 0, fArm: 0 },
  { labels: ['Desce', 'Sobe'], lock: FEET, equip: [{ type: 'barbell', at: 'hand' }], trace: 'hand', cues: ['Joelhos levemente dobrados e fixos', 'Leve o quadril para trás até sentir o posterior alongar', 'Volte contraindo glúteo, sem arredondar as costas'] }
);
P.good_morning = rep(withLean({ torso: 180, thigh: 0, shin: 0, uArm: -38, fArm: 172 }), withLean({ torso: 100, thigh: -14, shin: 6, uArm: -38, fArm: 172 }), {
  labels: ['Desce', 'Sobe'], lock: FEET, equip: [{ type: 'barbell', at: 'shoulder', dx: -4, dy: 2 }], trace: 'shoulder',
  cues: ['Barra nas costas, joelhos levemente dobrados', 'Incline o tronco levando o quadril para trás', 'Suba com a lombar firme'],
});
P.kb_swing = rep(
  { torso: 112, thigh: -14, shin: 10, uArm: -22, fArm: -28 },
  { torso: 182, thigh: 0, shin: 0, uArm: 88, fArm: 90 },
  { durs: [0.55, 0.7], holds: [0, 0.05], labels: ['Explode', 'Volta'], lock: FEET, equip: [{ type: 'kettlebell', at: 'hand' }], trace: 'hand', cues: ['O movimento vem do quadril, não dos braços', 'Estenda o quadril com força, glúteo contraído', 'Deixe o peso voltar entre as pernas'] }
);

P.hip_thrust = rep(
  { torso: -122, thigh: 122, shin: -12, uArm: -150, fArm: -110 },
  { torso: -92, thigh: 92, shin: 2, uArm: -150, fArm: -110 },
  { lock: lockAt('shoulder', 66, 126), equip: [{ type: 'bench', x1: 22, x2: 70, y: 130 }, { type: 'barbell', at: 'hip', dy: -6 }], trace: 'hip', cues: ['Escápulas apoiadas no banco, pés firmes', 'Suba o quadril até o corpo ficar reto', 'Contraia o glúteo 1 segundo no alto'] }
);
P.glute_bridge = rep(
  { torso: -96, thigh: 128, shin: -20, uArm: -88, fArm: -88 },
  { torso: -72, thigh: 100, shin: -4, uArm: -88, fArm: -88 },
  { lock: lockAt('shoulder', 52, FLOOR - 8), trace: 'hip', cues: ['Deitado, joelhos dobrados e pés no chão', 'Suba o quadril apertando o glúteo', 'Desça sem encostar totalmente'] }
);
P.glute_kickback = rep(
  { torso: 150, thigh: 0, shin: 0, thighF: 6, shinF: -4, uArm: 120, fArm: 100 },
  { torso: 150, thigh: 0, shin: 0, thighF: -48, shinF: -40, footF: 40, uArm: 120, fArm: 100 },
  { labels: PULLBACK, lock: FEET, equip: [{ type: 'cable', at: 'ankleF', from: [20, FLOOR - 6] }], trace: 'ankleF', cues: ['Apoie as mãos e incline um pouco o tronco', 'Leve a perna para trás sem girar o quadril', 'Volte devagar'] }
);
P.hip_abduction = rep(
  { torso: 180, thigh: 0, shin: 0, thighF: 0, shinF: 0, uArm: 70, fArm: 90 },
  { torso: 180, thigh: 0, shin: 0, thighF: 0, thighSF: 0.7, shinF: 10, uArm: 70, fArm: 90 },
  { labels: ['Abre', 'Fecha'], lock: FEET, cues: ['Tronco firme, sem inclinar', 'Afaste a perna para o lado com controle', 'Segure 1 segundo e volte'] }
);
// máquina de abdução/adução: sentado, joelhos abrem (encurtamento da coxa de perfil)
P.seated_abduction = rep(
  { torso: 172, thigh: 90, shin: 0, uArm: 20, fArm: 60 },
  { torso: 172, thigh: 90, thighS: 0.62, shin: 0, uArm: 20, fArm: 60 },
  { labels: ['Abre', 'Fecha'], lock: lockAt('hip', 90, 128), equip: [{ type: 'seat', x1: 66, x2: 108, y: 132, back: true }], cues: ['Costas no encosto', 'Abra (ou feche) as pernas devagar', 'Não deixe o peso bater'] }
);

P.leg_press = rep(
  { torso: -128, thigh: 150, shin: 58, uArm: -60, fArm: 40 },
  { torso: -128, thigh: 112, shin: 106, uArm: -60, fArm: 40 },
  { labels: PUSHPULL, lock: lockAt('hip', 70, 140), equip: [{ type: 'seat', x1: 40, x2: 80, y: 146, back: true, recline: true }, { type: 'platform', at: 'toe' }], trace: 'toe', cues: ['Lombar colada no encosto', 'Desça até 90° nos joelhos', 'Empurre sem travar o joelho no fim'] }
);
P.leg_ext = rep(
  { torso: 176, thigh: 90, shin: 6, uArm: 12, fArm: 60 },
  { torso: 176, thigh: 90, shin: 92, uArm: 12, fArm: 60 },
  { lock: lockAt('hip', 84, 128), equip: [{ type: 'seat', x1: 60, x2: 126, y: 132, back: true }, { type: 'pad', at: 'ankle' }], trace: 'ankle', cues: ['Costas no encosto, joelho alinhado ao eixo', 'Estenda a perna toda e segure 1 segundo', 'Desça controlando'] }
);
P.leg_curl_lying = rep(
  { torso: -90, thigh: 92, shin: 92, uArm: -10, fArm: 10 },
  { torso: -90, thigh: 92, shin: 200, uArm: -10, fArm: 10 },
  { labels: PULLBACK, lock: lockAt('hip', 104, 122), equip: [{ type: 'bench', x1: 34, x2: 134, y: 128 }, { type: 'pad', at: 'ankle' }], trace: 'ankle', cues: ['Quadril colado no banco', 'Puxe o calcanhar em direção ao glúteo', 'Volte devagar, sem soltar'] }
);
P.leg_curl_seated = rep(
  { torso: 176, thigh: 90, shin: 88, uArm: 12, fArm: 60 },
  { torso: 176, thigh: 90, shin: -6, uArm: 12, fArm: 60 },
  { labels: PULLBACK, lock: lockAt('hip', 84, 128), equip: [{ type: 'seat', x1: 60, x2: 126, y: 132, back: true }, { type: 'pad', at: 'ankle' }], trace: 'ankle', cues: ['Trave a coxa no apoio', 'Puxe a perna para baixo e para trás', 'Volte devagar'] }
);
P.nordic = rep(
  { torso: 180, thigh: 0, shin: -90, foot: -90, uArm: 20, fArm: 120 },
  { torso: 142, thigh: -38, shin: -90, foot: -90, uArm: 70, fArm: 84 },
  { labels: ['Desce', 'Sobe'], lock: lockAt('knee', 84, FLOOR - 5), trace: 'shoulder', cues: ['Ajoelhado, tornozelos presos', 'Desça o corpo reto o mais devagar que conseguir', 'Use as mãos para voltar se precisar'] }
);
P.calf_raise = rep(
  { torso: 180, foot: 92, uArm: 0, fArm: 0 },
  { torso: 180, foot: 52, uArm: 0, fArm: 0 },
  { lock: lockAt('toe', 108, FLOOR - 3), equip: [{ type: 'dumbbell', at: 'hand' }], trace: 'ankle', cues: ['Suba o máximo na ponta dos pés', 'Segure 1 segundo no alto', 'Desça alongando a panturrilha'] }
);
P.calf_seated = rep(
  { torso: 176, thigh: 90, shin: 0, foot: 92, uArm: 20, fArm: 70 },
  { torso: 176, thigh: 90, shin: 0, foot: 58, uArm: 20, fArm: 70 },
  { lock: lockAt('toe', 128, FLOOR - 3), equip: [{ type: 'pad', at: 'knee', dy: -6 }], trace: 'knee', cues: ['Pad sobre os joelhos', 'Suba os calcanhares o máximo', 'Desça alongando'] }
);
P.tibialis = rep({ torso: 182, foot: 90, uArm: 0, fArm: 0 }, { torso: 182, foot: 128, uArm: 0, fArm: 0 }, { lock: FEET, equip: [{ type: 'wall', x: 70 }], trace: 'toe', cues: ['Costas na parede, calcanhares no chão', 'Puxe a ponta dos pés para cima', 'Desça devagar'] });

// ---------- empurrar (peito, ombro, tríceps) ----------
function benchPress(torso, opts = {}) {
  const up = torso - 90; // perpendicular ao peito
  return rep(
    { torso, thigh: 68, shin: 0, uArm: up, fArm: up },
    { torso, thigh: 68, shin: 0, uArm: up - 158, fArm: up - 4 },
    {
      labels: ['Desce', 'Empurra'],
      lock: lockAt('shoulder', 82, 126),
      equip: [{ type: 'bench', x1: 52, x2: 130, y: 130, angle: torso }, { type: opts.dumbbell ? 'dumbbell' : 'barbell', at: 'hand' }],
      trace: 'hand',
      cues: ['Escápulas juntas e pés firmes no chão', 'Desça a barra até a linha do peito, cotovelos a ~45°', 'Empurre até estender os braços sem travar'],
      ...opts,
    }
  );
}
P.bench_flat = benchPress(-90);
P.bench_incline = benchPress(-122, { cues: ['Banco a 30–45°', 'Desça até a parte alta do peito', 'Empurre na direção do teto'] });
P.bench_decline = benchPress(-64);
P.bench_db = benchPress(-90, { dumbbell: true });
P.fly = rep(
  { torso: -90, thigh: 68, shin: 0, uArm: 180, fArm: 176 },
  { torso: -90, thigh: 68, shin: 0, uArm: 180, uArmS: 0.45, fArm: 176, fArmS: 0.5 },
  { labels: ['Abre', 'Fecha'], lock: lockAt('shoulder', 82, 126), equip: [{ type: 'bench', x1: 52, x2: 130, y: 130 }, { type: 'dumbbell', at: 'hand' }], trace: 'hand', cues: ['Cotovelos levemente dobrados e fixos', 'Abra os braços para os lados até alongar o peito', 'Feche como num abraço'] }
);
P.fly_standing = rep(
  { torso: 168, uArm: -40, fArm: -20, uArmS: 0.7, fArmS: 0.7 },
  { torso: 168, uArm: 84, fArm: 96 },
  { labels: ['Fecha', 'Abre'], lock: FEET, equip: [{ type: 'cable', at: 'hand', from: [40, 30] }], trace: 'hand', cues: ['Um pé à frente, tronco levemente inclinado', 'Traga as mãos à frente do peito num arco', 'Volte abrindo devagar'] }
);
P.chest_press_seated = rep(
  { torso: 178, thigh: 90, shin: 0, uArm: -52, fArm: 92 },
  { torso: 178, thigh: 90, shin: 0, uArm: 88, fArm: 90 },
  { labels: PUSHPULL, lock: lockAt('hip', 80, 128), equip: [{ type: 'seat', x1: 56, x2: 100, y: 132, back: true }, { type: 'handle', at: 'hand' }], trace: 'hand', cues: ['Costas no encosto, pegada na linha do peito', 'Empurre até estender os braços', 'Volte devagar até alongar'] }
);
P.push_up = rep(
  { torso: 105, thigh: -68, shin: -68, foot: 30, uArm: 0, fArm: 0 },
  { torso: 97, thigh: -86, shin: -86, foot: 60, uArm: -75, fArm: 70 },
  { labels: ['Desce', 'Sobe'], lock: lockAt('hand', 140, FLOOR - 3), trace: 'shoulder', cues: ['Corpo reto da cabeça ao calcanhar', 'Desça o peito até perto do chão', 'Empurre o chão sem deixar o quadril cair'] }
);
P.plank = {
  frames: [
    { torso: 98, thigh: -82, shin: -82, foot: 40, uArm: 0, fArm: 92 },
    { torso: 97, thigh: -83, shin: -83, foot: 40, uArm: 2, fArm: 92 },
  ],
  durs: [1.6, 1.6],
  labels: ['Segura', 'Respira'],
  lock: lockAt('elbow', 138, FLOOR - 4),
  cues: ['Antebraços no chão, cotovelo abaixo do ombro', 'Abdômen e glúteo contraídos', 'Não deixe o quadril subir nem cair'],
};
P.dips = rep(
  { torso: 176, thigh: 20, shin: -40, uArm: 0, fArm: 0 },
  { torso: 162, thigh: 30, shin: -50, uArm: -82, fArm: 10 },
  { labels: ['Desce', 'Sobe'], lock: lockAt('hand', 104, 104), equip: [{ type: 'parallel', y: 106 }], trace: 'shoulder', cues: ['Braços estendidos, ombros longe das orelhas', 'Desça até o cotovelo fazer 90°', 'Empurre para subir'] }
);
P.ohp = rep(
  { torso: 180, uArm: 32, fArm: 178 },
  { torso: 180, uArm: 176, fArm: 180 },
  { labels: PUSHPULL, lock: FEET, equip: [{ type: 'barbell', at: 'hand' }], trace: 'hand', cues: ['Abdômen firme, sem arquear a lombar', 'Empurre a carga acima da cabeça', 'Desça até a altura do queixo'] }
);
P.ohp_seated = rep(
  { torso: 180, thigh: 90, shin: 0, uArm: 32, fArm: 178 },
  { torso: 180, thigh: 90, shin: 0, uArm: 176, fArm: 180 },
  { labels: PUSHPULL, lock: lockAt('hip', 90, 128), equip: [{ type: 'seat', x1: 66, x2: 104, y: 132, back: true }, { type: 'dumbbell', at: 'hand' }], trace: 'hand', cues: ['Costas no encosto', 'Empurre os halteres acima da cabeça', 'Desça até a orelha'] }
);
P.lateral_raise = rep(
  { torso: 180, uArm: 4, fArm: 8 },
  { torso: 180, uArm: 88, uArmS: 0.32, fArm: 92, fArmS: 0.32 },
  { labels: UPDOWN, lock: FEET, equip: [{ type: 'dumbbell', at: 'hand', grow: true }], trace: 'hand', cues: ['Cotovelos levemente dobrados', 'Suba os braços para os lados até a altura do ombro', 'Desça devagar, sem balançar o corpo'] }
);
P.front_raise = rep({ torso: 180, uArm: 4, fArm: 6 }, { torso: 180, uArm: 92, fArm: 94 }, {
  lock: FEET, equip: [{ type: 'dumbbell', at: 'hand' }], trace: 'hand', cues: ['Braços quase estendidos', 'Suba à frente até a altura do ombro', 'Desça devagar'],
});
P.reverse_fly = rep(
  { torso: 102, thigh: -14, shin: 8, uArm: 0, fArm: 4 },
  { torso: 102, thigh: -14, shin: 8, uArm: 0, uArmS: 0.35, fArm: 4, fArmS: 0.35 },
  { labels: ['Abre', 'Fecha'], lock: FEET, equip: [{ type: 'dumbbell', at: 'hand', grow: true }], trace: 'hand', cues: ['Tronco inclinado, coluna reta', 'Abra os braços para os lados apertando as escápulas', 'Volte devagar'] }
);
P.upright_row = rep({ torso: 180, uArm: 2, fArm: 2 }, { torso: 180, uArm: -100, uArmS: 0.6, fArm: 60 }, {
  labels: PULLBACK, lock: FEET, equip: [{ type: 'barbell', at: 'hand' }], trace: 'hand', cues: ['Pegada na largura dos ombros', 'Puxe a barra até o peito com cotovelos altos', 'Desça controlando'],
});
P.shrug = rep({ torso: 180, torsoS: 1, uArm: 0, fArm: 0 }, { torso: 180, torsoS: 1.1, uArm: 0, fArm: 0 }, {
  lock: FEET, equip: [{ type: 'dumbbell', at: 'hand' }], trace: 'shoulder', cues: ['Braços estendidos', 'Suba os ombros em direção às orelhas', 'Segure 1 segundo e desça'],
});
P.triceps_pushdown = rep(
  { torso: 172, uArm: -4, fArm: 128 },
  { torso: 172, uArm: -4, fArm: 4 },
  { labels: PUSHPULL, lock: FEET, equip: [{ type: 'cable', at: 'hand', from: [128, 28] }], trace: 'hand', cues: ['Cotovelos colados ao corpo', 'Estenda os braços até o fim', 'Volte sem mexer o cotovelo'] }
);
P.triceps_overhead = rep({ torso: 180, uArm: 172, fArm: -18 }, { torso: 180, uArm: 172, fArm: 176 }, {
  labels: PUSHPULL, lock: FEET, equip: [{ type: 'dumbbell', at: 'hand', size: 1.2 }], trace: 'hand', cues: ['Cotovelos apontados para cima', 'Estenda os braços acima da cabeça', 'Desça o peso atrás da cabeça'],
});
P.skull_crusher = rep(
  { torso: -90, thigh: 68, shin: 0, uArm: 194, fArm: 182 },
  { torso: -90, thigh: 68, shin: 0, uArm: 194, fArm: 268 },
  { labels: ['Desce', 'Estende'], lock: lockAt('shoulder', 82, 126), equip: [{ type: 'bench', x1: 52, x2: 130, y: 130 }, { type: 'barbell', at: 'hand', small: true }], trace: 'hand', cues: ['Braços fixos apontando para o teto', 'Dobre só o cotovelo, levando a barra à testa', 'Estenda sem abrir os cotovelos'] }
);
P.triceps_kickback = rep(
  { torso: 104, thigh: -12, shin: 8, uArm: -76, fArm: 2 },
  { torso: 104, thigh: -12, shin: 8, uArm: -76, fArm: -76 },
  { labels: ['Estende', 'Volta'], lock: FEET, equip: [{ type: 'dumbbell', at: 'hand' }], trace: 'hand', cues: ['Tronco inclinado, braço colado ao corpo', 'Estenda o antebraço para trás', 'Volte sem mexer o ombro'] }
);

// ---------- puxar (costas, bíceps) ----------
P.row_bent = rep(
  { torso: 106, thigh: -16, shin: 10, uArm: 0, fArm: 0 },
  { torso: 106, thigh: -16, shin: 10, uArm: -72, fArm: -6 },
  { labels: PULLBACK, lock: FEET, equip: [{ type: 'barbell', at: 'hand' }], trace: 'hand', cues: ['Tronco inclinado e coluna reta', 'Puxe a carga até a barriga levando o cotovelo para trás', 'Desça alongando as costas'] }
);
P.row_seated = rep(
  { torso: 166, thigh: 84, shin: 96, uArm: 86, fArm: 90 },
  { torso: 184, thigh: 84, shin: 96, uArm: -58, fArm: 88 },
  { labels: PULLBACK, lock: lockAt('hip', 70, FLOOR - 26), equip: [{ type: 'seat', x1: 50, x2: 90, y: FLOOR - 22 }, { type: 'cable', at: 'hand', from: [192, FLOOR - 40] }, { type: 'platform', at: 'toe' }], trace: 'hand', cues: ['Peito aberto, coluna reta', 'Puxe o triângulo até o umbigo', 'Volte estendendo os braços, sem curvar'] }
);
P.lat_pulldown = rep(
  { torso: 188, thigh: 90, shin: 0, uArm: 168, fArm: 176 },
  { torso: 194, thigh: 90, shin: 0, uArm: 334, fArm: 158 },
  { labels: PULLBACK, lock: lockAt('hip', 92, 132), equip: [{ type: 'seat', x1: 70, x2: 110, y: 136 }, { type: 'pad', at: 'knee', dy: -7 }, { type: 'cable', at: 'hand', from: [102, 8] }, { type: 'barbell', at: 'hand', small: true }], trace: 'hand', cues: ['Tronco levemente inclinado para trás', 'Puxe a barra até o alto do peito', 'Suba devagar até estender os braços'] }
);
P.straight_pulldown = rep(
  { torso: 160, uArm: 150, fArm: 152 },
  { torso: 160, uArm: 6, fArm: 8 },
  { labels: PULLBACK, lock: FEET, equip: [{ type: 'cable', at: 'hand', from: [150, 18] }], trace: 'hand', cues: ['Braços estendidos o tempo todo', 'Puxe até as coxas usando as costas', 'Volte devagar'] }
);
P.pull_up = rep(
  { torso: 180, thigh: 8, shin: -16, uArm: 180, fArm: 180 },
  { torso: 184, thigh: 14, shin: -22, uArm: 330, fArm: 162 },
  { labels: ['Sobe', 'Desce'], lock: lockAt('hand', 104, 26), equip: [{ type: 'bar', y: 26 }], trace: 'shoulder', cues: ['Pegada um pouco mais larga que os ombros', 'Puxe até o queixo passar a barra', 'Desça até estender os braços'] }
);
P.dead_hang = { frames: [P.pull_up.frames[0], { ...P.pull_up.frames[0], torso: 178 }], durs: [1.8, 1.8], labels: ['Segura', 'Respira'], lock: lockAt('hand', 104, 26), equip: [{ type: 'bar', y: 26 }], cues: ['Pendure com os braços estendidos', 'Aperte a barra', 'Respire e segure'] };
P.inverted_row = rep(
  { torso: 100, thigh: -80, shin: -80, foot: 180, uArm: 180, fArm: 180 },
  { torso: 100, thigh: -80, shin: -80, foot: 180, uArm: 260, fArm: 150 },
  { labels: PULLBACK, lock: lockAt('hand', 134, 98), equip: [{ type: 'bar', y: 98, x1: 110, x2: 170 }], trace: 'shoulder', cues: ['Corpo reto, calcanhares no chão', 'Puxe o peito até a barra', 'Desça controlando'] }
);
P.pullover = rep(
  { torso: -90, thigh: 68, shin: 0, uArm: -102, fArm: -100 },
  { torso: -90, thigh: 68, shin: 0, uArm: 176, fArm: 178 },
  { labels: PULLBACK, lock: lockAt('shoulder', 82, 126), equip: [{ type: 'bench', x1: 52, x2: 130, y: 130 }, { type: 'dumbbell', at: 'hand', size: 1.3 }], trace: 'hand', cues: ['Braços quase estendidos', 'Leve o peso atrás da cabeça alongando', 'Volte até acima do peito'] }
);
P.face_pull = rep(
  { torso: 176, uArm: 84, fArm: 88 },
  { torso: 180, uArm: -84, fArm: 70 },
  { labels: PULLBACK, lock: FEET, equip: [{ type: 'cable', at: 'hand', from: [192, 60] }], trace: 'hand', cues: ['Corda na altura do rosto', 'Puxe abrindo os cotovelos para os lados', 'Aperte as escápulas e volte'] }
);
P.curl = rep({ torso: 180, uArm: 3, fArm: 4 }, { torso: 180, uArm: 14, fArm: 162 }, {
  labels: UPDOWN, lock: FEET, equip: [{ type: 'dumbbell', at: 'hand' }], trace: 'hand', cues: ['Cotovelos colados ao corpo', 'Suba a carga contraindo o bíceps', 'Desça devagar até estender'],
});
P.curl_bar = { ...P.curl, equip: [{ type: 'barbell', at: 'hand', small: true }] };
P.curl_cable = { ...P.curl, equip: [{ type: 'cable', at: 'hand', from: [118, FLOOR - 6] }] };
P.preacher_curl = rep(
  { torso: 170, thigh: 90, shin: 0, uArm: 52, fArm: 58 },
  { torso: 170, thigh: 90, shin: 0, uArm: 52, fArm: 168 },
  { lock: lockAt('hip', 82, 132), equip: [{ type: 'seat', x1: 62, x2: 100, y: 136 }, { type: 'pad', at: 'elbow', dy: 6, w: 22 }, { type: 'dumbbell', at: 'hand' }], trace: 'hand', cues: ['Braço apoiado no banco Scott', 'Suba sem tirar o braço do apoio', 'Desça até quase estender'] }
);
P.wrist_curl = rep(
  { torso: 150, thigh: 90, shin: 0, uArm: 40, fArm: 92 },
  { torso: 150, thigh: 90, shin: 0, uArm: 40, fArm: 92, fArmS: 1.12 },
  { lock: lockAt('hip', 84, 130), equip: [{ type: 'seat', x1: 62, x2: 104, y: 134 }, { type: 'dumbbell', at: 'hand', small: true }], trace: 'hand', cues: ['Antebraço apoiado na coxa', 'Mova só o punho', 'Amplitude completa, sem pressa'] }
);
P.farmer_walk = {
  frames: [
    { torso: 180, thigh: 18, shin: 8, thighF: -16, shinF: -22, footF: 70, uArm: 0, fArm: 0 },
    { torso: 180, thigh: 0, shin: 0, thighF: 8, shinF: -50, uArm: 0, fArm: 0 },
    { torso: 180, thigh: -16, shin: -22, foot: 70, thighF: 18, shinF: 8, uArm: 0, fArm: 0 },
    { torso: 180, thigh: 8, shin: -50, thighF: 0, shinF: 0, uArm: 0, fArm: 0 },
  ],
  durs: [0.4, 0.4, 0.4, 0.4],
  linear: false,
  labels: ['Passo', 'Passo', 'Passo', 'Passo'],
  lock: { joint: 'ground', at: [96, 0] },
  equip: [{ type: 'dumbbell', at: 'hand', size: 1.4 }],
  cues: ['Peso firme nas mãos, ombros para trás', 'Passos curtos e firmes', 'Abdômen contraído o tempo todo'],
};

// ---------- core ----------
P.crunch = rep(
  { torso: -92, thigh: 135, shin: 30, uArm: -130, fArm: 30 },
  { torso: -128, thigh: 135, shin: 30, uArm: -166, fArm: -6 },
  { lock: lockAt('hip', 104, FLOOR - 6), trace: 'shoulder', cues: ['Lombar no chão, joelhos dobrados', 'Suba o tronco contraindo o abdômen', 'Desça sem relaxar totalmente'] }
);
P.crunch_cable = rep(
  { torso: 160, thigh: 4, shin: -90, foot: -90, uArm: 196, fArm: 150 },
  { torso: 84, thigh: 22, shin: -90, foot: -90, uArm: 120, fArm: 70 },
  { labels: ['Contrai', 'Volta'], lock: lockAt('knee', 96, FLOOR - 5), equip: [{ type: 'cable', at: 'hand', from: [120, 20] }], trace: 'shoulder', cues: ['Ajoelhado, corda junto à cabeça', 'Enrole o tronco levando o cotovelo ao joelho', 'Volte devagar'] }
);
P.leg_raise_hanging = rep(
  { torso: 180, thigh: 2, shin: 0, uArm: 180, fArm: 180 },
  { torso: 172, thigh: 96, shin: 96, uArm: 180, fArm: 180 },
  { lock: lockAt('hand', 104, 26), equip: [{ type: 'bar', y: 26 }], trace: 'ankle', cues: ['Pendurado, sem balançar', 'Suba as pernas até a linha do quadril', 'Desça devagar'] }
);
P.knee_raise_hanging = rep(
  { torso: 180, thigh: 2, shin: 0, uArm: 180, fArm: 180 },
  { torso: 172, thigh: 108, shin: 4, uArm: 180, fArm: 180 },
  { lock: lockAt('hand', 104, 26), equip: [{ type: 'bar', y: 26 }], trace: 'knee', cues: ['Pendurado, sem balançar', 'Traga os joelhos ao peito', 'Desça devagar'] }
);
P.leg_raise_lying = rep(
  { torso: -90, thigh: 88, shin: 90, uArm: 90, fArm: 90 },
  { torso: -90, thigh: 178, shin: 180, uArm: 90, fArm: 90 },
  { lock: lockAt('hip', 110, FLOOR - 6), trace: 'ankle', cues: ['Lombar colada no chão', 'Suba as pernas estendidas até 90°', 'Desça sem encostar no chão'] }
);
P.ab_wheel = rep(
  { torso: 138, thigh: 14, shin: -90, foot: -90, uArm: 2, fArm: 2 },
  { torso: 104, thigh: -52, shin: -90, foot: -90, uArm: 96, fArm: 96 },
  { labels: ['Vai', 'Volta'], lock: lockAt('knee', 52, FLOOR - 5), equip: [{ type: 'wheel', at: 'hand' }], trace: 'hand', cues: ['Ajoelhado, abdômen travado', 'Role para a frente sem afundar a lombar', 'Volte puxando com o abdômen'] }
);
P.twist = rep(
  { torso: 140, thigh: 130, shin: 50, uArm: 100, uArmS: 0.6, fArm: 110, fArmS: 0.6 },
  { torso: 140, thigh: 130, shin: 50, uArm: 60, uArmS: 1, fArm: 90, fArmS: 1 },
  { durs: [0.6, 0.6], holds: [0, 0], labels: ['Gira', 'Gira'], lock: lockAt('hip', 96, FLOOR - 6), equip: [{ type: 'dumbbell', at: 'hand', size: 1.3 }], trace: 'hand', cues: ['Sentado, tronco inclinado para trás', 'Gire o tronco de um lado para o outro', 'Pés fora do chão para dificultar'] }
);
P.wood_chop = rep(
  { torso: 176, uArm: 160, fArm: 164, thigh: -6, shin: 0 },
  { torso: 150, uArm: 40, fArm: 44, thigh: 20, shin: -10 },
  { durs: [0.8, 1.2], labels: ['Puxa', 'Volta'], lock: FEET, equip: [{ type: 'cable', at: 'hand', from: [20, 20] }], trace: 'hand', cues: ['Braços estendidos', 'Puxe na diagonal girando o tronco', 'Volte controlando'] }
);
P.pallof = rep(
  { torso: 180, uArm: -40, fArm: 90 },
  { torso: 180, uArm: 88, fArm: 90 },
  { labels: PUSHPULL, lock: FEET, equip: [{ type: 'cable', at: 'hand', from: [96, 96], side: true }], trace: 'hand', cues: ['Cabo vindo de lado, na altura do peito', 'Empurre à frente sem deixar o tronco girar', 'Segure 2 segundos e volte'] }
);
P.dead_bug = {
  frames: [
    { torso: -90, thigh: 180, shin: 90, thighF: 180, shinF: 90, uArm: 180, fArm: 180 },
    { torso: -90, thigh: 90, shin: 90, thighF: 180, shinF: 90, uArm: -92, fArm: -92, uArmF: 180, fArmF: 180 },
    { torso: -90, thigh: 180, shin: 90, thighF: 180, shinF: 90, uArm: 180, fArm: 180 },
    { torso: -90, thigh: 180, shin: 90, thighF: 90, shinF: 90, uArm: 180, fArm: 180, uArmF: -92, fArmF: -92 },
  ],
  durs: [1, 1, 1, 1],
  labels: ['Estende', 'Volta', 'Estende', 'Volta'],
  lock: lockAt('hip', 110, FLOOR - 6),
  trace: 'ankle',
  cues: ['Lombar colada no chão o tempo todo', 'Estenda braço e perna opostos', 'Volte e troque o lado'],
};
P.mountain_climber = {
  frames: [
    { torso: 104, thigh: -70, shin: -70, foot: 30, thighF: 40, shinF: -70, uArm: 0, fArm: 0 },
    { torso: 104, thigh: 40, shin: -70, thighF: -70, shinF: -70, footF: 30, uArm: 0, fArm: 0 },
  ],
  durs: [0.35, 0.35],
  labels: ['Troca', 'Troca'],
  lock: lockAt('hand', 140, FLOOR - 3),
  trace: 'knee',
  cues: ['Posição de prancha alta', 'Leve um joelho ao peito e troque rápido', 'Quadril baixo e estável'],
};
P.back_extension = rep(
  { torso: 18, thigh: 118, shin: 118, foot: 200, uArm: 60, fArm: 150 },
  { torso: -60, thigh: 118, shin: 118, foot: 200, uArm: -150, fArm: -20 },
  { labels: ['Sobe', 'Desce'], lock: lockAt('hip', 96, 108), equip: [{ type: 'pad', at: 'hip', dy: 8, w: 22 }, { type: 'pad', at: 'ankle', dy: -6 }], trace: 'shoulder', cues: ['Quadril apoiado, pés presos', 'Suba até o corpo ficar em linha reta', 'Desça devagar sem forçar a lombar'] }
);

// ---------- cardio e funcional ----------
const gait = (amp = 1, run = false) => {
  const a = (v) => v * amp;
  const arm = run ? { fArm: 110, fArmF: 70 } : {};
  const arm2 = run ? { fArm: 70, fArmF: 110 } : {};
  return [
    { torso: run ? 172 : 180, thigh: a(26), shin: a(14), thighF: a(-22), shinF: a(-34), footF: 70, uArm: a(-26), uArmF: a(24), fArm: -10, fArmF: 40, ...arm },
    { torso: run ? 172 : 180, thigh: 0, shin: 0, thighF: a(14), shinF: a(-62), uArm: 0, uArmF: 0, fArm: 10, fArmF: 10, lift: run ? 4 : 0 },
    { torso: run ? 172 : 180, thigh: a(-22), shin: a(-34), foot: 70, thighF: a(26), shinF: a(14), uArm: a(24), uArmF: a(-26), fArm: 40, fArmF: -10, ...arm2 },
    { torso: run ? 172 : 180, thigh: a(14), shin: a(-62), thighF: 0, shinF: 0, uArm: 0, uArmF: 0, fArm: 10, fArmF: 10, lift: run ? 4 : 0 },
  ];
};
P.walk = { frames: gait(1), durs: [0.45, 0.45, 0.45, 0.45], labels: ['Passo', 'Passo', 'Passo', 'Passo'], lock: { joint: 'ground', at: [96, 0] }, equip: [{ type: 'treadmill' }], cues: ['Postura ereta, olhar à frente', 'Passadas naturais', 'Mantenha um ritmo que dê para conversar'] };
P.run = { frames: gait(1.5, true), durs: [0.26, 0.26, 0.26, 0.26], labels: ['Passo', 'Passo', 'Passo', 'Passo'], lock: { joint: 'ground', at: [96, 0] }, equip: [{ type: 'treadmill' }], cues: ['Tronco levemente à frente', 'Pise com o meio do pé', 'Braços soltos acompanhando as pernas'] };

// bike: pé gira num círculo (IK)
const HIP_BIKE = [84, 112];
const bikeFrames = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2;
  const c = [HIP_BIKE[0] + 16, HIP_BIKE[1] + 54];
  const pt = (ph) => [c[0] + Math.cos(ph) * 15, c[1] + Math.sin(ph) * 15];
  const [thigh, shin] = ik2(HIP_BIKE, pt(a), LEN.thigh, LEN.shin, 1);
  const [thighF, shinF] = ik2(HIP_BIKE, pt(a + Math.PI), LEN.thigh, LEN.shin, 1);
  return { torso: 150, uArm: 72, fArm: 108, thigh, shin, foot: 100, thighF, shinF, footF: 100 };
});
P.bike = { frames: bikeFrames, durs: Array(8).fill(0.11), linear: true, labels: Array(8).fill('Pedala'), lock: lockAt('hip', ...HIP_BIKE), equip: [{ type: 'bike', hip: HIP_BIKE }], cues: ['Banco na altura do quadril', 'Pedale com o joelho quase estendido embaixo', 'Ombros relaxados'] };

// remo: quadril desliza no trilho, pé fixo
const FOOT_ROW = [150, FLOOR - 14];
const rowPose = (hipX, torso, handTarget) => {
  const hip = [hipX, FLOOR - 20];
  const [thigh, shin] = ik2(hip, FOOT_ROW, LEN.thigh, LEN.shin, 1);
  const shoulder = [hip[0] + Math.sin((torso * Math.PI) / 180) * LEN.torso, hip[1] + Math.cos((torso * Math.PI) / 180) * LEN.torso];
  const [uArm, fArm] = ik2(shoulder, handTarget, LEN.uArm, LEN.fArm, -1);
  return { torso, thigh, shin, foot: 70, uArm, fArm, rootX: hip[0], rootY: hip[1] };
};
P.rower = {
  frames: [rowPose(92, 158, [148, 132]), rowPose(124, 196, [128, 142])],
  durs: [0.8, 1.2],
  holds: [0.05, 0.1],
  labels: ['Puxa', 'Volta'],
  lockFn: (pose) => ({ joint: 'hip', at: [pose.rootX ?? 100, pose.rootY ?? FLOOR - 20] }),
  equip: [{ type: 'rail' }, { type: 'cable', at: 'hand', from: [168, 140] }],
  trace: 'hand',
  cues: ['Empurre primeiro com as pernas', 'Depois incline o tronco e puxe com os braços', 'Volte na ordem inversa'],
};
P.jumping_jack = {
  frames: [
    { torso: 180, uArm: 6, fArm: 8, thighS: 1 },
    { torso: 180, uArm: 176, uArmS: 1, fArm: 178, thighSF: 0.85, thighS: 0.85, lift: 6 },
  ],
  durs: [0.32, 0.32],
  labels: ['Abre', 'Fecha'],
  lock: { joint: 'ground', at: [96, 0] },
  cues: ['Salte abrindo pernas e braços', 'Volte fechando', 'Ritmo constante'],
};
P.jump_rope = {
  frames: [
    { torso: 180, uArm: 18, fArm: 60, foot: 70, lift: 0 },
    { torso: 180, uArm: 18, fArm: 60, foot: 60, lift: 8 },
  ],
  durs: [0.18, 0.18],
  labels: ['Pula', 'Pula'],
  lock: { joint: 'ground', at: [96, 0] },
  equip: [{ type: 'rope' }],
  cues: ['Saltos baixos na ponta dos pés', 'Gire a corda com os punhos', 'Joelhos levemente dobrados'],
};
P.box_jump = {
  frames: [
    { torso: 180, uArm: 4, fArm: 8 },
    { torso: 140, thigh: 80, shin: -30, uArm: -60, fArm: -40 },
    { torso: 176, thigh: 0, shin: 0, uArm: 124, fArm: 132, lift: 16 },
    { torso: 150, thigh: 70, shin: -26, uArm: 60, fArm: 70, lift: 0 },
  ],
  durs: [0.5, 0.35, 0.45, 0.6],
  labels: ['Prepara', 'Salta', 'Aterrissa', 'Volta'],
  lock: { joint: 'ground', at: [96, 0] },
  trace: 'hip',
  cues: ['Desça rápido e balance os braços', 'Salte estendendo quadril e joelhos', 'Aterrisse macio, joelhos dobrados'],
};
P.burpee = {
  frames: [
    { torso: 180, uArm: 4, fArm: 8 },
    { torso: 120, thigh: 96, shin: -40, uArm: 40, fArm: 10 },
    { torso: 104, thigh: -70, shin: -70, foot: 30, uArm: 0, fArm: 0 },
    { torso: 120, thigh: 96, shin: -40, uArm: 40, fArm: 10 },
    { torso: 180, uArm: 172, fArm: 176, lift: 18 },
  ],
  durs: [0.5, 0.45, 0.45, 0.5, 0.5],
  labels: ['Agacha', 'Prancha', 'Volta', 'Salta', 'Desce'],
  lock: { joint: 'ground', at: [96, 0] },
  cues: ['Agache e apoie as mãos', 'Jogue as pernas para trás em prancha', 'Volte e salte com os braços para cima'],
};
P.squat_press = {
  frames: [
    withLean({ torso: 180, uArm: 32, fArm: 178 }),
    withLean({ torso: 150, thigh: 84, shin: -26, uArm: 32, fArm: 178 }, 180),
    { torso: 180, uArm: 176, fArm: 180 },
  ],
  durs: [0.9, 0.7, 0.9],
  labels: ['Desce', 'Sobe', 'Empurra'],
  lock: FEET,
  equip: [{ type: 'barbell', at: 'hand', small: true }],
  trace: 'hand',
  cues: ['Agache com a carga nos ombros', 'Suba e use o impulso', 'Empurre acima da cabeça'],
};
P.olympic = {
  frames: [
    { torso: 128, thigh: 52, shin: -18, uArm: 0, fArm: 0 },
    { torso: 186, thigh: -4, shin: 0, foot: 60, uArm: -30, fArm: 40, lift: 3 },
    { torso: 176, thigh: 40, shin: -16, uArm: 176, fArm: 180 },
    { torso: 180, uArm: 178, fArm: 180 },
  ],
  durs: [0.5, 0.35, 0.7, 1],
  holds: [0.3, 0, 0, 0.3],
  labels: ['Puxa', 'Encaixa', 'Sobe', 'Desce'],
  lock: FEET,
  equip: [{ type: 'barbell', at: 'hand' }],
  trace: 'hand',
  cues: ['Puxe a barra do chão com a coluna neutra', 'Estenda o quadril com explosão', 'Receba a barra e estabilize'],
};
P.slam = rep({ torso: 182, uArm: 176, fArm: 180 }, { torso: 112, thigh: 50, shin: -20, uArm: 60, fArm: 40 }, {
  durs: [0.35, 0.9], labels: ['Arremessa', 'Pega'], lock: FEET, equip: [{ type: 'ball', at: 'hand' }], trace: 'hand', cues: ['Bola acima da cabeça', 'Arremesse no chão com força usando o abdômen', 'Agache para pegar de volta'],
});
P.battle_rope = {
  frames: [
    { torso: 160, thigh: 40, shin: -20, uArm: 60, fArm: 90, uArmF: 20, fArmF: 50 },
    { torso: 160, thigh: 40, shin: -20, uArm: 20, fArm: 50, uArmF: 60, fArmF: 90 },
  ],
  durs: [0.22, 0.22],
  labels: ['Onda', 'Onda'],
  lock: FEET,
  equip: [{ type: 'rope_anchor', from: [196, FLOOR - 4] }],
  cues: ['Semi-agachado, tronco firme', 'Alterne os braços rápido', 'Ondas contínuas até o fim do tempo'],
};
P.sled_push = { ...P.run, frames: gait(1.1).map((f) => ({ ...f, torso: 128, uArm: 96, fArm: 96, uArmF: 96, fArmF: 96 })), durs: [0.4, 0.4, 0.4, 0.4], equip: [{ type: 'sled', at: 'hand' }], cues: ['Tronco inclinado, braços firmes', 'Empurre com passos curtos e fortes', 'Não deixe o quadril subir'] };
P.boxing = {
  frames: [
    { torso: 172, thigh: 6, shin: 0, thighF: -14, shinF: -10, uArm: 30, fArm: 168, uArmF: 30, fArmF: 168 },
    { torso: 168, thigh: 6, shin: 0, thighF: -14, shinF: -10, uArm: 88, fArm: 92, uArmF: 30, fArmF: 168 },
    { torso: 172, thigh: 6, shin: 0, thighF: -14, shinF: -10, uArm: 30, fArm: 168, uArmF: 30, fArmF: 168 },
    { torso: 168, thigh: 6, shin: 0, thighF: -14, shinF: -10, uArm: 30, fArm: 168, uArmF: 88, fArmF: 92 },
  ],
  durs: [0.18, 0.22, 0.18, 0.22],
  labels: ['Soco', 'Volta', 'Soco', 'Volta'],
  lock: FEET,
  cues: ['Guarda alta, queixo baixo', 'Soque girando o quadril', 'Volte rápido para a guarda'],
};
P.mobility = rep(
  { torso: 180, uArm: 176, fArm: 180 },
  { torso: 40, thigh: -6, shin: 4, uArm: 4, fArm: 4 },
  { durs: [2.2, 2.2], holds: [0.6, 1.2], labels: ['Alonga', 'Volta'], lock: FEET, trace: 'hand', cues: ['Movimento lento, sem dor', 'Respire fundo no ponto de alongamento', 'Volte devagar'] }
);
P.cat_cow = rep(
  { torso: 96, thigh: 0, shin: -90, foot: -90, uArm: 0, fArm: 0, head: 25, torsoS: 1.04 },
  { torso: 104, thigh: 0, shin: -90, foot: -90, uArm: 0, fArm: 0, head: -30, torsoS: 0.96 },
  { durs: [1.8, 1.8], labels: ['Arredonda', 'Arqueia'], lock: lockAt('knee', 70, FLOOR - 5), cues: ['Mãos abaixo dos ombros, joelhos abaixo do quadril', 'Arredonde as costas olhando o umbigo', 'Arqueie levando o peito à frente'] }
);

// ---------- metadados ----------
export const EQUIP_LABEL = {
  barbell: 'Barra', dumbbell: 'Halter', kettlebell: 'Kettlebell', cable: 'Polia', bench: 'Banco', bar: 'Barra fixa', seat: 'Máquina', treadmill: 'Esteira', bike: 'Bicicleta',
};
export const PATTERNS = P;
export const DEFAULT_CUES = ['Movimento controlado, sem pressa', 'Respire: solte o ar na força', 'Pare se sentir dor'];
export { FLOOR as MOTION_FLOOR };

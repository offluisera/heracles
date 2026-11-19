// HERACLES Motion — motor de animação próprio (sem GIF, sem vídeo de terceiros).
// Boneco de perfil (olhando para a direita) montado por ângulos de articulação.
// Convenção de ângulo (graus, absoluto): 0 = para baixo, 90 = para a frente (direita),
// 180 = para cima, -90 = para trás (esquerda). Direção = (sen θ, cos θ) no SVG (y para baixo).

export const VIEW = 200;
export const FLOOR = 184;
export const ANKLE_Y = FLOOR - 5;

export const LEN = { torso: 46, neck: 5, head: 9, uArm: 26, fArm: 24, thigh: 40, shin: 38, foot: 12 };

const rad = (d) => (d * Math.PI) / 180;
export const dir = (deg) => [Math.sin(rad(deg)), Math.cos(rad(deg))];
const add = (p, deg, len) => {
  const [dx, dy] = dir(deg);
  return [p[0] + dx * len, p[1] + dy * len];
};
// ângulo (convenção acima) do vetor a → b
export const angleTo = (a, b) => (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;

// IK de 2 ossos: devolve [ângulo do osso 1, ângulo do osso 2] para a ponta alcançar o alvo.
// bend = +1 dobra para a frente (joelho), -1 dobra para trás (cotovelo).
export function ik2(origin, target, l1, l2, bend = 1) {
  const dx = target[0] - origin[0];
  const dy = target[1] - origin[1];
  const d = Math.min(l1 + l2 - 0.001, Math.max(Math.abs(l1 - l2) + 0.001, Math.hypot(dx, dy)));
  const base = angleTo(origin, target);
  const a = (Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)) * 180) / Math.PI;
  const first = base + bend * a;
  const mid = add(origin, first, l1);
  return [first, angleTo(mid, target)];
}

export const BASE = { torso: 180, head: 0, uArm: 4, fArm: 10, thigh: 0, shin: 0, foot: 90, uArmS: 1, fArmS: 1, thighS: 1, torsoS: 1, lift: 0 };

// completa o lado de trás (F) com o da frente quando não informado
function full(p) {
  const q = { ...BASE, ...p };
  ['uArm', 'fArm', 'thigh', 'shin', 'foot', 'uArmS', 'fArmS', 'thighS'].forEach((k) => {
    if (q[`${k}F`] === undefined) q[`${k}F`] = q[k];
  });
  return q;
}

// posição das articulações a partir da pose
export function solve(pose, lock = { joint: 'ankle', at: [96, ANKLE_Y] }) {
  const p = full(pose);
  const hip = [0, 0];
  const shoulder = add(hip, p.torso, LEN.torso * p.torsoS);
  const neck = add(shoulder, p.torso, LEN.neck);
  const head = add(neck, p.torso + p.head, LEN.head);
  const side = (s) => {
    const elbow = add(shoulder, p[`uArm${s}`], LEN.uArm * p[`uArmS${s}`]);
    const hand = add(elbow, p[`fArm${s}`], LEN.fArm * p[`fArmS${s}`]);
    const knee = add(hip, p[`thigh${s}`], LEN.thigh * p[`thighS${s}`]);
    const ankle = add(knee, p[`shin${s}`], LEN.shin);
    const toe = add(ankle, p[`foot${s}`], LEN.foot);
    return { elbow, hand, knee, ankle, toe };
  };
  const n = side('');
  const f = side('F');
  const J = { hip, shoulder, neck, head, ...n, elbowF: f.elbow, handF: f.hand, kneeF: f.knee, ankleF: f.ankle, toeF: f.toe };

  // ancora: uma articulação fica parada num ponto; 'ground' encosta o ponto mais baixo no chão
  let tx = 0;
  let ty = 0;
  if (lock.joint === 'ground') {
    const lowest = Math.max(...['ankle', 'ankleF', 'toe', 'toeF', 'hand', 'handF', 'knee', 'kneeF', 'hip'].map((k) => J[k][1] + (k.startsWith('ankle') ? 5 : 3)));
    tx = lock.at[0];
    ty = FLOOR - lowest;
  } else {
    const ref = J[lock.joint] || hip;
    tx = lock.at[0] - ref[0];
    ty = lock.at[1] - ref[1];
  }
  ty -= p.lift || 0;
  const out = {};
  Object.entries(J).forEach(([k, v]) => {
    out[k] = [v[0] + tx, v[1] + ty];
  });
  out.pose = p;
  return out;
}

const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => 0.5 - Math.cos(Math.PI * t) / 2; // sobe e desce suave (sem tranco)

export function mix(a, b, t) {
  const fa = full(a);
  const fb = full(b);
  const out = {};
  Object.keys(fa).forEach((k) => {
    out[k] = typeof fa[k] === 'number' && typeof fb[k] === 'number' ? lerp(fa[k], fb[k], t) : fa[k];
  });
  return out;
}

// pattern: { frames: [pose...], durs: [s...], holds?: [s...], labels?: [...], lock }
// devolve { pose, seg, rep, t } no tempo (segundos)
export function sample(pattern, time) {
  const frames = pattern.frames;
  const n = frames.length;
  const durs = pattern.durs || frames.map(() => 1);
  const holds = pattern.holds || frames.map(() => 0);
  const cycle = durs.reduce((a, d, i) => a + d + (holds[i] || 0), 0);
  const rep = Math.floor(time / cycle);
  let t = time - rep * cycle;
  for (let i = 0; i < n; i++) {
    if (t < holds[i]) return { pose: frames[i], seg: i, rep, t: 0, holding: true };
    t -= holds[i];
    if (t < durs[i]) {
      const k = t / durs[i];
      return { pose: mix(frames[i], frames[(i + 1) % n], pattern.linear ? k : ease(k)), seg: i, rep, t: k };
    }
    t -= durs[i];
  }
  return { pose: frames[0], seg: 0, rep, t: 0 };
}

export const cycleLength = (pattern) =>
  (pattern.durs || pattern.frames.map(() => 1)).reduce((a, d, i) => a + d + ((pattern.holds || [])[i] || 0), 0);

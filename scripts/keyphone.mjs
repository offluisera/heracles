// Chroma key do celular.mp4 -> frames WebP com alpha + 4 cantos da tela por frame.
// Fundo azul vira transparente (sombra vira preto translúcido). Tela verde vira buraco
// transparente: o app (DOM) fica ATRÁS do canvas e aparece pelo buraco, com cantos e notch reais.
// uso: node scripts/keyphone.mjs src/video/celular.mp4 public/phone-frames src/components/landing/phoneQuads.js
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [,, VIDEO, OUT_DIR, OUT_JS] = process.argv;
const W = 1280, H = 720, N = 151;
const SCALE = 1.5; // upscale (lanczos) depois do key: bordas mais suaves na tela

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// ---- 1. decodifica todos os frames -------------------------------------------------------
const raw = spawnSync('ffmpeg', ['-v', 'error', '-i', VIDEO, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: W * H * 3 * (N + 2) });
const all = raw.stdout;
const nFrames = Math.floor(all.length / (W * H * 3));
console.log('frames', nFrames);

// ---- 2. key por frame ------------------------------------------------------------------------
const rgba = [];
const quads = [];
let ux0 = W, uy0 = H, ux1 = 0, uy1 = 0;

function fitLine(pts) { // x = m*t + c  (pts: [t, x])
  let n = pts.length, st = 0, sx = 0, stt = 0, stx = 0;
  if (n < 6) return null;
  for (const [t, x] of pts) { st += t; sx += x; stt += t * t; stx += t * x; }
  const den = n * stt - st * st;
  if (Math.abs(den) < 1e-9) return null;
  const m = (n * stx - st * sx) / den;
  return { m, c: (sx - m * st) / n };
}
// interseção de x = mv*y + cv (vertical) e y = mh*x + ch (horizontal)
function cross(v, h) {
  const y = (h.m * v.c + h.c) / (1 - h.m * v.m);
  return { x: v.m * y + v.c, y };
}

for (let f = 0; f < nFrames; f++) {
  const src = all.subarray(f * W * H * 3, (f + 1) * W * H * 3);
  const out = Buffer.alloc(W * H * 4);
  const green = new Uint8Array(W * H);
  let gCount = 0;
  for (let p = 0, i = 0, o = 0; p < W * H; p++, i += 3, o += 4) {
    let r = src[i], g = src[i + 1], b = src[i + 2];
    const blueness = b - Math.max(r, g);
    const greenness = g - Math.max(r, b);
    const aBlue = 1 - clamp((blueness - 35) / (160 - 35));
    const aGreen = 1 - clamp((greenness - 40) / (190 - 40));
    const a = Math.min(aBlue, aGreen);
    if (greenness > 120) { green[p] = 1; gCount++; }
    // despill: bordas neutras (celular é preto/cinza)
    if (b > Math.max(r, g)) b = Math.max(r, g);
    if (g > Math.max(r, b)) g = Math.max(r, b);
    // sombra no fundo azul: azul mais escuro que o fundo (250) => preto translúcido
    let sh = 0;
    if (blueness > 35) sh = clamp(((235 - src[i + 2]) / 235) * 1.6) * 0.75;
    const alpha = a + (1 - a) * sh;
    if (alpha > 0.003) {
      const k = a / alpha; // cor do celular, sombra é preta
      out[o] = Math.round(r * k); out[o + 1] = Math.round(g * k); out[o + 2] = Math.round(b * k);
      out[o + 3] = Math.round(alpha * 255);
      if (alpha > 0.04) {
        const x = p % W, y = (p / W) | 0;
        if (x < ux0) ux0 = x; if (x > ux1) ux1 = x; if (y < uy0) uy0 = y; if (y > uy1) uy1 = y;
      }
    }
  }
  rgba.push(out);

  // ---- 3. cantos da tela verde (ajuste de retas nas 4 bordas) ----
  let q = null;
  if (gCount > 4000) {
    let gx0 = W, gx1 = 0, gy0 = H, gy1 = 0;
    for (let p = 0; p < W * H; p++) if (green[p]) { const x = p % W, y = (p / W) | 0; if (x < gx0) gx0 = x; if (x > gx1) gx1 = x; if (y < gy0) gy0 = y; if (y > gy1) gy1 = y; }
    const touches = gy0 <= 1 || gx0 <= 1 || gx1 >= W - 2 || gy1 >= H - 2;
    if (!touches) {
      const L = [], R = [], T = [], B = [];
      const hy = gy1 - gy0, wx = gx1 - gx0;
      for (let y = Math.round(gy0 + hy * 0.2); y <= gy0 + hy * 0.8; y++) {
        let xl = -1, xr = -1;
        for (let x = gx0; x <= gx1; x++) if (green[y * W + x]) { if (xl < 0) xl = x; xr = x; }
        if (xl >= 0) { L.push([y, xl - 0.5]); R.push([y, xr + 0.5]); }
      }
      const lL = fitLine(L), lR = fitLine(R);
      if (lL && lR) {
        // fração ao longo da largura medida entre as retas laterais (funciona com o celular inclinado)
        const u = (x, y) => { const a = lL.m * y + lL.c, b = lR.m * y + lR.c; return (x - a) / (b - a); };
        for (let x = Math.round(gx0); x <= gx1; x++) {
          let yt = -1, yb = -1;
          for (let y = gy0; y <= gy1; y++) if (green[y * W + x]) { if (yt < 0) yt = y; yb = y; }
          if (yt < 0) continue;
          const ut = u(x, yt), ub = u(x, yb);
          if ((ut > 0.12 && ut < 0.26) || (ut > 0.74 && ut < 0.88)) T.push([x, yt - 0.5]); // evita notch e cantos
          if (ub > 0.18 && ub < 0.82) B.push([x, yb + 0.5]);
        }
      }
      const lT = fitLine(T), lB = fitLine(B);
      if (lL && lR && lT && lB) {
        const tl = cross(lL, lT), tr = cross(lR, lT), br = cross(lR, lB), bl = cross(lL, lB);
        q = [tl.x, tl.y, tr.x, tr.y, br.x, br.y, bl.x, bl.y];
      }
    }
  }
  quads.push(q);
  if (f % 30 === 0) console.log('frame', f, 'green', gCount, q && q.map((v) => v.toFixed(1)).join(','));
}

// ---- 4. suaviza cantos no tempo (média móvel de 5 frames entre frames válidos) ----------
const smooth = quads.map((q, f) => {
  if (!q) return null;
  const acc = new Array(8).fill(0); let n = 0;
  for (let k = -2; k <= 2; k++) { const o = quads[f + k]; if (o) { for (let j = 0; j < 8; j++) acc[j] += o[j]; n++; } }
  return acc.map((v) => v / n);
});

// ---- 5. recorte (união) + encode WebP ---------------------------------------------------
const pad = 4;
ux0 = Math.max(0, ux0 - pad); uy0 = Math.max(0, uy0 - pad);
ux1 = Math.min(W - 1, ux1 + pad); uy1 = Math.min(H - 1, uy1 + pad);
let cw = ux1 - ux0 + 1, ch = uy1 - uy0 + 1;
cw += cw % 2; ch += ch % 2;
if (ux0 + cw > W) ux0 = W - cw; if (uy0 + ch > H) uy0 = H - ch;
console.log('crop', ux0, uy0, cw, ch);

fs.mkdirSync(OUT_DIR, { recursive: true });
for (const fn of fs.readdirSync(OUT_DIR)) if (fn.endsWith('.webp')) fs.unlinkSync(path.join(OUT_DIR, fn));
const ow = Math.round(cw * SCALE / 2) * 2, oh = Math.round(ch * SCALE / 2) * 2;
const enc = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${cw}x${ch}`, '-r', '30', '-i', '-',
  '-vf', `scale=${ow}:${oh}:flags=lanczos`, '-c:v', 'libwebp', '-quality', '82', '-compression_level', '4', '-threads', '8', '-pix_fmt', 'yuva420p',
  '-start_number', '0', path.join(OUT_DIR, 'f_%03d.webp')], { stdio: ['pipe', 'inherit', 'inherit'] });
for (const fr of rgba) {
  const c = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y++) fr.copy(c, y * cw * 4, ((uy0 + y) * W + ux0) * 4, ((uy0 + y) * W + ux0 + cw) * 4);
  if (!enc.stdin.write(c)) await new Promise((r) => enc.stdin.once('drain', r));
}
enc.stdin.end();
await new Promise((r) => enc.on('close', r));

// ---- 6. JS com metadados ------------------------------------------------------------------
const rel = smooth.map((q) => (q ? q.map((v, j) => +(v - (j % 2 ? uy0 : ux0)).toFixed(2)) : null));
// proporção da tela (frames finais, celular parado)
const last = rel.filter(Boolean).slice(-20);
const dist = (q, a, b) => Math.hypot(q[a * 2] - q[b * 2], q[a * 2 + 1] - q[b * 2 + 1]);
const wAvg = last.reduce((s, q) => s + (dist(q, 0, 1) + dist(q, 3, 2)) / 2, 0) / last.length;
const hAvg = last.reduce((s, q) => s + (dist(q, 0, 3) + dist(q, 1, 2)) / 2, 0) / last.length;
const js = `// Gerado por keyphone.mjs a partir de src/video/celular.mp4 — não editar à mão.
// Frames: public/phone-frames/f_000.webp ... (recorte de ${cw}x${ch} do vídeo 1280x720, salvo em ${SCALE}x).
// PHONE_QUADS[i] = cantos da tela [tlx,tly, trx,try, brx,bry, blx,bly] no recorte (escala 1x) ou null.
export const PHONE_SRC = { n: ${nFrames}, w: ${cw}, h: ${ch}, ox: ${ux0}, oy: ${uy0}, videoW: ${W}, videoH: ${H} };
export const PHONE_SCREEN_RATIO = ${(hAvg / wAvg).toFixed(4)}; // altura / largura da tela
export const PHONE_QUADS = [
${rel.map((q) => '  ' + (q ? `[${q.join(',')}]` : 'null')).join(',\n')},
];
`;
fs.writeFileSync(OUT_JS, js);
console.log('ratio', (hAvg / wAvg).toFixed(4), 'valid', rel.filter(Boolean).length, 'first valid', rel.findIndex(Boolean));

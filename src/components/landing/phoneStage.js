// src/components/landing/phoneStage.js
// Contas do celular recortado (usadas pela PhoneScroll): tamanho do recorte,
// tamanho do app dentro da tela, URL da demo e a projeção do app nos 4 cantos da tela.
import { PHONE_SRC, PHONE_QUADS, PHONE_SCREEN_RATIO } from './phoneQuads';

export const N = PHONE_SRC.n; // 151 frames
export const CW = PHONE_SRC.w; // recorte do vídeo (px do vídeo 1280x720)
export const CH = PHONE_SRC.h;
export const LAST = N - 1;
export const APP_W = 390; // largura CSS do app dentro do celular (iPhone)
export const APP_H = Math.round(APP_W * PHONE_SCREEN_RATIO);
export const DEMO_URL = `${import.meta.env.BASE_URL}demo/aluno`;
export { PHONE_QUADS };

export const frameUrl = (i) =>
  `${import.meta.env.BASE_URL}phone-frames/f_${String(i).padStart(3, '0')}.webp`;

// Retângulo w×h -> quadrilátero (tl, tr, br, bl) como matrix3d (column-major)
export function homography(w, h, q, s, ox, oy) {
  const p0 = { x: ox + q[0] * s, y: oy + q[1] * s };
  const p1 = { x: ox + q[2] * s, y: oy + q[3] * s };
  const p2 = { x: ox + q[4] * s, y: oy + q[5] * s };
  const p3 = { x: ox + q[6] * s, y: oy + q[7] * s };
  const dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, sx = p0.x - p1.x + p2.x - p3.x;
  const dy1 = p1.y - p2.y, dy2 = p3.y - p2.y, sy = p0.y - p1.y + p2.y - p3.y;
  const den = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(den) < 1e-9) return null;
  const g = (sx * dy2 - dx2 * sy) / den;
  const hh = (dx1 * sy - sx * dy1) / den;
  const a = p1.x - p0.x + g * p1.x, b = p3.x - p0.x + hh * p3.x;
  const d = p1.y - p0.y + g * p1.y, e = p3.y - p0.y + hh * p3.y;
  const m = [a / w, d / w, 0, g / w, b / h, e / h, 0, hh / h, 0, 0, 1, 0, p0.x, p0.y, 0, 1];
  return `matrix3d(${m.map((v) => +v.toFixed(7)).join(',')})`;
}

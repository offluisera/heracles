// Gera ids únicos: prefixo + hora + parte aleatória forte.
// Date.now() sozinho repete quando duas gravações caem no mesmo milissegundo.
function randomPart(len = 10) {
  const bytes = new Uint8Array(len);
  globalThis.crypto.getRandomValues(bytes);
  const abc = '0123456789abcdefghijklmnopqrstuvwxyz';
  return Array.from(bytes, (b) => abc[b % 36]).join('');
}

export const newId = (prefix) => `${prefix}_${Date.now().toString(36)}${randomPart()}`;

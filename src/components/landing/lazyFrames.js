// Carrega a sequência de quadros (webp) só quando a seção chega perto da tela.
// Com "economia de dados" ligada no celular, baixa 1 a cada 3 quadros (a animação usa o anterior).
export function loadFramesWhenNear(el, order, urlFor, imgs, onLoad) {
  const saveData = typeof navigator !== 'undefined' && navigator.connection?.saveData;
  const start = () => {
    order.forEach((i, idx) => {
      if (imgs[i]) return;
      if (saveData && idx > 1 && i % 3 !== 0) return; // mantém 1º e último sempre
      const im = new Image();
      im.decoding = 'async';
      im.onload = onLoad;
      im.src = urlFor(i);
      imgs[i] = im;
    });
  };
  if (!el || typeof IntersectionObserver === 'undefined') {
    start();
    return () => {};
  }
  const io = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting) {
        start();
        io.disconnect();
      }
    },
    { rootMargin: '150% 0px' }
  );
  io.observe(el);
  return () => io.disconnect();
}

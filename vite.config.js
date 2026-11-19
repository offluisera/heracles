import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: {
    // o Firestore 13 puxa o re2js (257 KB) só para "pipelines", que não usamos
    alias: { re2js: fileURLToPath(new URL('./src/lib/re2js-lite.js', import.meta.url)) },
  },
  server: {
    port: 5173,
    host: true,
  },
  build: {
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        // bibliotecas em pacotes próprios: mudam pouco, então o navegador reaproveita do cache
        // depois de cada publicação (só o código do app é baixado de novo)
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (/[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) return 'vendor-react';
          if (/[\\/]node_modules[\\/](firebase|@firebase|idb)[\\/]/.test(id)) return 'vendor-firebase';
          if (/[\\/]node_modules[\\/]gsap[\\/]/.test(id)) return 'vendor-motion';
          if (/[\\/]node_modules[\\/]lucide-react[\\/]/.test(id)) return 'vendor-icons';
          return undefined;
        },
      },
    },
  },
});


